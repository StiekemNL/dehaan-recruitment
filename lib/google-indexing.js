import 'server-only';
import { createSign } from 'node:crypto';
import { isPublicJob } from './indexnow';
import { buildJobSchema } from './job-schema';

const BASE_URL = 'https://www.dehaanrecruitment.com';

const API_URL =
  'https://indexing.googleapis.com/v3/urlNotifications:publish';

const MAX_BATCH_SIZE = 10;

let cachedToken = null;
let tokenExpiresAt = 0;
let tokenPromise = null;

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

  const dutchSchema = buildJobSchema(job, false);

  if (dutchSchema) {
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

    const englishSchema = buildJobSchema(
      englishJob,
      true
    );

    if (englishSchema) {
      urls.push(englishUrl);
    }
  }

  return urls;
}

async function publishUrl(url, type, token) {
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
      console.log(
        'Google Indexing accepted:',
        response.status,
        type,
        url
      );

      return {
        url,
        type,
        success: true,
        status: response.status,
        message: 'Accepted'
      };
    }

    const data = await response.json().catch(() => null);

    const message =
      data?.error?.message ||
      `Google API error: ${response.status}`;

    console.warn(
      'Google Indexing response:',
      response.status,
      url,
      message
    );

    return {
      url,
      type,
      success: false,
      status: response.status,
      message
    };

  } catch (error) {
    console.warn(
      'Google Indexing notification failed:',
      url,
      error.message
    );

    return {
      url,
      type,
      success: false,
      status: 0,
      message: error.message
    };
  }
}

export async function notifyGoogleIndexing(
  job,
  type = 'URL_UPDATED'
) {
  const urls = getGoogleIndexingUrls(job, type);

  if (!urls.length) return [];

  try {
    const token = await getAccessToken();

    return await Promise.all(
      urls.map(url => publishUrl(url, type, token))
    );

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
      message: error.message
    }));
  }
}

export async function bulkGoogleIndexing(
  jobs,
  offset = 0
) {
  if (!Array.isArray(jobs)) {
    throw new Error('Invalid jobs list');
  }

  if (!Number.isInteger(offset) || offset < 0) {
    throw new Error('Invalid batch offset');
  }

  const urls = [
    ...new Set(
      jobs.flatMap(job =>
        getGoogleIndexingUrls(job, 'URL_UPDATED')
      )
    )
  ];

  const batch = urls.slice(
    offset,
    offset + MAX_BATCH_SIZE
  );

  const results = [];

  let stopped = false;
  let stopReason = null;

  if (batch.length) {
    try {
      const token = await getAccessToken();

      for (let i = 0; i < batch.length; i += 2) {
        const group = batch.slice(i, i + 2);

        const groupResults = await Promise.all(
          group.map(url =>
            publishUrl(url, 'URL_UPDATED', token)
          )
        );

        results.push(...groupResults);

        if (
          groupResults.some(result =>
            [401, 403, 429].includes(result.status)
          )
        ) {
          stopped = true;

          stopReason =
            'Authentication, permission or API quota error';

          break;
        }
      }

    } catch (error) {
      stopped = true;
      stopReason = error.message;
    }
  }

  const nextOffset = Math.min(
    offset + results.length,
    urls.length
  );

  return {
    total: urls.length,
    processed: results.length,
    successful: results.filter(r => r.success).length,
    failed: results.filter(r => !r.success).length,
    nextOffset,
    remaining: Math.max(0, urls.length - nextOffset),
    completed: nextOffset >= urls.length,
    stopped,
    stopReason,
    results
  };
}
