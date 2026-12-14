import 'server-only';

import {
  createHash,
  randomUUID
} from 'node:crypto';

import {
  createClient
} from '@supabase/supabase-js';

import {
  getGoogleIndexingUrls,
  getGoogleDailyUsage,
  hasEnglishTranslation
} from './google-indexing';

import { buildJobSchema } from './job-schema';
import { isPublicJob } from './indexnow';

const BASE_URL =
  'https://www.dehaanrecruitment.com';

function getDatabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;

  if (!url || !key) {
    throw new Error(
      'SEO database configuration missing'
    );
  }

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });
}

async function callRpc(name, params = {}) {
  const s = getDatabase();

  const { data, error } = await s.rpc(
    name,
    params
  );

  if (error) {
    console.error(
      `SEO RPC failed: ${name}`,
      error.code,
      error.message
    );

    throw new Error(
      `SEO database operation failed: ${name}`
    );
  }

  return data;
}

function normalize(value) {
  if (Array.isArray(value)) {
    return value.map(normalize);
  }

  if (
    value !== null &&
    typeof value === 'object'
  ) {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map(key => [
          key,
          normalize(value[key])
        ])
    );
  }

  return value;
}

function createContentHash(value) {
  return createHash('sha256')
    .update(
      JSON.stringify(normalize(value))
    )
    .digest('hex');
}

function getLocalizedJob(job, english) {
  if (!english) return job;

  return {
    ...job,

    title: job.title_en,

    description: job.description_en,

    responsibilities:
      job.responsibilities_en ||
      job.responsibilities,

    requirements:
      job.requirements_en ||
      job.requirements,

    benefits:
      job.benefits_en ||
      job.benefits
  };
}

export function getJobContentHash(
  job,
  url,
  type
) {
  if (type === 'URL_DELETED') {
    return createContentHash({
      url,
      type
    });
  }

  const english = url.startsWith(
    `${BASE_URL}/en/`
  );

  const localizedJob =
    getLocalizedJob(job, english);

  return createContentHash({
    version: 1,

    url,
    type,

    schema: buildJobSchema(
      localizedJob,
      english
    ),

    title: localizedJob.title,

    description:
      localizedJob.description,

    responsibilities:
      localizedJob.responsibilities,

    requirements:
      localizedJob.requirements,

    benefits:
      localizedJob.benefits,

    city: localizedJob.city,

    country: localizedJob.country,

    employmentType:
      localizedJob.employment_type,

    workplaceType:
      localizedJob.workplace_type,

    publishedAt:
      localizedJob.published_at,

    closingDate:
      localizedJob.closing_date
  });
}

export async function enqueueUrl({
  url,
  provider = 'google',
  jobId = null,
  type = 'URL_UPDATED',
  contentHash = null,
  priority = 100
}) {
  return await callRpc(
    'seo_enqueue_url',
    {
      p_url: url,
      p_provider: provider,
      p_job_id: jobId,
      p_notification_type: type,
      p_content_hash: contentHash,
      p_priority: priority
    }
  );
}

export async function enqueueGoogleJob(
  job,
  type = 'URL_UPDATED',
  priority = 100
) {
  if (!job?.slug) {
    return [];
  }

  const urls = getGoogleIndexingUrls(
    job,
    type
  );

  const results = [];

  for (const url of urls) {
    const contentHash =
      getJobContentHash(
        job,
        url,
        type
      );

    const id = await enqueueUrl({
      url,
      provider: 'google',
      jobId: job.id || null,
      type,
      contentHash,
      priority
    });

    results.push({
      id,
      url,
      contentHash,
      provider: 'google'
    });
  }

  return results;
}

export async function enqueueIndexNowJob(
  job,
  type = 'URL_UPDATED',
  priority = 100
) {
  if (!job?.slug) {
    return [];
  }

  if (
    type === 'URL_UPDATED' &&
    !isPublicJob(job)
  ) {
    return [];
  }

  const slug = encodeURIComponent(
    job.slug
  );

  const urls = [
    `${BASE_URL}/jobs/${slug}`
  ];

  if (
    type === 'URL_DELETED' ||
    hasEnglishTranslation(job)
  ) {
    urls.push(
      `${BASE_URL}/en/jobs/${slug}`
    );
  }

  const results = [];

  for (const url of urls) {
    const contentHash =
      getJobContentHash(
        job,
        url,
        type
      );

    const id = await enqueueUrl({
      url,
      provider: 'indexnow',
      jobId: job.id || null,
      type,
      contentHash,
      priority
    });

    results.push({
      id,
      url,
      contentHash,
      provider: 'indexnow'
    });
  }

  return results;
}

