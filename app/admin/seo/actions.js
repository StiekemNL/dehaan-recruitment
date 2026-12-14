'use server';

import { admin } from '../../../lib/db';
import {
  bulkGoogleIndexing,
  getGoogleIndexingUrls,
  hasEnglishTranslation
} from '../../../lib/google-indexing';
import { isPublicJob } from '../../../lib/indexnow';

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
      .select(
        'id,slug,title,status,internal_only,closing_date,title_en,description_en'
      )
      .eq('status', 'published')
      .eq('internal_only', false)
      .order('id', { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (error) {
      console.error('SEO jobs query failed:', error.code);
      throw new Error('Vacatures ophalen mislukt.');
    }

    jobs.push(...(data || []));

    if (!data || data.length < pageSize) {
      break;
    }
  }

  return jobs.filter(isPublicJob);
}

export async function getSeoOverview() {
  const jobs = await getEligibleJobs();

  const dutch = jobs.length;

  const english = jobs.filter(
    hasEnglishTranslation
  ).length;

  const urls = [
    ...new Set(
      jobs.flatMap(job =>
        getGoogleIndexingUrls(job)
      )
    )
  ];

  return {
    activeJobs: jobs.length,
    dutch,
    english,
    totalUrls: urls.length
  };
}

export async function runGoogleIndexingBatch(
  offset = 0
) {
  if (
    !Number.isInteger(offset) ||
    offset < 0
  ) {
    throw new Error('Ongeldige batchpositie.');
  }

  const jobs = await getEligibleJobs();

  return await bulkGoogleIndexing(
    jobs,
    offset
  );
}
