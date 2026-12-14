import 'server-only';

import { createSign } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { isPublicJob } from './indexnow';
import { buildJobSchema } from './job-schema';

const BASE_URL = 'https://www.dehaanrecruitment.com';

const API_URL =
  'https://indexing.googleapis.com/v3/urlNotifications:publish';

const MAX_BATCH_SIZE = 10;

let cachedToken = null;
let tokenExpiresAt = 0;
let tokenPromise = null;

function getSeoDatabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;

  if (!url || !key) {
    throw new Error('SEO database configuration missing');
  }

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });
}

async function requestAccessToken() {
  let credentials;

  try {
    credentials = JSON.parse(
      process.env.GOOGLE_INDEXING_CREDENTIALS || '{}'
    );
  } catch {
    throw new Error('Invalid credentials JSON');
  }

  const email = credentials.client_email;
  const privateKey = credentials.private_key;

  if (!email || !privateKey) {
    throw new Error('Google Indexing credentials missing');
  }

  const now = Math.floor(Date.now() / 1000);

  const header = Buffer.from(
    JSON.stringify({
      alg: 'RS256',
      typ: 'JWT'
    })
  ).toString('base64url');

  const payload = Buffer.from(
    JSON.stringify({
      iss: email,
      scope: 'https://www.googleapis.com/auth/indexing',
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600
    })
  ).toString('base64url');

  const unsignedToken = `${header}.${payload}`;

  const signature = createSign('RSA-SHA256')
    .update(unsignedToken)
    .sign(privateKey, 'base64url');

  const assertion = `${unsignedToken}.${signature}`;

  const response = await fetch(
    'https://oauth2.googleapis.com/token',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams({
        grant_type:
          'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(10000)
    }
  );

  const data = await response.json();

  if (!response.ok || !data.access_token) {
    throw new Error(
      `Google authentication failed: ${response.status}`
    );
  }

  cachedToken = data.access_token;

  tokenExpiresAt =
    Date.now() +
    Math.max(
      0,
      Number(data.expires_in || 3600) - 60
    ) * 1000;

  return cachedToken;
}

async function getAccessToken() {
  if (cachedToken && Date.now() < tokenExpiresAt) {
    return cachedToken;
  }

  if (!tokenPromise) {
    tokenPromise = requestAccessToken().finally(() => {
      tokenPromise = null;
    });
  }

  return tokenPromise;
}

export function hasEnglishTranslation(job) {
  return Boolean(
    job?.title_en?.trim() &&
    job?.description_en?.trim()
  );
}

export function getGoogleIndexingUrls(
  job,
  type = 'URL_UPDATED'
) {
  if (!job?.slug) return [];

  if (!['URL_UPDATED', 'URL_DELETED'].includes(type)) {
    return [];
  }

  const slug = encodeURIComponent(job.slug);

  const dutchUrl = `${BASE_URL}/jobs/${slug}`;
  const englishUrl = `${BASE_URL}/en/jobs/${slug}`;

  if (type === 'URL_DELETED') {
    return [dutchUrl, englishUrl];
  }

  if (!isPublicJob(job)) {
    return [];
  }

  const urls = [];

  if (buildJobSchema(job, false)) {
    urls.push(dutchUrl);
  }

  if (hasEnglishTranslation(job)) {
    const englishJob = {
      ...job,
      title: job.title_en,
      description: job.description_en,
      responsibilities:
        job.responsibilities_en || job.responsibilities,
      requirements:
        job.requirements_en || job.requirements,
      benefits:
        job.benefits_en || job.benefits
    };

    if (buildJobSchema(englishJob, true)) {
      urls.push(englishUrl);
    }
  }

  return urls;
}

export async function getGoogleDailyUsage() {
  const s = getSeoDatabase();

  const { data, error } = await s.rpc(
    'seo_google_daily_usage'
  );

  if (error) {
    console.error(
      'SEO quota query failed:',
      error.code
    );

    throw new Error(
      'Google quota information unavailable'
    );
  }

  return data;
}

async function reserveRequest(
  url,
  jobId,
  type,
  source,
  batchId
) {
  const s = getSeoDatabase();

  const { data, error } = await s.rpc(
    'seo_reserve_google_request',
    {
      p_url: url,
      p_job_id: jobId || null,
      p_notification_type: type,
      p_source: source,
      p_batch_id: batchId || null
    }
  );

  if (error) {
    console.error(
      'SEO quota reservation failed:',
      error.code
    );

    throw new Error(
      'Google quota reservation failed'
    );
  }

  return data;
}

async function completeRequest(
  requestId,
  result
) {
  const s = getSeoDatabase();

  const { error } = await s
    .from('seo_indexing_history')
    .update({
      status: result.success
        ? 'accepted'
        : 'failed',

      http_status: result.status || null,

      response_message:
        String(result.message || '').slice(0, 2000),

      completed_at: new Date().toISOString()
    })
    .eq('id', requestId);

  if (error) {
    console.error(
      'SEO history update failed:',
      requestId,
      error.code
    );

    return false;
  }

  return true;
}

async function publishUrl(
  url,
  type,
  token,
  options = {}
) {
  let requestId;

  try {
    requestId = await reserveRequest(
      url,
      options.jobId,
      type,
      options.source || 'automatic',
      options.batchId
    );

  } catch (error) {
    return {
      url,
      type,
      success: false,
      status: 0,
      attempted: false,
      stopped: true,
      message: error.message
    };
  }

  if (!requestId) {
    return {
      url,
      type,
      success: false,
      status: 0,
      attempted: false,
      stopped: true,
      message: 'Internal daily quota reached'
    };
  }

  let result;

  try {
    const response = await fetch(API_URL, {
      method: 'POST',

      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },

      body: JSON.stringify({
        url,
        type
      }),

      cache: 'no-store',

      signal: AbortSignal.timeout(10000)
    });

    if (response.ok) {
      result = {
        url,
        type,
        success: true,
        status: response.status,
        attempted: true,
        message: 'Accepted'
      };

      console.log(
        'Google Indexing accepted:',
        response.status,
        type,
        url
      );

    } else {
      const data = await response.json()
        .catch(() => null);

      result = {
        url,
        type,
        success: false,
        status: response.status,
        attempted: true,

        stopped: [401, 403, 429].includes(
          response.status
        ),

        message:
          data?.error?.message ||
          `Google API error: ${response.status}`
      };

      console.warn(
        'Google Indexing response:',
        response.status,
        url,
        result.message
      );
    }

  } catch (error) {
    result = {
      url,
      type,
      success: false,
      status: 0,
      attempted: true,
      stopped: true,
      message: error.message
    };

    console.warn(
      'Google Indexing notification failed:',
      url,
      error.message
    );
  }

  const historySaved = await completeRequest(
    requestId,
    result
  );

  return {
    ...result,
    requestId,
    historySaved,
    stopped: result.stopped || !historySaved
  };
}

