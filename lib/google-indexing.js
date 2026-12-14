import 'server-only';
import { createSign } from 'node:crypto';
import { isPublicJob } from './indexnow';

const BASE_URL = 'https://www.dehaanrecruitment.com';

async function getAccessToken() {
  const credentials = JSON.parse(
  process.env.GOOGLE_INDEXING_CREDENTIALS || '{}'
);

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
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(10000)
    }
  );

  const data = await response.json();

  if (!response.ok || !data.access_token) {
    throw new Error(`Google authentication failed: ${response.status}`);
  }

  return data.access_token;
}

export async function notifyGoogleIndexing(
  job,
  type = 'URL_UPDATED'
) {
  try {
    if (!job?.slug) return;

    if (!['URL_UPDATED', 'URL_DELETED'].includes(type)) {
      throw new Error('Invalid Google Indexing notification type');
    }

    if (type === 'URL_UPDATED' && !isPublicJob(job)) {
      return;
    }

    const token = await getAccessToken();
    const slug = encodeURIComponent(job.slug);

    const urls = [
      `${BASE_URL}/jobs/${slug}`,
      ...(type === 'URL_DELETED' || (job.title_en?.trim() && job.description_en?.trim()) ? [`${BASE_URL}/en/jobs/${slug}`] : [])
    ];

    await Promise.all(
      urls.map(async url => {
        const response = await fetch(
          'https://indexing.googleapis.com/v3/urlNotifications:publish',
          {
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
          }
        );

        if (response.ok) {
          console.log(
            'Google Indexing accepted:',
            response.status,
            type,
            url
          );
        } else {
          console.warn(
            'Google Indexing response:',
            response.status,
            url,
            await response.text()
          );
        }
      })
    );
  } catch (error) {
    console.warn(
      'Google Indexing notification failed:',
      error instanceof SyntaxError ? 'Invalid credentials JSON' : error.message
    );
  }
}
