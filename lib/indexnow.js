import 'server-only';

const HOST = 'www.dehaanrecruitment.com';
const BASE_URL = `https://${HOST}`;
const KEY = '1b3c8ccdc0404080b22b293cc1fcc5d1';

export function isPublicJob(job) {
  return Boolean(
    job?.slug &&
    job.status === 'published' &&
    job.internal_only === false &&
    (
      !job.closing_date ||
      job.closing_date >= new Date().toISOString().slice(0, 10)
    )
  );
}

export async function notifyIndexNow(...jobs) {
  try {
    const urlList = [...new Set(
      jobs.filter(isPublicJob).flatMap(job => {
        const slug = encodeURIComponent(job.slug);

        return [
          `${BASE_URL}/jobs/${slug}`,
          `${BASE_URL}/en/jobs/${slug}`
        ];
      })
    )];

    if (!urlList.length) return;

    const response = await fetch(
      'https://api.indexnow.org/indexnow',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json; charset=utf-8'
        },
        body: JSON.stringify({
          host: HOST,
          key: KEY,
          keyLocation: `${BASE_URL}/${KEY}.txt`,
          urlList
        }),
        signal: AbortSignal.timeout(5000),
        cache: 'no-store'
      }
    );

    if (response.ok) {
      console.log('IndexNow accepted:', response.status, urlList);
    } else {
      console.warn('IndexNow response:', response.status);
    }
  } catch (error) {
    console.warn('IndexNow notification failed:', error.message);
  }
}