export async function enqueueGoogleJobs(
  jobs,
  priority = 100
) {
  if (!Array.isArray(jobs)) {
    throw new Error(
      'Invalid jobs list'
    );
  }

  const results = [];

  for (const job of jobs) {
    const entries =
      await enqueueGoogleJob(
        job,
        'URL_UPDATED',
        priority
      );

    results.push(...entries);
  }

  return {
    jobs: jobs.length,
    urls: results.length,
    results
  };
}

export async function getQueueSummary() {
  const data = await callRpc(
    'seo_queue_summary'
  );

  const empty = {
    total: 0,
    pending: 0,
    processing: 0,
    accepted: 0,
    failed: 0,
    cancelled: 0,
    ready: 0,
    retryExhausted: 0
  };

  return {
    google: {
      ...empty,
      ...(data?.google || {})
    },

    indexnow: {
      ...empty,
      ...(data?.indexnow || {})
    }
  };
}

export async function releaseStaleLocks() {
  return await callRpc(
    'seo_release_stale_locks'
  );
}

export async function claimNextUrl(
  provider,
  mode = 'all'
) {
  const data = await callRpc(
    'seo_claim_next_url_by_priority',
    {
      p_provider: provider,
      p_mode: mode
    }
  );

  return Array.isArray(data)
    ? data[0] || null
    : data || null;
}

export async function finishQueueUrl(
  entry,
  result
) {
  return await callRpc(
    'seo_finish_url',
    {
      p_id: entry.id,

      p_lock_token:
        entry.lock_token,

      p_success:
        Boolean(result.success),

      p_sent_hash:
        entry.content_hash,

      p_sent_type:
        entry.notification_type,

      p_http_status:
        result.status || null,

      p_error:
        result.success
          ? null
          : String(
              result.message ||
              'Unknown error'
            ).slice(0, 2000),

      p_attempted:
        result.attempted === true
    }
  );
}

export async function cancelQueueUrl(
  entry,
  reason
) {
  return await callRpc(
    'seo_cancel_queue_url',
    {
      p_id: entry.id,

      p_lock_token:
        entry.lock_token,

      p_content_hash:
        entry.content_hash,

      p_notification_type:
        entry.notification_type,

      p_reason:
        String(
          reason ||
          'URL no longer eligible'
        ).slice(0, 2000)
    }
  );
}

async function verifyGoogleQueueEntry(
  entry
) {
  let parsedUrl;

  try {
    parsedUrl = new URL(entry.url);

  } catch {
    return {
      action: 'cancel',
      reason: 'Invalid URL'
    };
  }

  if (
    parsedUrl.origin !== BASE_URL ||
    !/^\/(?:en\/)?jobs\/[^/]+$/.test(
      parsedUrl.pathname
    ) ||
    parsedUrl.search ||
    parsedUrl.hash
  ) {
    return {
      action: 'cancel',
      reason: 'Invalid vacancy URL'
    };
  }

  if (
    entry.notification_type === 'URL_DELETED'
  ) {
    return {
      action: 'publish'
    };
  }

  if (
    entry.notification_type !== 'URL_UPDATED'
  ) {
    return {
      action: 'cancel',
      reason: 'Invalid notification type'
    };
  }

  const slug = decodeURIComponent(
    parsedUrl.pathname.split('/').pop()
  );

  const s = getDatabase();

  const { data: job, error } = await s
    .from('jobs')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();

  if (error) {
    throw new Error(
      'Current vacancy verification failed'
    );
  }

  if (!job || !isPublicJob(job)) {
    return {
      action: 'cancel',
      reason:
        'Vacancy is no longer publicly available'
    };
  }

  const eligibleUrls =
    getGoogleIndexingUrls(
      job,
      'URL_UPDATED'
    );

  if (!eligibleUrls.includes(entry.url)) {
    return {
      action: 'cancel',
      reason:
        'URL is no longer eligible for Google Jobs'
    };
  }

  const currentHash =
    getJobContentHash(
      job,
      entry.url,
      entry.notification_type
    );

  if (
    currentHash !== entry.content_hash
  ) {
    return {
      action: 'refresh',
      job,
      contentHash: currentHash,
      reason:
        'Vacancy content changed after synchronization'
    };
  }

  return {
    action: 'publish'
  };
}

async function refreshQueueEntry(
  entry,
  verification
) {
  const s = getDatabase();

  let query = s
    .from('seo_indexing_queue')
    .update({
      job_id:
        verification.job.id || null,

      content_hash:
        verification.contentHash,

      status: 'pending',

      attempt_count: 0,

      next_attempt_at:
        new Date().toISOString(),

      locked_at: null,
      lock_token: null,
      last_error: null
    })
    .eq('id', entry.id)
    .eq('status', 'processing')
    .eq('lock_token', entry.lock_token)
    .eq(
      'notification_type',
      entry.notification_type
    );

  if (entry.content_hash === null) {
    query = query.is(
      'content_hash',
      null
    );

  } else {
    query = query.eq(
      'content_hash',
      entry.content_hash
    );
  }

  const { data, error } = await query
    .select('id')
    .maybeSingle();

  if (error) {
    throw new Error(
      'Queue content refresh failed'
    );
  }

  return Boolean(data?.id);
}

