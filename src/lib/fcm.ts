import { inArray } from 'drizzle-orm';
import { adminMessaging } from './firebase-admin.ts';
import { db } from '../db/index.ts';
import { fcmTokens } from '../db/schema.ts';

export interface PushPayload {
  userIds: number[];
  title: string;
  body: string;
  data?: Record<string, string>;
}

/**
 * Sends Firebase Cloud Messaging notifications via the HTTP v1 API
 * using the Firebase Admin SDK (OAuth2 / ADC authentication).
 * Automatically prunes stale/unregistered device tokens.
 */
export async function sendFcmHttpV1Push(payload: PushPayload): Promise<{
  attempted: number;
  successCount: number;
  failureCount: number;
}> {
  if (!payload.userIds.length) {
    return { attempted: 0, successCount: 0, failureCount: 0 };
  }

  try {
    const tokenRows = await db
      .select({ token: fcmTokens.token })
      .from(fcmTokens)
      .where(inArray(fcmTokens.userId, payload.userIds));

    const tokens = Array.from(new Set(tokenRows.map((row) => row.token).filter(Boolean)));
    if (tokens.length === 0) {
      return { attempted: 0, successCount: 0, failureCount: 0 };
    }

    const response = await adminMessaging.sendEachForMulticast({
      tokens,
      notification: {
        title: payload.title,
        body: payload.body,
      },
      data: payload.data,
      webpush: {
        notification: {
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
        },
        fcmOptions: {
          link: '/',
        },
      },
      android: {
        priority: 'high',
      },
    });

    const invalidTokens: string[] = [];
    response.responses.forEach((res, idx) => {
      if (!res.success) {
        const code = res.error?.code;
        if (
          code === 'messaging/registration-token-not-registered' ||
          code === 'messaging/invalid-registration-token'
        ) {
          invalidTokens.push(tokens[idx]);
        }
      }
    });

    if (invalidTokens.length > 0) {
      await db.delete(fcmTokens).where(inArray(fcmTokens.token, invalidTokens));
    }

    return {
      attempted: tokens.length,
      successCount: response.successCount,
      failureCount: response.failureCount,
    };
  } catch (error) {
    console.warn('FCM HTTP v1 delivery skipped or unavailable in current runtime:', error);
    return { attempted: 0, successCount: 0, failureCount: 0 };
  }
}
