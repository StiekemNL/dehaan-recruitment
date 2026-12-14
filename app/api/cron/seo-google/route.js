
import 'server-only';

import {
  timingSafeEqual,
  randomUUID
} from 'node:crypto';

import { NextResponse } from 'next/server';

import {
  getQueueSummary,
  processGoogleQueue,
  releaseStaleLocks
} from '../../../../lib/seo-queue';

import {
  getGoogleDailyUsage,
  publishGoogleQueueEntry
} from '../../../../lib/google-indexing';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const MAX_REQUESTS_PER_RUN = 10;
const BATCH_SIZE = 5;
const MAX_RUNTIME_MS = 180000;

function isAuthorized(request) {
  const secret = process.env.CRON_SECRET;

  if (!secret) return false;

  const authorization =
    request.headers.get('authorization') || '';

  const received = Buffer.from(authorization);
  const expected = Buffer.from(`Bearer ${secret}`);

  if (received.length !== expected.length) {
    return false;
  }

  return timingSafeEqual(received, expected);
}

function json(data, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store'
    }
  });
}

export async function GET(request) {
  if (!process.env.CRON_SECRET) {
    return json({
      success: false,
      message: 'Cron configuration missing'
    }, 503);
  }

  if (!isAuthorized(request)) {
    return json({
      success: false,
      message: 'Unauthorized'
    }, 401);
  }

  const startedAt = Date.now();
  const batchId = randomUUID();

  let processed = 0;
  let accepted = 0;
  let failed = 0;
  let cancelled = 0;
  let refreshed = 0;

  let automaticProcessed = 0;
  let bulkProcessed = 0;

  let stopped = false;
  let stopReason = null;

  try {
    const releasedLocks =
      await releaseStaleLocks();

    const initialQuota =
      await getGoogleDailyUsage();

    const initialQueue =
      await getQueueSummary();

    if (
      initialQuota.remaining <= 0 ||
      initialQueue.google.ready <= 0
    ) {
      return json({
        success: true,
        skipped: true,
        reason: initialQuota.remaining <= 0
          ? 'Daily quota reached'
          : 'No eligible queue entries',
        releasedLocks,
        quota: initialQuota,
        queue: initialQueue.google
      });
    }

    // Urgent requests first, regular bulk second.
    for (const source of ['automatic', 'bulk']) {
      if (stopped) break;

      while (processed < MAX_REQUESTS_PER_RUN) {
        if (
          Date.now() - startedAt >=
          MAX_RUNTIME_MS
        ) {
          stopped = true;
          stopReason = 'Runtime safety limit reached';
          break;
        }

        const quota =
          await getGoogleDailyUsage();

        const available = source === 'bulk'
          ? quota.bulkRemaining
          : quota.remaining;

        if (available <= 0) break;

        const limit = Math.min(
          BATCH_SIZE,
          MAX_REQUESTS_PER_RUN - processed,
          available
        );

        const result =
          await processGoogleQueue(
            publishGoogleQueueEntry,
            {
              limit,
              batchId,
              source
            }
          );

        const count = result.processed || 0;

        processed += count;
        accepted += result.successful || 0;
        failed += result.failed || 0;
        cancelled += result.cancelled || 0;
        refreshed += result.refreshed || 0;

        if (source === 'automatic') {
          automaticProcessed += count;
        } else {
          bulkProcessed += count;
        }

        if (result.stopped) {
          stopped = true;
          stopReason =
            result.stopReason ||
            'Queue processing stopped';
          break;
        }

        if (
          result.modeExhausted ||
          result.completed ||
          result.waiting ||
          count === 0
        ) {
          break;
        }
      }
    }

    const [quota, queue] =
      await Promise.all([
        getGoogleDailyUsage(),
        getQueueSummary()
      ]);

    const summary = {
      success: !stopped,
      batchId,

      processed,
      accepted,
      failed,
      cancelled,
      refreshed,

      automaticProcessed,
      bulkProcessed,
      releasedLocks,

      stopped,
      stopReason,

      durationMs:
        Date.now() - startedAt,

      quota,
      queue: queue.google
    };

    console.info(
      'SEO Google cron completed',
      JSON.stringify(summary)
    );

    return json(
      summary,
      stopped ? 503 : 200
    );

  } catch (error) {
    console.error(
      'SEO Google cron failed:',
      error.message
    );

    return json({
      success: false,

      processed,
      accepted,
      failed,
      cancelled,
      refreshed,

      automaticProcessed,
      bulkProcessed,

      message:
        'Automatic Google processing failed',

      durationMs:
        Date.now() - startedAt
    }, 500);
  }
}