function skippedResult(
  entry,
  message,
  extra = {}
) {
  return {
    url: entry.url,

    type:
      entry.notification_type,

    queueId: entry.id,

    success: false,
    attempted: false,
    status: 0,
    stopped: false,
    message,

    ...extra
  };
}

export async function processGoogleQueue(
  publish,
  options = {}
) {
  if (typeof publish !== 'function') {
    throw new Error(
      'Google publisher missing'
    );
  }

  const limit =
    Number.isInteger(options.limit)
      ? Math.min(
          5,
          Math.max(1, options.limit)
        )
      : 5;

  const batchId =
    options.batchId || randomUUID();

  const source =
    options.source || 'bulk';

  if (!['bulk', 'automatic', 'manual', 'expiration'].includes(source)) {
    throw new Error('Invalid Google queue source');
  }

  const mode = source === 'bulk' ? 'bulk' : 'automatic';

  const results = [];

  let stopped = false;
  let stopReason = null;

  let attempted = 0;
  let inspected = 0;
  let modeExhausted = false;

  const maxInspections =
    Math.max(10, limit * 3);

  await releaseStaleLocks();

  while (
    attempted < limit &&
    inspected < maxInspections
  ) {
    const quota =
      await getGoogleDailyUsage();

    const available =
      source === 'bulk'
        ? quota.bulkRemaining
        : quota.remaining;

    if (available <= 0) {
      stopped = true;

      stopReason =
        'Internal daily quota reached';

      break;
    }

    const entry =
      await claimNextUrl('google', mode);

    if (!entry) {
      modeExhausted = true;
      break;
    }

    inspected++;

    let result;

    try {
      const verification =
        await verifyGoogleQueueEntry(
          entry
        );

      if (
        verification.action === 'cancel'
      ) {
        const saved =
          await cancelQueueUrl(
            entry,
            verification.reason
          );

        if (!saved) {
          const released =
            await finishQueueUrl(
              entry,
              {
                success: false,
                attempted: false,
                status: 0,
                message:
                  'Queue changed during cancellation'
              }
            );

          if (!released) {
            stopped = true;

            stopReason =
              'Queue cancellation conflict';
          }
        }

        results.push(
          skippedResult(
            entry,
            verification.reason,
            {
              cancelled: saved,
              queueSaved: saved
            }
          )
        );

        if (stopped) break;

        continue;
      }

      if (
        verification.action === 'refresh'
      ) {
        const saved =
          await refreshQueueEntry(
            entry,
            verification
          );

        if (!saved) {
          const released =
            await finishQueueUrl(
              entry,
              {
                success: false,
                attempted: false,
                status: 0,
                message:
                  'Queue changed during content refresh'
              }
            );

          if (!released) {
            stopped = true;

            stopReason =
              'Queue refresh conflict';
          }
        }

        results.push(
          skippedResult(
            entry,
            verification.reason,
            {
              refreshed: saved,
              queueSaved: saved
            }
          )
        );

        if (stopped) break;

        continue;
      }

      result = await publish(
        entry,
        {
          source,
          batchId
        }
      );

    } catch (error) {
      result = {
        url: entry.url,

        type:
          entry.notification_type,

        success: false,
        attempted: false,
        stopped: true,
        status: 0,

        message:
          error.message ||
          'Google processing failed'
      };
    }

    if (result.attempted === true) {
      attempted++;
    }

    const saved =
      await finishQueueUrl(
        entry,
        result
      );

    results.push({
      ...result,
      queueId: entry.id,
      queueSaved: saved
    });

    if (
      !saved ||
      result.stopped ||
      [401, 403, 429].includes(
        result.status
      )
    ) {
      stopped = true;

      stopReason = !saved
        ? 'Queue result could not be saved'
        : result.message;

      break;
    }
  }

  const [quota, queue] =
    await Promise.all([
      getGoogleDailyUsage(),
      getQueueSummary()
    ]);

  const remaining =
    queue.google.pending +
    queue.google.failed +
    queue.google.processing;

  return {
    batchId,

    inspected,
    modeExhausted,

    processed: attempted,

    successful: results.filter(
      result => result.success
    ).length,

    failed: results.filter(
      result =>
        !result.success &&
        result.attempted
    ).length,

    cancelled: results.filter(
      result => result.cancelled
    ).length,

    refreshed: results.filter(
      result => result.refreshed
    ).length,

    remaining,

    completed: remaining === 0,

    waiting:
      remaining > 0 &&
      queue.google.ready === 0,

    stopped,
    stopReason,

    quota,
    queue,
    results
  };
}