export async function notifyGoogleIndexing(
  job,
  type = 'URL_UPDATED',
  options = {}
) {
  const urls = getGoogleIndexingUrls(job, type);

  if (!urls.length) return [];

  try {
    const token = await getAccessToken();

    const results = [];

    for (const url of urls) {
      const result = await publishUrl(
        url,
        type,
        token,
        {
          jobId: job.id,
          source: options.source || 'automatic',
          batchId: options.batchId || null
        }
      );

      results.push(result);

      if (result.stopped) {
        break;
      }
    }

    return results;

  } catch (error) {
    console.warn(
      'Google Indexing notification failed:',
      error.message
    );

    return urls.map(url => ({
      url,
      type,
      success: false,
      status: 0,
      attempted: false,
      message: error.message
    }));
  }
}

export async function bulkGoogleIndexing(
  jobs,
  offset = 0,
  options = {}
) {
  if (!Array.isArray(jobs)) {
    throw new Error('Invalid jobs list');
  }

  if (!Number.isInteger(offset) || offset < 0) {
    throw new Error('Invalid batch offset');
  }

  const uniqueUrls = new Map();

  for (const job of jobs) {
    const urls = getGoogleIndexingUrls(
      job,
      'URL_UPDATED'
    );

    for (const url of urls) {
      if (!uniqueUrls.has(url)) {
        uniqueUrls.set(url, {
          url,
          jobId: job.id
        });
      }
    }
  }

  const entries = Array.from(
    uniqueUrls.values()
  );

  const requestedLimit =
    Number.isInteger(options.limit) &&
    options.limit > 0
      ? Math.min(options.limit, MAX_BATCH_SIZE)
      : MAX_BATCH_SIZE;

  const batch = entries.slice(
    offset,
    offset + requestedLimit
  );

  const results = [];

  let stopped = false;
  let stopReason = null;
  let attempted = 0;

  if (batch.length) {
    try {
      const usage = await getGoogleDailyUsage();

      if (usage.bulkRemaining <= 0) {
        stopped = true;
        stopReason = 'Internal bulk quota reached';

      } else {
        const token = await getAccessToken();

        for (const entry of batch) {
          const result = await publishUrl(
            entry.url,
            'URL_UPDATED',
            token,
            {
              jobId: entry.jobId,
              source: 'bulk',
              batchId: options.batchId || null
            }
          );

          results.push(result);

          if (result.attempted) {
            attempted += 1;
          }

          if (result.stopped) {
            stopped = true;

            stopReason = result.historySaved === false
              ? 'SEO history could not be saved'
              : result.message;

            break;
          }
        }
      }

    } catch (error) {
      stopped = true;
      stopReason = error.message;
    }
  }

  const nextOffset = Math.min(
    offset + attempted,
    entries.length
  );

  return {
    total: entries.length,

    processed: attempted,

    successful: results.filter(
      r => r.success
    ).length,

    failed: results.filter(
      r => !r.success && r.attempted
    ).length,

    nextOffset,

    remaining: Math.max(
      0,
      entries.length - nextOffset
    ),

    completed: nextOffset >= entries.length,

    stopped,
    stopReason,
    results
  };
}
export async function publishGoogleQueueEntry(
  entry,
  options = {}
) {
  if (
    !entry?.id ||
    !entry?.url ||
    !entry?.lock_token ||
    entry.provider !== 'google'
  ) {
    throw new Error(
      'Invalid Google queue entry'
    );
  }

  const type = entry.notification_type;

  if (
    !['URL_UPDATED', 'URL_DELETED'].includes(type)
  ) {
    throw new Error(
      'Invalid Google notification type'
    );
  }

  const url = new URL(entry.url);

  if (
    url.origin !== BASE_URL ||
    !/^\/(?:en\/)?jobs\/[^/]+$/.test(
      url.pathname
    ) ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      'Invalid Google indexing URL'
    );
  }

  const source = options.source || 'bulk';

  if (
    ![
      'bulk',
      'automatic',
      'manual',
      'expiration'
    ].includes(source)
  ) {
    throw new Error(
      'Invalid Google indexing source'
    );
  }

  try {
    const s = getSeoDatabase();

    const { data: current, error } = await s
      .from('seo_indexing_queue')
      .select(
        'id,status,lock_token,content_hash,notification_type'
      )
      .eq('id', entry.id)
      .maybeSingle();

    if (error) {
      throw new Error(
        'Queue verification failed'
      );
    }

    if (
      !current ||
      current.status !== 'processing' ||
      current.lock_token !== entry.lock_token ||
      current.content_hash !== entry.content_hash ||
      current.notification_type !== type
    ) {
      return {
        url: entry.url,
        type,
        success: false,
        attempted: false,
        stopped: true,
        status: 0,
        message: 'Queue entry changed before processing'
      };
    }

    if (type === 'URL_UPDATED') {
      const slug = decodeURIComponent(
        url.pathname.split('/').pop()
      );

      const { data: job, error: jobError } = await s
        .from('jobs')
        .select('*')
        .eq('slug', slug)
        .maybeSingle();

      if (jobError) {
        throw new Error(
          'Current job verification failed'
        );
      }

      if (
        !job ||
        !getGoogleIndexingUrls(
          job,
          'URL_UPDATED'
        ).includes(entry.url)
      ) {
        return {
          url: entry.url,
          type,
          success: false,
          attempted: false,
          stopped: true,
          status: 0,
          message: 'Job is no longer eligible for indexing'
        };
      }
    }

    if (type === 'URL_DELETED') {
      const response = await fetch(entry.url, {
        method: 'GET',
        redirect: 'manual',
        cache: 'no-store',
        signal: AbortSignal.timeout(10000)
      });

      const robots =
        response.headers.get('x-robots-tag') || '';

      const removable =
        [404, 410].includes(response.status) ||
        /\bnoindex\b/i.test(robots);

      if (response.body) {
        await response.body.cancel().catch(() => {});
      }

      if (!removable) {
        return {
          url: entry.url,
          type,
          success: false,
          attempted: false,
          stopped: true,
          status: 0,
          message: 'URL removal conditions not verified'
        };
      }
    }

    const token = await getAccessToken();

    return await publishUrl(
      entry.url,
      type,
      token,
      {
        jobId: entry.job_id || null,
        source,
        batchId: options.batchId || null
      }
    );

  } catch (error) {
    console.error(
      'Google queue publishing failed:',
      entry.url,
      error.message
    );

    return {
      url: entry.url,
      type,
      success: false,
      attempted: false,
      stopped: true,
      status: 0,
      message: error.message
    };
  }
}
