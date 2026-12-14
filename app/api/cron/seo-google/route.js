import 'server-only';

import { timingSafeEqual } from 'node:crypto';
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

  if (!secret) {
    return false;
  }

  const authorization =
    request.headers.get('authorization') || '';

  const expected = `Bearer ${secret}`;

  const receivedBuffer =
    Buffer.from(authorization);

  const expectedBuffer =
    Buffer.from(expected);

  if (
    receivedBuffer.length !==
    expectedBuffer.length
  ) {
    return false;
  }

  return timingSafeEqual(
    receivedBuffer,
    expectedBuffer
  );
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
    console.error(
      'SEO cron configuration missing'
    );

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

  let processed = 0;
  let accepted = 0;
  let failed = 0;
  let cancelled = 0;
  let refreshed = 0;

  let stopped = false;
  let stopReason = null;

  try {
    const releasedLocks =
      await releaseStaleLocks();

    const initialQuota =
      await getGoogleDailyUsage();

    const initialQueue =
      await getQueueSummary();

    if (initialQuota.bulkRemaining <= 0) {
      return json({
        success: true,
        skipped: true,
        reason: 'Daily bulk quota reached',
        releasedLocks,
        quota: initialQuota,
        queue: initialQueue.google
      });
    }

    if (initialQueue.google.ready <= 0) {
      return json({
        success: true,
        skipped: true,
        reason: 'No eligible queue entries',
        releasedLocks,
        quota: initialQuota,
        queue: initialQueue.google
      });
    }

    const target = Math.min(
      MAX_REQUESTS_PER_RUN,
      initialQuota.bulkRemaining,
      initialQueue.google.ready
    );

    const batchId = crypto.randomUUID();

    while (processed < target) {
      if (
        Date.now() - startedAt >=
        MAX_RUNTIME_MS
      ) {
        stopped = true;

        stopReason =
          'Runtime safety limit reached';

        break;
      }

      const limit = Math.min(
        BATCH_SIZE,
        target - processed
      );

      const result =
        await processGoogleQueue(
          publishGoogleQueueEntry,
          {
            limit,
            batchId,
            source: 'bulk'
          }
        );

      processed += result.processed || 0;
      accepted += result.successful || 0;
      failed += result.failed || 0;
      cancelled += result.cancelled || 0;
      refreshed += result.refreshed || 0;

      if (result.stopped) {
        stopped = true;

        stopReason =
          result.stopReason ||
          'Queue processing stopped';

        break;
      }

      if (
        result.completed ||
        result.waiting ||
        result.queue?.google?.ready === 0
      ) {
        break;
      }

      if (result.processed === 0) {
        break;
      }

      if (
        result.quota?.bulkRemaining <= 0
      ) {
        break;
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

      message:
        'Automatic Google processing failed',

      durationMs:
        Date.now() - startedAt
    }, 500);
  }
}
