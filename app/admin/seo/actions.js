'use server';

import { createClient } from '@supabase/supabase-js';
import { admin } from '../../../lib/db';

import {
  getGoogleIndexingUrls,
  hasEnglishTranslation,
  getGoogleDailyUsage,
  publishGoogleQueueEntry
} from '../../../lib/google-indexing';

import {
  enqueueGoogleJobs,
  getQueueSummary,
  processGoogleQueue
} from '../../../lib/seo-queue';

import { isPublicJob } from '../../../lib/indexnow';

const BASE_URL = 'https://www.dehaanrecruitment.com';

function getSeoDatabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;

  if (!url || !key) {
    throw new Error(
      'SEO databaseconfiguratie ontbreekt.'
    );
  }

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });
}

async function getEligibleJobs() {
  const s = await admin();

  const jobs = [];
  const pageSize = 500;

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await s
      .from('jobs')
      .select(`
        id,
        slug,
        title,
        status,
        internal_only,
        published_at,
        closing_date,
        country,
        city,
        description,
        responsibilities,
        requirements,
        benefits,
        employment_type,
        workplace_type,
        show_salary,
        salary_min,
        salary_max,
        salary_currency,
        salary_period,
        salary_type,
        salary_amount,
        title_en,
        description_en,
        responsibilities_en,
        requirements_en,
        benefits_en
      `)
      .eq('status', 'published')
      .eq('internal_only', false)
      .order('id', { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (error) {
      console.error(
        'SEO jobs query failed:',
        error.code,
        error.message
      );

      throw new Error(
        'Vacatures ophalen mislukt.'
      );
    }

    jobs.push(...(data || []));

    if (!data || data.length < pageSize) {
      break;
    }
  }

  return jobs.filter(isPublicJob);
}

function getExclusionReasons(job) {
  const reasons = [];

  if (!job.published_at) {
    reasons.push('Publicatiedatum ontbreekt');
  }

  if (!job.title?.trim()) {
    reasons.push('Vacaturetitel ontbreekt');
  }

  if (!job.slug) {
    reasons.push('Vacature-URL ontbreekt');
  }

  if (!job.country) {
    reasons.push('Land ontbreekt');
  }

  if (!job.city) {
    reasons.push('Plaatsnaam ontbreekt');
  }

  if (
    !job.description &&
    !job.responsibilities &&
    !job.requirements &&
    !job.benefits
  ) {
    reasons.push('Vacatureomschrijving ontbreekt');
  }

  if (job.workplace_type === 'remote') {
    reasons.push(
      'Remote vacature zonder ondersteund JobPosting-schema'
    );
  }

  if (!reasons.length) {
    reasons.push(
      'Geen geschikt JobPosting-schema gegenereerd'
    );
  }

  return reasons;
}

async function readIndexingHistory(limit = 100) {
  const s = getSeoDatabase();

  const { data, error } = await s
    .from('seo_indexing_history')
    .select(`
      id,
      job_id,
      url,
      provider,
      notification_type,
      status,
      http_status,
      response_message,
      source,
      batch_id,
      attempt_count,
      created_at,
      requested_at,
      completed_at
    `)
    .order('created_at', {
      ascending: false
    })
    .limit(limit);

  if (error) {
    console.error(
      'SEO history query failed:',
      error.code
    );

    throw new Error(
      'Indexeringshistorie ophalen mislukt.'
    );
  }

  return data || [];
}

async function readHistorySummary() {
  const s = getSeoDatabase();

  const statuses = [
    'pending',
    'processing',
    'accepted',
    'failed',
    'skipped'
  ];

  const providers = [
    'google',
    'indexnow'
  ];

  const entries = await Promise.all(
    providers.flatMap(provider =>
      statuses.map(async status => {
        const { count, error } = await s
          .from('seo_indexing_history')
          .select('id', {
            count: 'exact',
            head: true
          })
          .eq('provider', provider)
          .eq('status', status);

        if (error) {
          throw new Error(
            'SEO-statistieken ophalen mislukt.'
          );
        }

        return {
          provider,
          status,
          count: count || 0
        };
      })
    )
  );

  const summary = {
    google: {},
    indexnow: {}
  };

  for (const entry of entries) {
    summary[entry.provider][entry.status] =
      entry.count;
  }

  for (const provider of providers) {
    summary[provider].total =
      statuses.reduce(
        (total, status) =>
          total + summary[provider][status],
        0
      );
  }

  return summary;
}

export async function getSeoOverview() {
  const jobs = await getEligibleJobs();

  const allUrls = new Set();
  const dutchUrls = new Set();
  const englishUrls = new Set();

  const excludedJobs = [];

  for (const job of jobs) {
    const urls = getGoogleIndexingUrls(
      job,
      'URL_UPDATED'
    );

    const slug = encodeURIComponent(job.slug);

    const dutchUrl =
      `${BASE_URL}/jobs/${slug}`;

    const englishUrl =
      `${BASE_URL}/en/jobs/${slug}`;

    for (const url of urls) {
      allUrls.add(url);

      if (url === dutchUrl) {
        dutchUrls.add(url);
      }

      if (url === englishUrl) {
        englishUrls.add(url);
      }
    }

    if (!urls.length) {
      excludedJobs.push({
        id: job.id,
        title: job.title,
        slug: job.slug,
        country: job.country,
        city: job.city,
        reasons: getExclusionReasons(job)
      });
    }
  }

  const translatedJobs = jobs.filter(
    hasEnglishTranslation
  ).length;

  const [
    quotaResult,
    historyResult,
    summaryResult,
    queueResult
  ] = await Promise.allSettled([
    getGoogleDailyUsage(),
    readIndexingHistory(100),
    readHistorySummary(),
    getQueueSummary()
  ]);

  const warnings = [];

  if (quotaResult.status === 'rejected') {
    warnings.push(
      'Interne Google-quotumteller niet beschikbaar.'
    );
  }

  if (historyResult.status === 'rejected') {
    warnings.push(
      'Indexeringshistorie niet beschikbaar.'
    );
  }

  if (summaryResult.status === 'rejected') {
    warnings.push(
      'Indexeringsstatistieken niet beschikbaar.'
    );
  }

  if (queueResult.status === 'rejected') {
    warnings.push(
      'Permanente indexeringswachtrij niet beschikbaar.'
    );
  }

  return {
    activeJobs: jobs.length,

    publicDutch: jobs.length,
    publicEnglish: translatedJobs,
    publicTotal: jobs.length + translatedJobs,

    dutch: dutchUrls.size,
    english: englishUrls.size,
    totalUrls: allUrls.size,

    untranslatedJobs:
      jobs.length - translatedJobs,

    excludedCount: excludedJobs.length,

    excludedUrls: Math.max(
      0,
      jobs.length +
      translatedJobs -
      allUrls.size
    ),

    excludedJobs,

    quota:
      quotaResult.status === 'fulfilled'
        ? quotaResult.value
        : null,

    history:
      historyResult.status === 'fulfilled'
        ? historyResult.value
        : [],

    historySummary:
      summaryResult.status === 'fulfilled'
        ? summaryResult.value
        : null,

    queue:
      queueResult.status === 'fulfilled'
        ? queueResult.value
        : null,

    warnings
  };
}

export async function getSeoHistory(
  limit = 100
) {
  await admin();

  const safeLimit =
    Number.isInteger(limit)
      ? Math.min(500, Math.max(1, limit))
      : 100;

  return await readIndexingHistory(
    safeLimit
  );
}

export async function getSeoQuota() {
  await admin();

  return await getGoogleDailyUsage();
}

export async function getSeoQueue() {
  await admin();

  return await getQueueSummary();
}

export async function prepareGoogleQueue() {
  await admin();

  const jobs = await getEligibleJobs();

  const prepared = await enqueueGoogleJobs(
    jobs,
    100
  );

  const [queue, quota] = await Promise.all([
    getQueueSummary(),
    getGoogleDailyUsage()
  ]);

  return {
    jobs: prepared.jobs,
    urls: prepared.urls,
    queue,
    quota
  };
}

export async function runGoogleIndexingBatch(
  offset = 0,
  limit = 5,
  batchId = null
) {
  await admin();

  if (
    !Number.isInteger(offset) ||
    offset < 0
  ) {
    throw new Error(
      'Ongeldige batchpositie.'
    );
  }

  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 5
  ) {
    throw new Error(
      'Ongeldige batchgrootte.'
    );
  }

  if (
    batchId !== null &&
    (
      typeof batchId !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        batchId
      )
    )
  ) {
    throw new Error(
      'Ongeldige bulkronde-ID.'
    );
  }

  const result = await processGoogleQueue(
    publishGoogleQueueEntry,
    {
      limit,
      batchId,
      source: 'bulk'
    }
  );

  const queueEmpty =
    result.queue.google.ready === 0;

  return {
    ...result,

    total:
      result.queue.google.total,

    nextOffset:
      offset + result.processed,

    completed:
      result.completed || queueEmpty,

    waiting:
      queueEmpty && !result.completed
  };
}
