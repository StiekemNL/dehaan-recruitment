'use server';

import { admin } from '../../../lib/db';

import {
  bulkGoogleIndexing,
  getGoogleIndexingUrls,
  hasEnglishTranslation
} from '../../../lib/google-indexing';

import { isPublicJob } from '../../../lib/indexnow';

const BASE_URL = 'https://www.dehaanrecruitment.com';

async function getEligibleJobs() {
  const s = await admin();

  const { data: allowed, error: authError } =
    await s.rpc('is_recruitment_admin');

  if (authError || allowed !== true) {
    throw new Error('Geen toegang tot SEO-beheer.');
  }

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

    excludedJobs
  };
}

export async function runGoogleIndexingBatch(
  offset = 0
) {
  if (
    !Number.isInteger(offset) ||
    offset < 0
  ) {
    throw new Error(
      'Ongeldige batchpositie.'
    );
  }

  const jobs = await getEligibleJobs();

  return await bulkGoogleIndexing(
    jobs,
    offset
  );
}
