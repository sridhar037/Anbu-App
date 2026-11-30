import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import {
  users,
  profiles,
  preferences,
  subscriptions,
  privacySettings,
  userConsents,
} from '../db/schema.ts';

const INITIAL_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'sridharvalla037@gmail.com').toLowerCase();

export interface DbUserRecord {
  id: number;
  uid: string;
  email: string;
  role: string;
  dateOfBirth: string | null;
  isAgeConfirmed: boolean;
  isVerified: boolean;
  isSuspended: boolean;
  isDemo: boolean;
  languagePref: string;
}

export interface AuthRequest extends Request {
  firebaseUser?: DecodedIdToken;
  dbUser?: DbUserRecord;
}

export async function getOrCreateDbUser(
  uid: string,
  email: string,
  displayName?: string
): Promise<DbUserRecord> {
  try {
    const normalizedEmail = email.toLowerCase();
    const isAdmin = normalizedEmail === INITIAL_ADMIN_EMAIL;

    const inserted = await db
      .insert(users)
      .values({
        uid,
        email: normalizedEmail,
        role: isAdmin ? 'admin' : 'user',
        lastActiveAt: new Date(),
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: normalizedEmail,
          lastActiveAt: new Date(),
        },
      })
      .returning();

    const userRow = inserted[0];

    // Ensure owner gets admin role if matching configured admin email
    if (isAdmin && userRow.role !== 'admin') {
      await db.update(users).set({ role: 'admin' }).where(eq(users.id, userRow.id));
      userRow.role = 'admin';
    }

    // Ensure companion records exist safely via onConflictDoNothing
    await db
      .insert(profiles)
      .values({
        userId: userRow.id,
        displayName: displayName || normalizedEmail.split('@')[0] || 'Anbu Member',
        datingPreferences: ['Everyone'],
        city: 'Chennai',
        approxRegion: 'Tamil Nadu',
        tamilProficiency: 'Native / Fluent',
        relationshipIntention: 'Meaningful Relationship',
        bio: '',
      })
      .onConflictDoNothing({ target: profiles.userId });

    await db
      .insert(preferences)
      .values({ userId: userRow.id })
      .onConflictDoNothing({ target: preferences.userId });

    await db
      .insert(subscriptions)
      .values({ userId: userRow.id, tier: 'free', status: 'active' })
      .onConflictDoNothing({ target: subscriptions.userId });

    await db
      .insert(privacySettings)
      .values({ userId: userRow.id })
      .onConflictDoNothing({ target: privacySettings.userId });

    await db
      .insert(userConsents)
      .values([
        { userId: userRow.id, consentType: 'dpdp_privacy', granted: false },
        { userId: userRow.id, consentType: 'ai_processing', granted: true },
        { userId: userRow.id, consentType: 'voice_display', granted: false },
        { userId: userRow.id, consentType: 'terms_18_plus', granted: false },
      ])
      .onConflictDoNothing();

    return {
      id: userRow.id,
      uid: userRow.uid,
      email: userRow.email,
      role: userRow.role,
      dateOfBirth: userRow.dateOfBirth,
      isAgeConfirmed: userRow.isAgeConfirmed,
      isVerified: userRow.isVerified,
      isSuspended: userRow.isSuspended,
      isDemo: userRow.isDemo,
      languagePref: userRow.languagePref,
    };
  } catch (error) {
    console.error('Database user synchronization failed:', error);
    throw new Error('Unable to synchronize account profile right now.', { cause: error });
  }
}

export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required. Please sign in to continue.' });
  }

  const token = authHeader.slice('Bearer '.length).trim();
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.firebaseUser = decoded;
    const dbUser = await getOrCreateDbUser(
      decoded.uid,
      decoded.email || `${decoded.uid}@anbu.app`,
      decoded.name
    );

    if (dbUser.isSuspended) {
      return res.status(403).json({
        error: 'Your account is currently suspended pending moderation review. Contact support to appeal.',
      });
    }

    req.dbUser = dbUser;
    next();
  } catch (error) {
    console.error('Token verification failed:', error);
    return res.status(401).json({ error: 'Invalid or expired sign-in session. Please sign in again.' });
  }
};

export const requireAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.dbUser || req.dbUser.role !== 'admin') {
    return res.status(403).json({ error: 'Administrator privileges required.' });
  }
  next();
};
