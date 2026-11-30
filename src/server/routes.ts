import express, { type NextFunction, type Request, type Response } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { and, desc, eq, inArray, ne, or, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  users,
  profiles,
  profilePhotos,
  preferences,
  interests,
  profileInterests,
  personalityAnswers,
  likes,
  passes,
  matches,
  messages,
  messageAttachments,
  blocks,
  reports,
  verifications,
  subscriptions,
  payments,
  notifications,
  userConsents,
  privacySettings,
  moderationActions,
  adminAuditLogs,
  moments,
  appSettings,
  supportTickets,
  fcmTokens,
} from '../db/schema.ts';
import { requireAuth, requireAdmin, type AuthRequest } from '../middleware/auth.ts';
import { ensureSeedData, ensureDemoInteractionsForUser } from '../db/seed.ts';
import { buildProjectZipBuffer } from '../lib/zipBuilder.ts';
import {
  computeAnbuCompatibility,
  evaluateMutualEligibility,
  DEFAULT_ANBU_WEIGHTS,
  type AnbuWeights,
  type MatchCandidateData,
} from '../lib/anbuMatch.ts';
import {
  generateTamilIcebreakers,
  generateCompatibilityNarrative,
  generateProfileBioAssist,
  generateVoiceTopicsFromTranscript,
  chatWithAnbuCompanion,
  translateBlogArticle,
  formatGeminiError,
  VERIFIED_TRANSLATION_LANGUAGES,
  AI_COMPANION_MAJOR_LANGUAGES,
  resolveAiCompanionLanguage,
  type TranslatedBlogPayload,
} from '../lib/gemini.ts';
import { ANBU_BLOG_ARTICLES } from '../lib/blogArticles.ts';
import { getLanguageMeta } from '../lib/indianLanguages.ts';
import { DEFAULT_PRICING_CONFIG } from '../lib/constants.ts';
import { sendFcmHttpV1Push } from '../lib/fcm.ts';
import { adminAuth, firebaseProjectId, verifyFirebaseAdminHealth } from '../lib/firebase-admin.ts';
import { broadcastToUsers, getOnlineUserIds } from './ws.ts';

export const apiRouter = express.Router();

// Lightweight in-memory rate limiter for abuse prevention
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || entry.resetAt < now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count++;
  return true;
}

function calcAge(dob: string | null | undefined): number {
  if (!dob) return 26;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return 26;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}

function computeCompleteness(profile: typeof profiles.$inferSelect, photoCount: number, interestCount: number, quizCount: number): number {
  let score = 15;
  if (profile.displayName && profile.displayName.trim().length > 1) score += 10;
  if (profile.bio && profile.bio.trim().length >= 20) score += 15;
  if (profile.profession) score += 10;
  if (profile.education) score += 5;
  if (profile.nativeDistrict) score += 5;
  if (photoCount >= 1) score += Math.min(15, photoCount * 5);
  if (interestCount >= 3) score += 10;
  if (quizCount >= 5) score += 10;
  if (profile.voiceTranscript) score += 5;
  return Math.min(100, score);
}

async function getAppWeights(): Promise<AnbuWeights> {
  const rows = await db.select().from(appSettings).where(eq(appSettings.key, 'anbu_weights'));
  if (!rows[0]) return DEFAULT_ANBU_WEIGHTS;
  return { ...DEFAULT_ANBU_WEIGHTS, ...(rows[0].valueJson as Partial<AnbuWeights>) };
}

async function getPricingConfig() {
  const rows = await db.select().from(appSettings).where(eq(appSettings.key, 'pricing_config'));
  if (!rows[0]) return DEFAULT_PRICING_CONFIG;
  return { ...DEFAULT_PRICING_CONFIG, ...(rows[0].valueJson as typeof DEFAULT_PRICING_CONFIG) };
}

function isSpamContent(text: string): boolean {
  const lower = text.toLowerCase();
  const spamPatterns = ['send money', 'crypto investment', 'whatsapp me on +', 'otp code', 'urgent bank transfer'];
  return spamPatterns.some((p) => lower.includes(p));
}

function isSafeMediaUrl(url: string, kind: 'image' | 'audio'): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (kind === 'image') {
    return (
      trimmed.startsWith('/src/assets/images/') ||
      /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(trimmed) ||
      /^https:\/\//i.test(trimmed)
    );
  }
  return (
    /^data:audio\/(webm|ogg|mp4|mpeg|wav);base64,/i.test(trimmed) ||
    /^https:\/\//i.test(trimmed)
  );
}

const requireAdultConfirmed = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.dbUser?.isAgeConfirmed || !req.dbUser.dateOfBirth || calcAge(req.dbUser.dateOfBirth) < 18) {
    return res.status(403).json({
      error: '18+ age verification and privacy consent are required before accessing matchmaking, profiles, or chat.',
    });
  }
  next();
};

// ============================================================================
// PUBLIC CONFIG & INTEGRATION STATUS
// ============================================================================
apiRouter.get('/config/public', async (_req: Request, res: Response) => {
  try {
    await ensureSeedData();
    const [weights, pricing, allInterests] = await Promise.all([
      getAppWeights(),
      getPricingConfig(),
      db.select().from(interests),
    ]);

    res.json({
      weights,
      pricing,
      interests: allInterests,
      integrations: {
        geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
        razorpayConfigured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
        firebasePhoneAuthEnabled: true,
        fcmHttpV1Configured: Boolean(firebaseProjectId),
      },
    });
  } catch (error) {
    console.error('Failed to load public config:', error);
    res.status(500).json({ error: 'Unable to load application configuration.' });
  }
});

// ============================================================================
// FCM HTTP v1 DEVICE TOKEN REGISTRATION
// ============================================================================
apiRouter.post('/notifications/fcm-token', requireAuth, async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    token: z.string().min(20).max(4096),
    platform: z.enum(['web', 'android', 'ios']).default('web'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid FCM registration token.' });
  }

  try {
    const userId = req.dbUser!.id;
    await db
      .insert(fcmTokens)
      .values({
        userId,
        token: parsed.data.token.trim(),
        platform: parsed.data.platform,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: fcmTokens.token,
        set: {
          userId,
          platform: parsed.data.platform,
          updatedAt: new Date(),
        },
      });
    res.json({ ok: true });
  } catch (error) {
    console.error('Failed to register FCM token:', error);
    res.status(500).json({ error: 'Could not register push notification token.' });
  }
});

apiRouter.delete('/notifications/fcm-token', requireAuth, async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    token: z.string().min(20).max(4096),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid FCM token.' });
  }

  try {
    await db
      .delete(fcmTokens)
      .where(and(eq(fcmTokens.token, parsed.data.token.trim()), eq(fcmTokens.userId, req.dbUser!.id)));
    res.json({ ok: true });
  } catch (error) {
    console.error('Failed to delete FCM token:', error);
    res.status(500).json({ error: 'Could not remove push notification token.' });
  }
});

// ============================================================================
// AUTHENTICATED USER PROFILE & ONBOARDING
// ============================================================================
apiRouter.get('/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeedData();
    const userId = req.dbUser!.id;
    await ensureDemoInteractionsForUser(userId);

    const [
      profileRows,
      photoRows,
      prefRows,
      interestJoin,
      answerRows,
      subRows,
      privacyRows,
      consentRows,
      notifRows,
      verifRows,
    ] = await Promise.all([
      db.select().from(profiles).where(eq(profiles.userId, userId)),
      db.select().from(profilePhotos).where(eq(profilePhotos.userId, userId)).orderBy(profilePhotos.sortOrder),
      db.select().from(preferences).where(eq(preferences.userId, userId)),
      db
        .select({ slug: interests.slug, labelEn: interests.labelEn, labelTa: interests.labelTa })
        .from(profileInterests)
        .innerJoin(interests, eq(profileInterests.interestId, interests.id))
        .where(eq(profileInterests.userId, userId)),
      db.select().from(personalityAnswers).where(eq(personalityAnswers.userId, userId)),
      db.select().from(subscriptions).where(eq(subscriptions.userId, userId)),
      db.select().from(privacySettings).where(eq(privacySettings.userId, userId)),
      db.select().from(userConsents).where(eq(userConsents.userId, userId)),
      db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt)).limit(20),
      db.select().from(verifications).where(eq(verifications.userId, userId)).orderBy(desc(verifications.submittedAt)).limit(1),
    ]);

    res.json({
      user: req.dbUser,
      profile: profileRows[0] || null,
      photos: photoRows,
      preferences: prefRows[0] || null,
      interests: interestJoin,
      personalityAnswers: answerRows,
      subscription: subRows[0] || { tier: 'free', status: 'active' },
      privacy: privacyRows[0] || null,
      consents: consentRows,
      notifications: notifRows,
      verification: verifRows[0] || null,
    });
  } catch (error) {
    console.error('Failed to load /api/me:', error);
    res.status(500).json({ error: 'Unable to load your profile.' });
  }
});

apiRouter.post('/me/age-confirm', requireAuth, async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    acceptDpdp: z.boolean(),
    acceptTerms18Plus: z.boolean(),
    languagePref: z.string().min(2).max(16).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please provide a valid date of birth (YYYY-MM-DD) and consent choices.' });
  }

  const age = calcAge(parsed.data.dateOfBirth);
  if (age < 18 || !parsed.data.acceptTerms18Plus || !parsed.data.acceptDpdp) {
    return res.status(403).json({
      error: 'ANBU is strictly for adults aged 18 and above with explicit privacy consent.',
    });
  }

  try {
    const userId = req.dbUser!.id;
    await db
      .update(users)
      .set({
        dateOfBirth: parsed.data.dateOfBirth,
        isAgeConfirmed: true,
        languagePref: parsed.data.languagePref || req.dbUser!.languagePref,
      })
      .where(eq(users.id, userId));

    for (const consentType of ['terms_18_plus', 'dpdp_privacy'] as const) {
      await db
        .insert(userConsents)
        .values({ userId, consentType, granted: true, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: [userConsents.userId, userConsents.consentType],
          set: { granted: true, updatedAt: new Date() },
        });
    }

    res.json({ ok: true, age, isAgeConfirmed: true });
  } catch (error) {
    console.error('Age confirmation error:', error);
    res.status(500).json({ error: 'Failed to save age confirmation.' });
  }
});

apiRouter.put('/me/profile', requireAuth, requireAdultConfirmed, async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    displayName: z.string().min(2).max(60).optional(),
    genderIdentity: z.string().max(40).optional(),
    genderSelfDescription: z.string().max(60).nullable().optional(),
    showGenderIdentity: z.boolean().optional(),
    datingPreferences: z.array(z.string().max(40)).max(6).optional(),
    connectionPurposes: z.array(z.string().max(40)).max(6).optional(),
    city: z.string().max(60).optional(),
    state: z.string().max(60).optional(),
    approxRegion: z.string().max(60).optional(),
    preferredLanguage: z.string().max(60).optional(),
    motherTongue: z.string().max(60).optional(),
    languagesSpoken: z.array(z.string().max(60)).max(25).optional(),
    tamilProficiency: z.string().max(60).optional(),
    nativeDistrict: z.string().max(60).nullable().optional(),
    education: z.string().max(100).nullable().optional(),
    profession: z.string().max(100).nullable().optional(),
    relationshipIntention: z.string().max(60).optional(),
    lifestyle: z.record(z.string(), z.string()).optional(),
    communicationStyle: z.string().max(60).optional(),
    culturalPreferences: z.record(z.string(), z.unknown()).optional(),
    bio: z.string().max(600).optional(),
    voiceIntroUrl: z.string().max(300000).nullable().optional(),
    voiceTranscript: z.string().max(500).nullable().optional(),
    voiceConsent: z.boolean().optional(),
    festivalPrompt: z.string().max(240).nullable().optional(),
    playlistUrl: z.string().max(250).nullable().optional(),
    hiddenFields: z.array(z.string().max(40)).max(15).optional(),
    pauseMode: z.boolean().optional(),
    invisibleMode: z.boolean().optional(),
    languagePref: z.string().min(2).max(16).optional(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid profile fields provided.' });
  }

  try {
    const userId = req.dbUser!.id;
    const { languagePref, ...profilePatch } = parsed.data;

    if (languagePref) {
      await db.update(users).set({ languagePref }).where(eq(users.id, userId));
    }

    if (profilePatch.state && !profilePatch.approxRegion) {
      profilePatch.approxRegion = profilePatch.state;
    }

    if (profilePatch.playlistUrl && !/^https?:\/\//i.test(profilePatch.playlistUrl)) {
      return res.status(400).json({ error: 'Playlist URL must begin with http:// or https://' });
    }

    if (profilePatch.voiceIntroUrl && !isSafeMediaUrl(profilePatch.voiceIntroUrl, 'audio')) {
      return res.status(400).json({ error: 'Unsupported voice recording format.' });
    }

    const updatedRows = await db
      .update(profiles)
      .set({ ...profilePatch, updatedAt: new Date() })
      .where(eq(profiles.userId, userId))
      .returning();

    const [photoRows, intRows, ansRows] = await Promise.all([
      db.select().from(profilePhotos).where(eq(profilePhotos.userId, userId)),
      db.select().from(profileInterests).where(eq(profileInterests.userId, userId)),
      db.select().from(personalityAnswers).where(eq(personalityAnswers.userId, userId)),
    ]);

    const completenessScore = computeCompleteness(updatedRows[0], photoRows.length, intRows.length, ansRows.length);
    const finalRows = await db
      .update(profiles)
      .set({ completenessScore })
      .where(eq(profiles.userId, userId))
      .returning();

    if (typeof profilePatch.voiceConsent === 'boolean') {
      await db
        .insert(userConsents)
        .values({ userId, consentType: 'voice_display', granted: profilePatch.voiceConsent, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: [userConsents.userId, userConsents.consentType],
          set: { granted: profilePatch.voiceConsent, updatedAt: new Date() },
        });
    }

    res.json({ profile: finalRows[0] });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Could not save profile changes.' });
  }
});

apiRouter.post('/me/photos', requireAuth, requireAdultConfirmed, async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    url: z.string().min(5).max(1500000),
    caption: z.string().max(120).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid photo payload.' });
  }
  const url = parsed.data.url.trim();
  if (!isSafeMediaUrl(url, 'image')) {
    return res.status(400).json({ error: 'Unsupported photo format. Use JPEG, PNG, or WebP.' });
  }

  try {
    const userId = req.dbUser!.id;
    const existing = await db.select().from(profilePhotos).where(eq(profilePhotos.userId, userId));
    if (existing.length >= 6) {
      return res.status(400).json({ error: 'You can upload up to 6 profile photos.' });
    }

    const inserted = await db
      .insert(profilePhotos)
      .values({
        userId,
        url,
        caption: parsed.data.caption || null,
        sortOrder: existing.length,
        isPrimary: existing.length === 0,
        moderationStatus: 'approved',
      })
      .returning();

    res.json({ photo: inserted[0] });
  } catch (error) {
    console.error('Photo upload error:', error);
    res.status(500).json({ error: 'Could not save photo.' });
  }
});

apiRouter.delete('/me/photos/:id', requireAuth, requireAdultConfirmed, async (req: AuthRequest, res: Response) => {
  const photoId = Number(req.params.id);
  if (!Number.isInteger(photoId)) return res.status(400).json({ error: 'Invalid photo ID.' });
  try {
    await db
      .delete(profilePhotos)
      .where(and(eq(profilePhotos.id, photoId), eq(profilePhotos.userId, req.dbUser!.id)));
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: 'Could not remove photo.' });
  }
});

apiRouter.put('/me/interests', requireAuth, requireAdultConfirmed, async (req: AuthRequest, res: Response) => {
  const schema = z.object({ slugs: z.array(z.string()).max(12) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid interests selection.' });

  try {
    const userId = req.dbUser!.id;
    await db.delete(profileInterests).where(eq(profileInterests.userId, userId));
    if (parsed.data.slugs.length > 0) {
      const matched = await db.select().from(interests).where(inArray(interests.slug, parsed.data.slugs));
      for (const item of matched) {
        await db.insert(profileInterests).values({ userId, interestId: item.id }).onConflictDoNothing();
      }
    }
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: 'Could not save interests.' });
  }
});

apiRouter.put('/me/preferences', requireAuth, requireAdultConfirmed, async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    minAge: z.number().int().min(18).max(90),
    maxAge: z.number().int().min(18).max(99),
    maxDistanceKm: z.number().int().min(5).max(5000),
    connectionPurposes: z.array(z.string().max(40)).max(6).optional(),
    preferredGenders: z.array(z.string().max(40)).max(6).optional(),
    preferredStates: z.array(z.string().max(60)).max(36).optional(),
    crossStateMatching: z.boolean().optional(),
    preferredCities: z.array(z.string().max(60)).max(25),
    preferredIntentions: z.array(z.string().max(60)).max(10),
    preferredLanguages: z.array(z.string().max(60)).max(35),
    nativeLanguageOnly: z.boolean().optional(),
    sameLanguagePriority: z.boolean().optional(),
    internationalMatching: z.boolean().optional(),
    preferredInterests: z.array(z.string().max(60)).max(20).optional(),
    lifestyleFilter: z.string().max(60).nullable().optional(),
    onlineOnly: z.boolean().optional(),
    verifiedOnly: z.boolean(),
    recentlyActiveOnly: z.boolean(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid preference values.' });

  try {
    const userId = req.dbUser!.id;
    const normalizedData = {
      ...parsed.data,
      maxAge: Math.max(parsed.data.minAge, parsed.data.maxAge),
    };
    const rows = await db
      .insert(preferences)
      .values({ userId, ...normalizedData, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: preferences.userId,
        set: { ...normalizedData, updatedAt: new Date() },
      })
      .returning();
    res.json({ preferences: rows[0] });
  } catch (error) {
    res.status(500).json({ error: 'Could not save preferences.' });
  }
});

// Dedicated endpoint to persist interface language + native language preferences (even during onboarding before age confirm)
apiRouter.put('/me/language-preferences', requireAuth, async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    languagePref: z.string().min(2).max(16).optional(),
    motherTongue: z.string().min(2).max(60).optional(),
    languagesSpoken: z.array(z.string().min(1).max(60)).max(35).optional(),
    preferredMatchingLanguages: z.array(z.string().min(1).max(60)).max(35).optional(),
    nativeLanguageOnly: z.boolean().optional(),
    sameLanguagePriority: z.boolean().optional(),
    crossStateMatching: z.boolean().optional(),
    internationalMatching: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid language preference payload.' });

  try {
    const userId = req.dbUser!.id;
    const d = parsed.data;

    if (d.languagePref) {
      await db.update(users).set({ languagePref: d.languagePref }).where(eq(users.id, userId));
    }

    const profUpdate: Record<string, unknown> = { updatedAt: new Date() };
    if (d.motherTongue) {
      profUpdate.motherTongue = d.motherTongue;
      profUpdate.preferredLanguage = d.motherTongue;
    }
    if (d.languagesSpoken) {
      profUpdate.languagesSpoken = Array.from(
        new Set([
          ...(d.motherTongue ? [d.motherTongue] : []),
          ...d.languagesSpoken,
        ])
      );
    }
    if (Object.keys(profUpdate).length > 1) {
      await db.update(profiles).set(profUpdate).where(eq(profiles.userId, userId));
    }

    const existingPref = await db.select().from(preferences).where(eq(preferences.userId, userId));
    const cur = existingPref[0];
    const nextPref = {
      preferredLanguages:
        d.preferredMatchingLanguages ??
        cur?.preferredLanguages ??
        (d.motherTongue ? [d.motherTongue] : ['Tamil', 'English']),
      nativeLanguageOnly: d.nativeLanguageOnly ?? cur?.nativeLanguageOnly ?? false,
      sameLanguagePriority: d.sameLanguagePriority ?? cur?.sameLanguagePriority ?? true,
      crossStateMatching: d.crossStateMatching ?? cur?.crossStateMatching ?? true,
      internationalMatching: d.internationalMatching ?? cur?.internationalMatching ?? false,
      updatedAt: new Date(),
    };

    await db
      .insert(preferences)
      .values({
        userId,
        minAge: cur?.minAge ?? 21,
        maxAge: cur?.maxAge ?? 36,
        maxDistanceKm: cur?.maxDistanceKm ?? 250,
        preferredCities: cur?.preferredCities ?? [],
        preferredIntentions: cur?.preferredIntentions ?? [],
        verifiedOnly: cur?.verifiedOnly ?? false,
        recentlyActiveOnly: cur?.recentlyActiveOnly ?? false,
        ...nextPref,
      })
      .onConflictDoUpdate({
        target: preferences.userId,
        set: nextPref,
      });

    res.json({ ok: true });
  } catch (error) {
    console.error('Save language preferences error:', error);
    res.status(500).json({ error: 'Could not save language preferences.' });
  }
});

apiRouter.put('/me/personality', requireAuth, requireAdultConfirmed, async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    answers: z.array(
      z.object({
        questionKey: z.string().min(2).max(60),
        answerValue: z.string().min(1).max(80),
        answerLabel: z.string().min(1).max(200),
      })
    ),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid Manasu Match answers.' });

  try {
    const userId = req.dbUser!.id;
    for (const ans of parsed.data.answers) {
      await db
        .insert(personalityAnswers)
        .values({ userId, ...ans, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: [personalityAnswers.userId, personalityAnswers.questionKey],
          set: { answerValue: ans.answerValue, answerLabel: ans.answerLabel, updatedAt: new Date() },
        });
    }
    res.json({ ok: true, count: parsed.data.answers.length });
  } catch (error) {
    res.status(500).json({ error: 'Could not save Manasu Match answers.' });
  }
});

apiRouter.put('/me/privacy', requireAuth, async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    readReceipts: z.boolean().optional(),
    showOnlineStatus: z.boolean().optional(),
    incognitoDiscovery: z.boolean().optional(),
    hideExactLocation: z.boolean().optional(),
    digitalWellbeingMinutes: z.number().int().min(10).max(180).optional(),
    highContrastMode: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid privacy settings.' });

  try {
    const userId = req.dbUser!.id;
    // Enforce Gold entitlement for incognito discovery
    if (parsed.data.incognitoDiscovery) {
      const subRows = await db.select().from(subscriptions).where(eq(subscriptions.userId, userId));
      if (subRows[0]?.tier !== 'gold') {
        return res.status(403).json({ error: 'Incognito Discovery requires ANBU Gold.' });
      }
    }

    const rows = await db
      .insert(privacySettings)
      .values({ userId, ...parsed.data, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: privacySettings.userId,
        set: { ...parsed.data, updatedAt: new Date() },
      })
      .returning();
    res.json({ privacy: rows[0] });
  } catch (error) {
    res.status(500).json({ error: 'Could not update privacy settings.' });
  }
});

apiRouter.put('/me/consents', requireAuth, async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    consentType: z.enum(['dpdp_privacy', 'ai_processing', 'voice_display', 'terms_18_plus']),
    granted: z.boolean(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid consent payload.' });

  try {
    const userId = req.dbUser!.id;
    const rows = await db
      .insert(userConsents)
      .values({ userId, ...parsed.data, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: [userConsents.userId, userConsents.consentType],
        set: { granted: parsed.data.granted, updatedAt: new Date() },
      })
      .returning();
    res.json({ consent: rows[0] });
  } catch (error) {
    res.status(500).json({ error: 'Could not update consent.' });
  }
});

apiRouter.get('/account/export', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.dbUser!.id;
    const [profile, photos, prefs, answers, consents, privacy, subs, pays] = await Promise.all([
      db.select().from(profiles).where(eq(profiles.userId, userId)),
      db.select().from(profilePhotos).where(eq(profilePhotos.userId, userId)),
      db.select().from(preferences).where(eq(preferences.userId, userId)),
      db.select().from(personalityAnswers).where(eq(personalityAnswers.userId, userId)),
      db.select().from(userConsents).where(eq(userConsents.userId, userId)),
      db.select().from(privacySettings).where(eq(privacySettings.userId, userId)),
      db.select().from(subscriptions).where(eq(subscriptions.userId, userId)),
      db.select().from(payments).where(eq(payments.userId, userId)),
    ]);

    res.json({
      exportedAt: new Date().toISOString(),
      framework: 'India DPDP Personal Data Export',
      account: {
        email: req.dbUser!.email,
        dateOfBirth: req.dbUser!.dateOfBirth,
        isVerified: req.dbUser!.isVerified,
      },
      profile: profile[0] || null,
      photosCount: photos.length,
      preferences: prefs[0] || null,
      manasuMatchAnswers: answers,
      consents,
      privacySettings: privacy[0] || null,
      subscription: subs[0] || null,
      payments: pays,
    });
  } catch (error) {
    res.status(500).json({ error: 'Unable to export account data.' });
  }
});

apiRouter.delete('/account/delete', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.dbUser!.id;
    const uid = req.dbUser!.uid;
    await db.delete(users).where(eq(users.id, userId));
    try {
      await adminAuth.deleteUser(uid);
    } catch {
      // Best-effort Firebase Auth deletion if Admin SDK IAM is not provisioned
    }
    res.json({ ok: true, deleted: true });
  } catch (error) {
    res.status(500).json({ error: 'Unable to delete account right now.' });
  }
});

// ============================================================================
// DISCOVERY, ANBUMATCH AI™, LIKES, SECRET SPARK & SECOND CHANCE
// ============================================================================
apiRouter.get('/discover', requireAuth, requireAdultConfirmed, async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeedData();
    const userId = req.dbUser!.id;
    const cityFilter = typeof req.query.city === 'string' ? req.query.city.trim() : '';
    const stateFilter = typeof req.query.state === 'string' ? req.query.state.trim() : '';
    const intentionFilter = typeof req.query.intention === 'string' ? req.query.intention.trim() : '';
    const purposeFilter = typeof req.query.purpose === 'string' ? req.query.purpose.trim().toLowerCase() : 'everyone';
    const languageFilter = typeof req.query.language === 'string' ? req.query.language.trim() : '';
    const motherTongueFilter = typeof req.query.motherTongue === 'string' ? req.query.motherTongue.trim() : '';
    const nativeOnlyQuery =
      typeof req.query.nativeLanguageOnly === 'string' ? req.query.nativeLanguageOnly === 'true' : undefined;
    const sameLangPriorityQuery =
      typeof req.query.sameLanguagePriority === 'string' ? req.query.sameLanguagePriority === 'true' : undefined;
    const verifiedOnly = req.query.verifiedOnly === 'true';
    const onlineOnlyParam = req.query.onlineOnly === 'true';
    const includeDemo = req.query.includeDemo !== 'false';

    const [
      weights,
      myProfileRows,
      myPrefRows,
      myIntRows,
      myAnsRows,
      myBlocks,
      blockedBy,
      myLikes,
      myPasses,
      likesToMe,
      allUsers,
      allProfiles,
      allPreferences,
      allPhotos,
      allProfileInts,
      allAnswers,
      allPrivacy,
    ] = await Promise.all([
      getAppWeights(),
      db.select().from(profiles).where(eq(profiles.userId, userId)),
      db.select().from(preferences).where(eq(preferences.userId, userId)),
      db
        .select({ labelEn: interests.labelEn })
        .from(profileInterests)
        .innerJoin(interests, eq(profileInterests.interestId, interests.id))
        .where(eq(profileInterests.userId, userId)),
      db.select().from(personalityAnswers).where(eq(personalityAnswers.userId, userId)),
      db.select().from(blocks).where(eq(blocks.blockerId, userId)),
      db.select().from(blocks).where(eq(blocks.blockedId, userId)),
      db.select().from(likes).where(eq(likes.fromUserId, userId)),
      db.select().from(passes).where(eq(passes.fromUserId, userId)),
      db.select().from(likes).where(eq(likes.toUserId, userId)),
      db.select().from(users).where(and(ne(users.id, userId), eq(users.isSuspended, false))),
      db.select().from(profiles),
      db.select().from(preferences),
      db.select().from(profilePhotos),
      db
        .select({ userId: profileInterests.userId, labelEn: interests.labelEn, labelTa: interests.labelTa })
        .from(profileInterests)
        .innerJoin(interests, eq(profileInterests.interestId, interests.id)),
      db.select().from(personalityAnswers),
      db.select().from(privacySettings),
    ]);

    const blockedSet = new Set([...myBlocks.map((b) => b.blockedId), ...blockedBy.map((b) => b.blockerId)]);
    const likedSet = new Set(myLikes.map((l) => l.toUserId));
    const activePassedSet = new Set(myPasses.filter((p) => !p.rewoundAt).map((p) => p.toUserId));
    const likedMeSet = new Set(likesToMe.map((l) => l.fromUserId));
    const onlineSet = new Set(getOnlineUserIds());

    const myProfile = myProfileRows[0];
    const myPref = myPrefRows[0];
    const myAge = calcAge(req.dbUser!.dateOfBirth);
    const effectiveNativeOnly = nativeOnlyQuery ?? Boolean(myPref?.nativeLanguageOnly);
    const effectiveSameLangPriority = sameLangPriorityQuery ?? (myPref?.sameLanguagePriority ?? true);
    const myMotherTongue = myProfile?.motherTongue || myProfile?.preferredLanguage || 'Tamil';
    const myLanguagesSpoken =
      myProfile?.languagesSpoken && myProfile.languagesSpoken.length > 0
        ? myProfile.languagesSpoken
        : [myMotherTongue, 'English'];

    const myCandidate: MatchCandidateData = {
      userId,
      displayName: myProfile?.displayName || 'You',
      age: myAge,
      genderIdentity: myProfile?.genderIdentity || 'Prefer not to say',
      datingPreferences: myProfile?.datingPreferences || ['Everyone'],
      preferredGenders: myPref?.preferredGenders || myProfile?.datingPreferences || ['Everyone'],
      connectionPurposes: myProfile?.connectionPurposes || myPref?.connectionPurposes || ['friendship', 'dating', 'serious'],
      minAge: myPref?.minAge ?? 18,
      maxAge: myPref?.maxAge ?? 99,
      city: myProfile?.city || 'Chennai',
      state: myProfile?.state || 'Tamil Nadu',
      preferredStates: myPref?.preferredStates || [myProfile?.state || 'Tamil Nadu'],
      crossStateMatching: myPref?.crossStateMatching ?? true,
      approxRegion: myProfile?.approxRegion || 'Tamil Nadu',
      approxDistanceKm: 0,
      preferredLanguage: myMotherTongue,
      motherTongue: myMotherTongue,
      languagesSpoken: myLanguagesSpoken,
      preferredLanguages: myPref?.preferredLanguages || [myMotherTongue],
      nativeLanguageOnly: effectiveNativeOnly,
      sameLanguagePriority: effectiveSameLangPriority,
      internationalMatching: Boolean(myPref?.internationalMatching),
      tamilProficiency: myProfile?.tamilProficiency || 'Native / Fluent (தாய்மொழி)',
      relationshipIntention: myProfile?.relationshipIntention || 'Meaningful Relationship',
      lifestyle: myProfile?.lifestyle || {},
      communicationStyle: myProfile?.communicationStyle || 'Thoughtful & Warm',
      interests: myIntRows.map((i) => i.labelEn),
      personalityAnswers: Object.fromEntries(myAnsRows.map((a) => [a.questionKey, a.answerValue])),
      completenessScore: myProfile?.completenessScore || 50,
      pauseMode: myProfile?.pauseMode,
      invisibleMode: myProfile?.invisibleMode,
    };

    const profileMap = new Map(allProfiles.map((p) => [p.userId, p]));
    const prefMap = new Map(allPreferences.map((pr) => [pr.userId, pr]));
    const privacyMap = new Map(allPrivacy.map((p) => [p.userId, p]));

    const effectiveMinAge = Math.max(18, Number(req.query.minAge) || myPref?.minAge || 18);
    const effectiveMaxAge = Math.max(effectiveMinAge, Number(req.query.maxAge) || myPref?.maxAge || 99);
    const effectiveMaxDistance = Number(req.query.maxDistance) || myPref?.maxDistanceKm || 500;
    const effectiveVerifiedOnly = verifiedOnly || Boolean(myPref?.verifiedOnly);
    const effectiveOnlineOnly = onlineOnlyParam || Boolean(myPref?.onlineOnly);
    const savedCities =
      !cityFilter && myPref?.preferredCities && myPref.preferredCities.length > 0
        ? new Set(myPref.preferredCities.map((c) => c.toLowerCase()))
        : null;
    const savedIntentions =
      !intentionFilter && myPref?.preferredIntentions && myPref.preferredIntentions.length > 0
        ? new Set(myPref.preferredIntentions)
        : null;
    const savedInterests =
      myPref?.preferredInterests && myPref.preferredInterests.length > 0
        ? new Set(myPref.preferredInterests.map((i) => i.toLowerCase()))
        : null;
    const lifestyleFilter = myPref?.lifestyleFilter?.trim() || '';

    const candidates = [];
    for (const u of allUsers) {
      if (blockedSet.has(u.id)) continue;
      if (!includeDemo && u.isDemo) continue;
      if (likedSet.has(u.id) || activePassedSet.has(u.id)) continue;

      const p = profileMap.get(u.id);
      if (!p || p.pauseMode || p.invisibleMode) continue;

      const candPref = prefMap.get(u.id);
      const age = calcAge(u.dateOfBirth);
      if (age < 18 || age < effectiveMinAge || age > effectiveMaxAge) continue;
      if (effectiveVerifiedOnly && !u.isVerified) continue;
      if (stateFilter && stateFilter !== 'All' && p.state.toLowerCase() !== stateFilter.toLowerCase()) continue;
      if (cityFilter && cityFilter !== 'All' && p.city.toLowerCase() !== cityFilter.toLowerCase()) continue;
      if (savedCities && !savedCities.has(p.city.toLowerCase())) continue;
      if (intentionFilter && intentionFilter !== 'All' && p.relationshipIntention !== intentionFilter) continue;
      if (savedIntentions && !savedIntentions.has(p.relationshipIntention)) continue;
      if (p.approxDistanceKm > effectiveMaxDistance) continue;

      const userPrivacy = privacyMap.get(u.id);
      const candOnline = userPrivacy?.showOnlineStatus ? onlineSet.has(u.id) || u.isDemo : false;
      if (effectiveOnlineOnly && !candOnline) continue;

      const candMotherTongue = p.motherTongue || p.preferredLanguage || 'Tamil';
      const candLanguagesSpoken =
        p.languagesSpoken && p.languagesSpoken.length > 0
          ? p.languagesSpoken
          : Array.from(new Set([candMotherTongue, 'English']));

      if (motherTongueFilter && motherTongueFilter !== 'All') {
        if (candMotherTongue.toLowerCase() !== motherTongueFilter.toLowerCase()) continue;
      }

      if (languageFilter && languageFilter !== 'All') {
        const candLangs = new Set([candMotherTongue, ...candLanguagesSpoken].map((l) => l.toLowerCase()));
        if (!candLangs.has(languageFilter.toLowerCase())) continue;
      }

      if (lifestyleFilter && lifestyleFilter !== 'Any') {
        const diet = (p.lifestyle?.diet || '').toLowerCase();
        const smoking = (p.lifestyle?.smoking || '').toLowerCase();
        const lf = lifestyleFilter.toLowerCase();
        if (lf === 'non-smoker') {
          if (smoking && smoking !== 'non-smoker' && smoking !== 'never' && smoking !== 'no') continue;
        } else if (diet && !diet.includes(lf)) {
          continue;
        }
      }

      const userPhotos = allPhotos
        .filter((ph) => ph.userId === u.id && ph.moderationStatus === 'approved')
        .sort((a, b) => a.sortOrder - b.sortOrder);
      const userInts = allProfileInts.filter((i) => i.userId === u.id);
      if (savedInterests && !userInts.some((i) => savedInterests.has(i.labelEn.toLowerCase()))) continue;

      const userAns = allAnswers.filter((a) => a.userId === u.id);

      const candData: MatchCandidateData = {
        userId: u.id,
        displayName: p.displayName,
        age,
        genderIdentity: p.genderIdentity,
        datingPreferences: p.datingPreferences,
        preferredGenders: candPref?.preferredGenders || p.datingPreferences,
        connectionPurposes: p.connectionPurposes,
        minAge: candPref?.minAge ?? 18,
        maxAge: candPref?.maxAge ?? 99,
        city: p.city,
        state: p.state,
        preferredStates: candPref?.preferredStates || [p.state],
        crossStateMatching: candPref?.crossStateMatching ?? true,
        approxRegion: p.approxRegion,
        approxDistanceKm: p.approxDistanceKm,
        preferredLanguage: candMotherTongue,
        motherTongue: candMotherTongue,
        languagesSpoken: candLanguagesSpoken,
        preferredLanguages: candPref?.preferredLanguages || candLanguagesSpoken,
        tamilProficiency: p.tamilProficiency,
        relationshipIntention: p.relationshipIntention,
        lifestyle: p.lifestyle,
        communicationStyle: p.communicationStyle,
        interests: userInts.map((i) => i.labelEn),
        personalityAnswers: Object.fromEntries(userAns.map((a) => [a.questionKey, a.answerValue])),
        hasMutualLikeSignal: likedMeSet.has(u.id),
        completenessScore: p.completenessScore,
        pauseMode: p.pauseMode,
        invisibleMode: p.invisibleMode,
      };

      const eligibility = evaluateMutualEligibility(
        { ...myCandidate, minAge: effectiveMinAge, maxAge: effectiveMaxAge },
        candData
      );
      if (!eligibility.eligible) continue;

      if (purposeFilter && purposeFilter !== 'everyone') {
        const candPurposes = (candData.connectionPurposes || []).map((x) => x.toLowerCase());
        if (purposeFilter === 'friendship') {
          const isFriendshipFit =
            candPurposes.some((x) => x === 'friendship' || x === 'casual' || x === 'social') ||
            eligibility.connectionCategory === 'friendship' ||
            eligibility.connectionCategory === 'both';
          if (!isFriendshipFit) continue;
        } else if (purposeFilter === 'dating') {
          if (!candPurposes.includes('dating') && !candPurposes.includes('serious')) continue;
        } else if (purposeFilter === 'partner') {
          if (!candPurposes.includes('partner') && !candPurposes.includes('serious')) continue;
        } else if (!candPurposes.includes(purposeFilter)) {
          continue;
        }
      }

      const compatibility = computeAnbuCompatibility(
        myCandidate,
        candData,
        weights,
        effectiveMaxDistance
      );

      // Respect hidden optional fields & never expose private matching preferences, email, phone, or exact GPS
      const hidden = new Set(p.hiddenFields || []);
      candidates.push({
        userId: u.id,
        isDemo: u.isDemo,
        isVerified: u.isVerified,
        isOnline: userPrivacy?.showOnlineStatus ? onlineSet.has(u.id) || u.isDemo : false,
        displayName: p.displayName,
        age,
        genderIdentity: p.showGenderIdentity ? p.genderIdentity : null,
        city: p.city,
        state: p.state,
        approxRegion: p.approxRegion,
        approxDistanceLabel: `~${Math.max(5, Math.round(p.approxDistanceKm / 5) * 5)} km away`,
        preferredLanguage: candMotherTongue,
        motherTongue: candMotherTongue,
        languagesSpoken: candLanguagesSpoken,
        languageConnection: compatibility.languageConnection,
        tamilProficiency: p.tamilProficiency,
        connectionPurposes: p.connectionPurposes,
        connectionCategory: eligibility.connectionCategory,
        nativeDistrict: hidden.has('nativeDistrict') ? null : p.nativeDistrict,
        education: hidden.has('education') ? null : p.education,
        profession: hidden.has('profession') ? null : p.profession,
        relationshipIntention: p.relationshipIntention,
        lifestyle: hidden.has('lifestyle') ? {} : p.lifestyle,
        communicationStyle: p.communicationStyle,
        culturalPreferences: hidden.has('culturalPreferences') ? {} : p.culturalPreferences,
        bio: p.bio,
        voiceIntroUrl: p.voiceConsent ? p.voiceIntroUrl : null,
        voiceTranscript: p.voiceConsent ? p.voiceTranscript : null,
        voiceConsent: p.voiceConsent,
        festivalPrompt: p.festivalPrompt,
        playlistUrl: p.playlistUrl,
        photos: userPhotos.map((ph) => ph.url),
        interests: userInts.map((i) => ({ labelEn: i.labelEn, labelTa: i.labelTa })),
        manasuAnswersCount: userAns.length,
        compatibility,
      });
    }

    // ANBU NATIVE CONNECT ❤️: Rank native & preferred-language speakers first when sameLanguagePriority is active
    candidates.sort((a, b) => {
      if (effectiveSameLangPriority) {
        const rankA = a.compatibility.isNativeLanguageMatch
          ? 2
          : a.compatibility.isPreferredLanguageMatch
          ? 1
          : 0;
        const rankB = b.compatibility.isNativeLanguageMatch
          ? 2
          : b.compatibility.isPreferredLanguageMatch
          ? 1
          : 0;
        if (rankA !== rankB) return rankB - rankA;
      }
      return b.compatibility.overallScore - a.compatibility.overallScore;
    });

    // Recent skipped profiles eligible for Second Chance (respecting blocks)
    const recentPasses = myPasses
      .filter((p) => !p.rewoundAt && !blockedSet.has(p.toUserId))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 5)
      .map((p) => {
        const prof = profileMap.get(p.toUserId);
        return {
          passId: p.id,
          userId: p.toUserId,
          displayName: prof?.displayName || 'Member',
          city: prof?.city || 'Tamil Nadu',
          passedAt: p.createdAt,
        };
      });

    res.json({
      dailySoulMatches: candidates.slice(0, 3),
      profiles: candidates,
      secondChance: recentPasses,
      weights,
    });
  } catch (error) {
    console.error('Discover failed:', error);
    res.status(500).json({ error: 'Unable to load discovery profiles right now.' });
  }
});

apiRouter.post('/discover/like', requireAuth, requireAdultConfirmed, async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    targetUserId: z.number().int().positive(),
    likeType: z.enum(['like', 'super_spark', 'secret_spark']).default('like'),
    appreciationNote: z.string().max(220).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid like request.' });

  const userId = req.dbUser!.id;
  if (!checkRateLimit(`like:${userId}`, 60, 60 * 60 * 1000)) {
    return res.status(429).json({ error: 'Anti-spam protection: please pause briefly before liking more profiles.' });
  }

  try {
    const { targetUserId, likeType, appreciationNote } = parsed.data;
    if (targetUserId === userId) return res.status(400).json({ error: 'Cannot like your own profile.' });

    // Check blocks
    const blockCheck = await db
      .select()
      .from(blocks)
      .where(
        or(
          and(eq(blocks.blockerId, userId), eq(blocks.blockedId, targetUserId)),
          and(eq(blocks.blockerId, targetUserId), eq(blocks.blockedId, userId))
        )
      );
    if (blockCheck.length > 0) {
      return res.status(403).json({ error: 'Interaction unavailable due to privacy block settings.' });
    }

    // Check daily entitlements
    const subRows = await db.select().from(subscriptions).where(eq(subscriptions.userId, userId));
    const tier = subRows[0]?.tier || 'free';
    const pricing = await getPricingConfig();
    const dailyLimit =
      tier === 'gold'
        ? pricing.gold.dailyLikes
        : tier === 'plus'
        ? pricing.plus.dailyLikes
        : pricing.free.dailyLikes;

    const todayLikes = await db
      .select()
      .from(likes)
      .where(and(eq(likes.fromUserId, userId), sql`${likes.createdAt} >= NOW() - INTERVAL '24 hours'`));

    if (todayLikes.length >= dailyLimit) {
      return res.status(402).json({
        error: `Daily like limit (${dailyLimit}) reached on your current plan. Upgrade to ANBU Plus or Gold for more likes.`,
        upgradeRequired: true,
      });
    }

    if (likeType === 'secret_spark') {
      const secretToday = todayLikes.filter((l) => l.likeType === 'secret_spark');
      if (secretToday.length >= 1) {
        return res.status(400).json({ error: 'You can send 1 Secret Spark appreciation note per day.' });
      }
    }

    if (likeType === 'super_spark' && tier === 'free') {
      return res.status(402).json({
        error: 'Super Sparks are included with ANBU Plus (5/week) and ANBU Gold (10/week).',
        upgradeRequired: true,
      });
    }

    await db
      .insert(likes)
      .values({
        fromUserId: userId,
        toUserId: targetUserId,
        likeType,
        appreciationNote: appreciationNote?.trim() || null,
      })
      .onConflictDoUpdate({
        target: [likes.fromUserId, likes.toUserId],
        set: { likeType, appreciationNote: appreciationNote?.trim() || null },
      });

    // Check if target already liked me OR if target is a verified Demo profile (instant demo match on Super Spark or reciprocal like)
    const reciprocal = await db
      .select()
      .from(likes)
      .where(and(eq(likes.fromUserId, targetUserId), eq(likes.toUserId, userId)));
    const targetUserRows = await db.select().from(users).where(eq(users.id, targetUserId));
    const shouldMatch = reciprocal.length > 0 || (targetUserRows[0]?.isDemo && likeType === 'super_spark');

    let createdMatch = null;
    if (shouldMatch) {
      const existingMatch = await db
        .select()
        .from(matches)
        .where(
          or(
            and(eq(matches.userAId, userId), eq(matches.userBId, targetUserId)),
            and(eq(matches.userAId, targetUserId), eq(matches.userBId, userId))
          )
        );
      if (existingMatch.length === 0) {
        const inserted = await db
          .insert(matches)
          .values({
            userAId: userId,
            userBId: targetUserId,
            compatibilityScore: 88,
            status: 'active',
          })
          .returning();
        createdMatch = inserted[0];

        await db.insert(notifications).values({
          userId,
          type: 'match',
          title: 'New Mutual Anbu Match!',
          body: 'You both expressed mutual interest. Say வணக்கம் or invite them to Coffee Connect.',
        });

        broadcastToUsers([userId, targetUserId], {
          type: 'match:created',
          matchId: createdMatch.id,
        });

        void sendFcmHttpV1Push({
          userIds: [userId, targetUserId],
          title: 'New Mutual Anbu Match!',
          body: 'You both expressed mutual interest. Say வணக்கம் or invite them to Coffee Connect.',
          data: { type: 'match', matchId: String(createdMatch.id) },
        });
      } else {
        createdMatch = existingMatch[0];
      }
    }

    res.json({ ok: true, isMatch: Boolean(createdMatch), match: createdMatch });
  } catch (error) {
    console.error('Like failed:', error);
    res.status(500).json({ error: 'Unable to send like right now.' });
  }
});

apiRouter.post('/discover/pass', requireAuth, requireAdultConfirmed, async (req: AuthRequest, res: Response) => {
  const schema = z.object({ targetUserId: z.number().int().positive() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid target user.' });

  const userId = req.dbUser!.id;
  if (parsed.data.targetUserId === userId) {
    return res.status(400).json({ error: 'Cannot pass on your own profile.' });
  }

  try {
    const targetExists = await db.select({ id: users.id }).from(users).where(eq(users.id, parsed.data.targetUserId));
    if (!targetExists[0]) {
      return res.status(404).json({ error: 'Target profile not found.' });
    }

    const existing = await db
      .select()
      .from(passes)
      .where(
        and(
          eq(passes.fromUserId, userId),
          eq(passes.toUserId, parsed.data.targetUserId),
          sql`${passes.rewoundAt} IS NULL`
        )
      );
    if (existing.length === 0) {
      await db.insert(passes).values({ fromUserId: userId, toUserId: parsed.data.targetUserId });
    }
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: 'Could not skip profile.' });
  }
});

apiRouter.post('/discover/rewind', requireAuth, requireAdultConfirmed, async (req: AuthRequest, res: Response) => {
  const schema = z.object({ passId: z.number().int().positive().optional() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid rewind request.' });

  try {
    const userId = req.dbUser!.id;
    const recent = await db
      .select()
      .from(passes)
      .where(and(eq(passes.fromUserId, userId), sql`${passes.rewoundAt} IS NULL`))
      .orderBy(desc(passes.createdAt))
      .limit(1);

    const targetPass = parsed.data.passId
      ? recent.find((p) => p.id === parsed.data.passId) || recent[0]
      : recent[0];

    if (!targetPass) {
      return res.status(404).json({ error: 'No recently skipped profile available for Second Chance.' });
    }

    await db.update(passes).set({ rewoundAt: new Date() }).where(eq(passes.id, targetPass.id));
    res.json({ ok: true, rewoundUserId: targetPass.toUserId });
  } catch (error) {
    res.status(500).json({ error: 'Could not rewind profile.' });
  }
});

// ============================================================================
// LIKES RECEIVED & MUTUAL MATCHES
// ============================================================================
apiRouter.get('/likes/received', requireAuth, requireAdultConfirmed, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.dbUser!.id;
    const [subRows, incomingLikes, myBlocks, blockedBy, existingMatches] = await Promise.all([
      db.select().from(subscriptions).where(eq(subscriptions.userId, userId)),
      db.select().from(likes).where(eq(likes.toUserId, userId)).orderBy(desc(likes.createdAt)),
      db.select().from(blocks).where(eq(blocks.blockerId, userId)),
      db.select().from(blocks).where(eq(blocks.blockedId, userId)),
      db.select().from(matches).where(or(eq(matches.userAId, userId), eq(matches.userBId, userId))),
    ]);

    const tier = subRows[0]?.tier || 'free';
    const canSeeSenders = tier === 'plus' || tier === 'gold';
    const blockedSet = new Set([...myBlocks.map((b) => b.blockedId), ...blockedBy.map((b) => b.blockerId)]);
    const matchedSet = new Set(existingMatches.map((m) => (m.userAId === userId ? m.userBId : m.userAId)));

    const senderIds = incomingLikes
      .filter((l) => !blockedSet.has(l.fromUserId) && !matchedSet.has(l.fromUserId))
      .map((l) => l.fromUserId);

    if (senderIds.length === 0) {
      return res.json({ tier, canSeeSenders, likes: [] });
    }

    const [senderUsers, senderProfiles, senderPhotos] = await Promise.all([
      db.select().from(users).where(inArray(users.id, senderIds)),
      db.select().from(profiles).where(inArray(profiles.userId, senderIds)),
      db.select().from(profilePhotos).where(inArray(profilePhotos.userId, senderIds)),
    ]);

    const uMap = new Map(senderUsers.map((u) => [u.id, u]));
    const pMap = new Map(senderProfiles.map((p) => [p.userId, p]));

    const result = incomingLikes
      .filter((l) => !blockedSet.has(l.fromUserId) && !matchedSet.has(l.fromUserId))
      .map((l) => {
        const u = uMap.get(l.fromUserId);
        const p = pMap.get(l.fromUserId);
        const photo = senderPhotos.find((ph) => ph.userId === l.fromUserId)?.url || null;
        const isSecret = l.likeType === 'secret_spark';
        const revealed = canSeeSenders && !isSecret;

        return {
          likeId: l.id,
          fromUserId: l.fromUserId,
          likeType: l.likeType,
          appreciationNote: l.appreciationNote,
          createdAt: l.createdAt,
          isDemo: u?.isDemo || false,
          revealed,
          displayName: revealed ? p?.displayName || 'Member' : isSecret ? 'Secret Spark Admirer' : 'Someone in Tamil Nadu',
          age: u ? calcAge(u.dateOfBirth) : 26,
          city: p?.city || 'Chennai',
          relationshipIntention: p?.relationshipIntention || 'Meaningful Relationship',
          photo,
        };
      });

    res.json({ tier, canSeeSenders, likes: result });
  } catch (error) {
    console.error('Likes received error:', error);
    res.status(500).json({ error: 'Unable to load likes received.' });
  }
});

apiRouter.get('/matches', requireAuth, requireAdultConfirmed, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.dbUser!.id;
    const [matchRows, myBlocks, blockedBy] = await Promise.all([
      db
        .select()
        .from(matches)
        .where(and(eq(matches.status, 'active'), or(eq(matches.userAId, userId), eq(matches.userBId, userId))))
        .orderBy(desc(matches.createdAt)),
      db.select().from(blocks).where(eq(blocks.blockerId, userId)),
      db.select().from(blocks).where(eq(blocks.blockedId, userId)),
    ]);

    const blockedSet = new Set([...myBlocks.map((b) => b.blockedId), ...blockedBy.map((b) => b.blockerId)]);
    const active = matchRows.filter((m) => {
      const otherId = m.userAId === userId ? m.userBId : m.userAId;
      return !blockedSet.has(otherId);
    });

    const otherIds = active.map((m) => (m.userAId === userId ? m.userBId : m.userAId));
    if (otherIds.length === 0) return res.json({ matches: [] });

    const [otherUsers, otherProfiles, otherPhotos, matchMessages, otherInterests] = await Promise.all([
      db.select().from(users).where(inArray(users.id, otherIds)),
      db.select().from(profiles).where(inArray(profiles.userId, otherIds)),
      db.select().from(profilePhotos).where(inArray(profilePhotos.userId, otherIds)),
      db
        .select()
        .from(messages)
        .where(inArray(messages.matchId, active.map((m) => m.id)))
        .orderBy(desc(messages.createdAt)),
      db
        .select({ userId: profileInterests.userId, labelEn: interests.labelEn })
        .from(profileInterests)
        .innerJoin(interests, eq(profileInterests.interestId, interests.id))
        .where(inArray(profileInterests.userId, otherIds)),
    ]);

    const uMap = new Map(otherUsers.map((u) => [u.id, u]));
    const pMap = new Map(otherProfiles.map((p) => [p.userId, p]));
    const onlineSet = new Set(getOnlineUserIds());

    const enriched = active.map((m) => {
      const otherId = m.userAId === userId ? m.userBId : m.userAId;
      const u = uMap.get(otherId);
      const p = pMap.get(otherId);
      const photo = otherPhotos.find((ph) => ph.userId === otherId)?.url || null;
      const lastMsg = matchMessages.find((msg) => msg.matchId === m.id && !msg.isDeleted);
      const unreadCount = matchMessages.filter(
        (msg) => msg.matchId === m.id && msg.senderId !== userId && !msg.isRead && !msg.isDeleted
      ).length;

      return {
        matchId: m.id,
        compatibilityScore: m.compatibilityScore,
        compatibilityBreakdown: m.compatibilityBreakdown,
        createdAt: m.createdAt,
        unreadCount,
        lastMessage: lastMsg
          ? { content: lastMsg.content, createdAt: lastMsg.createdAt, messageType: lastMsg.messageType }
          : null,
        partner: {
          userId: otherId,
          displayName: p?.displayName || 'Member',
          age: u ? calcAge(u.dateOfBirth) : 26,
          city: p?.city || 'Chennai',
          profession: p?.profession || null,
          relationshipIntention: p?.relationshipIntention || 'Meaningful Relationship',
          playlistUrl: p?.playlistUrl || null,
          voiceTranscript: p?.voiceConsent ? p.voiceTranscript : null,
          isVerified: u?.isVerified || false,
          isDemo: u?.isDemo || false,
          isOnline: onlineSet.has(otherId) || Boolean(u?.isDemo),
          photo,
          interests: otherInterests.filter((i) => i.userId === otherId).map((i) => i.labelEn),
        },
      };
    });

    res.json({ matches: enriched });
  } catch (error) {
    console.error('Get matches failed:', error);
    res.status(500).json({ error: 'Unable to load your connections.' });
  }
});

apiRouter.post('/matches/:matchId/unmatch', requireAuth, requireAdultConfirmed, async (req: AuthRequest, res: Response) => {
  const matchId = Number(req.params.matchId);
  if (!Number.isInteger(matchId)) return res.status(400).json({ error: 'Invalid match ID.' });

  try {
    const userId = req.dbUser!.id;
    const rows = await db
      .select()
      .from(matches)
      .where(and(eq(matches.id, matchId), or(eq(matches.userAId, userId), eq(matches.userBId, userId))));
    if (!rows[0]) return res.status(404).json({ error: 'Match not found.' });

    await db.update(matches).set({ status: 'unmatched' }).where(eq(matches.id, matchId));
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: 'Unable to unmatch right now.' });
  }
});

// ============================================================================
// REAL-TIME PRIVATE MESSAGING
// ============================================================================
apiRouter.get('/matches/:matchId/messages', requireAuth, requireAdultConfirmed, async (req: AuthRequest, res: Response) => {
  const matchId = Number(req.params.matchId);
  if (!Number.isInteger(matchId)) return res.status(400).json({ error: 'Invalid match ID.' });

  try {
    const userId = req.dbUser!.id;
    const matchRows = await db
      .select()
      .from(matches)
      .where(
        and(
          eq(matches.id, matchId),
          eq(matches.status, 'active'),
          or(eq(matches.userAId, userId), eq(matches.userBId, userId))
        )
      );
    if (!matchRows[0]) return res.status(403).json({ error: 'You do not have access to this conversation.' });

    const partnerId = matchRows[0].userAId === userId ? matchRows[0].userBId : matchRows[0].userAId;

    // Mark incoming messages as read if readReceipts enabled and notify partner in real time
    const myPrivacy = await db.select().from(privacySettings).where(eq(privacySettings.userId, userId));
    if (myPrivacy[0]?.readReceipts !== false) {
      const readUpdated = await db
        .update(messages)
        .set({ isRead: true })
        .where(and(eq(messages.matchId, matchId), ne(messages.senderId, userId), eq(messages.isRead, false)))
        .returning({ id: messages.id });

      if (readUpdated.length > 0) {
        broadcastToUsers([partnerId], {
          type: 'chat:read',
          matchId,
          readerId: userId,
        });
      }
    }

    const msgRows = await db
      .select()
      .from(messages)
      .where(eq(messages.matchId, matchId))
      .orderBy(messages.createdAt);

    const msgIds = msgRows.map((m) => m.id);
    const attachments = msgIds.length
      ? await db.select().from(messageAttachments).where(inArray(messageAttachments.messageId, msgIds))
      : [];

    const attByMsg = new Map<number, typeof attachments>();
    for (const a of attachments) {
      if (!attByMsg.has(a.messageId)) attByMsg.set(a.messageId, []);
      attByMsg.get(a.messageId)!.push(a);
    }

    res.json({
      messages: msgRows.map((m) => ({
        ...m,
        content: m.isDeleted ? 'This message was deleted' : m.content,
        attachments: attByMsg.get(m.id) || [],
      })),
    });
  } catch (error) {
    res.status(500).json({ error: 'Unable to load messages.' });
  }
});

apiRouter.post('/matches/:matchId/messages', requireAuth, requireAdultConfirmed, async (req: AuthRequest, res: Response) => {
  const matchId = Number(req.params.matchId);
  if (!Number.isInteger(matchId)) return res.status(400).json({ error: 'Invalid match ID.' });

  const schema = z.object({
    content: z.string().min(1).max(2000),
    messageType: z.enum(['text', 'voice', 'image', 'coffee_invite', 'sticker']).default('text'),
    replyToId: z.number().int().positive().nullable().optional(),
    attachmentDataUrl: z.string().max(1500000).optional(),
    coffeeDetails: z
      .object({
        venue: z.string().max(120),
        mode: z.enum(['Virtual Video Coffee', 'Public Safe Cafe']),
        proposedTime: z.string().max(60),
      })
      .optional(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid message payload.' });

  if (parsed.data.attachmentDataUrl) {
    const kind = parsed.data.messageType === 'voice' ? 'audio' : 'image';
    if (!isSafeMediaUrl(parsed.data.attachmentDataUrl, kind)) {
      return res.status(400).json({ error: 'Unsupported media attachment format.' });
    }
  }

  const userId = req.dbUser!.id;
  if (!checkRateLimit(`msg:${userId}`, 120, 10 * 60 * 1000)) {
    return res.status(429).json({ error: 'Message rate limit reached. Please slow down.' });
  }

  try {
    const matchRows = await db
      .select()
      .from(matches)
      .where(
        and(
          eq(matches.id, matchId),
          eq(matches.status, 'active'),
          or(eq(matches.userAId, userId), eq(matches.userBId, userId))
        )
      );
    const match = matchRows[0];
    if (!match) return res.status(403).json({ error: 'Mutual match required to message.' });

    const partnerId = match.userAId === userId ? match.userBId : match.userAId;
    const spam = isSpamContent(parsed.data.content);

    const inserted = await db
      .insert(messages)
      .values({
        matchId,
        senderId: userId,
        content: parsed.data.content.trim(),
        messageType: parsed.data.messageType,
        replyToId: parsed.data.replyToId || null,
        flaggedSpam: spam,
      })
      .returning();

    const savedMsg = inserted[0];
    let savedAttachment = null;

    if (parsed.data.attachmentDataUrl) {
      const att = await db
        .insert(messageAttachments)
        .values({
          messageId: savedMsg.id,
          mediaType: parsed.data.messageType === 'voice' ? 'audio' : 'image',
          storageKey: parsed.data.attachmentDataUrl,
          metadata: {},
        })
        .returning();
      savedAttachment = att[0];
    } else if (parsed.data.coffeeDetails) {
      const att = await db
        .insert(messageAttachments)
        .values({
          messageId: savedMsg.id,
          mediaType: 'coffee_card',
          storageKey: 'coffee-connect',
          metadata: parsed.data.coffeeDetails,
        })
        .returning();
      savedAttachment = att[0];
    }

    const payload = {
      ...savedMsg,
      attachments: savedAttachment ? [savedAttachment] : [],
    };

    broadcastToUsers([userId, partnerId], {
      type: 'chat:message',
      matchId,
      message: payload,
    });

    const senderProf = await db
      .select({ displayName: profiles.displayName })
      .from(profiles)
      .where(eq(profiles.userId, userId));
    const senderName = senderProf[0]?.displayName || 'Your ANBU match';
    void sendFcmHttpV1Push({
      userIds: [partnerId],
      title: `New message from ${senderName}`,
      body:
        parsed.data.messageType === 'coffee_invite'
          ? 'Sent you a Coffee Connect invitation ☕'
          : parsed.data.messageType === 'voice'
          ? 'Sent a voice message'
          : parsed.data.content.trim().slice(0, 120),
      data: { type: 'chat_message', matchId: String(matchId) },
    });

    res.status(201).json({ message: payload });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ error: 'Could not send message.' });
  }
});

apiRouter.patch('/messages/:id/reaction', requireAuth, requireAdultConfirmed, async (req: AuthRequest, res: Response) => {
  const msgId = Number(req.params.id);
  const schema = z.object({ reaction: z.string().max(12) });
  const parsed = schema.safeParse(req.body);
  if (!Number.isInteger(msgId) || !parsed.success) return res.status(400).json({ error: 'Invalid reaction.' });

  try {
    const userId = req.dbUser!.id;
    const msgRows = await db.select().from(messages).where(eq(messages.id, msgId));
    if (!msgRows[0]) return res.status(404).json({ error: 'Message not found.' });

    const matchRows = await db
      .select()
      .from(matches)
      .where(
        and(
          eq(matches.id, msgRows[0].matchId),
          or(eq(matches.userAId, userId), eq(matches.userBId, userId))
        )
      );
    if (!matchRows[0]) return res.status(403).json({ error: 'Unauthorized.' });

    const updated = await db
      .update(messages)
      .set({ reaction: parsed.data.reaction })
      .where(eq(messages.id, msgId))
      .returning();

    broadcastToUsers([matchRows[0].userAId, matchRows[0].userBId], {
      type: 'chat:reaction',
      matchId: matchRows[0].id,
      messageId: msgId,
      reaction: parsed.data.reaction,
    });

    res.json({ message: updated[0] });
  } catch (error) {
    res.status(500).json({ error: 'Could not update reaction.' });
  }
});

apiRouter.delete('/messages/:id', requireAuth, requireAdultConfirmed, async (req: AuthRequest, res: Response) => {
  const msgId = Number(req.params.id);
  if (!Number.isInteger(msgId)) return res.status(400).json({ error: 'Invalid message ID.' });

  try {
    const userId = req.dbUser!.id;
    const updated = await db
      .update(messages)
      .set({ isDeleted: true, content: 'This message was deleted' })
      .where(and(eq(messages.id, msgId), eq(messages.senderId, userId)))
      .returning();

    if (!updated[0]) return res.status(404).json({ error: 'Message not found or not owned by you.' });

    const matchRows = await db.select().from(matches).where(eq(matches.id, updated[0].matchId));
    if (matchRows[0]) {
      broadcastToUsers([matchRows[0].userAId, matchRows[0].userBId], {
        type: 'chat:deleted',
        matchId: matchRows[0].id,
        messageId: msgId,
      });
    }

    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: 'Could not delete message.' });
  }
});

// ============================================================================
// MOMENTS & TAMIL CULTURE CONNECT
// ============================================================================
apiRouter.get('/moments', requireAuth, requireAdultConfirmed, async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeedData();
    const userId = req.dbUser!.id;
    const [myBlocks, blockedBy, rows] = await Promise.all([
      db.select().from(blocks).where(eq(blocks.blockerId, userId)),
      db.select().from(blocks).where(eq(blocks.blockedId, userId)),
      db
        .select({
          id: moments.id,
          userId: moments.userId,
          category: moments.category,
          promptTa: moments.promptTa,
          promptEn: moments.promptEn,
          caption: moments.caption,
          imageUrl: moments.imageUrl,
          likesCount: moments.likesCount,
          createdAt: moments.createdAt,
          displayName: profiles.displayName,
          city: profiles.city,
          isDemo: users.isDemo,
          isVerified: users.isVerified,
        })
        .from(moments)
        .innerJoin(profiles, eq(moments.userId, profiles.userId))
        .innerJoin(users, eq(moments.userId, users.id))
        .where(eq(users.isSuspended, false))
        .orderBy(desc(moments.createdAt))
        .limit(40),
    ]);

    const blockedSet = new Set([...myBlocks.map((b) => b.blockedId), ...blockedBy.map((b) => b.blockerId)]);
    const visibleRows = rows.filter((r) => !blockedSet.has(r.userId)).slice(0, 30);

    const userIds = Array.from(new Set(visibleRows.map((r) => r.userId)));
    const photos = userIds.length
      ? await db.select().from(profilePhotos).where(inArray(profilePhotos.userId, userIds))
      : [];

    res.json({
      moments: visibleRows.map((r) => ({
        ...r,
        authorPhoto: photos.find((p) => p.userId === r.userId)?.url || null,
      })),
    });
  } catch (error) {
    res.status(500).json({ error: 'Could not load Moments feed.' });
  }
});

apiRouter.post('/moments', requireAuth, requireAdultConfirmed, async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    category: z.string().min(2).max(40),
    promptTa: z.string().min(2).max(120),
    promptEn: z.string().min(2).max(120),
    caption: z.string().min(4).max(400),
    imageUrl: z.string().max(1500000).nullable().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid moment details.' });

  if (parsed.data.imageUrl && !isSafeMediaUrl(parsed.data.imageUrl, 'image')) {
    return res.status(400).json({ error: 'Unsupported moment image format.' });
  }

  try {
    const inserted = await db
      .insert(moments)
      .values({
        userId: req.dbUser!.id,
        category: parsed.data.category,
        promptTa: parsed.data.promptTa,
        promptEn: parsed.data.promptEn,
        caption: parsed.data.caption.trim(),
        imageUrl: parsed.data.imageUrl || null,
      })
      .returning();
    res.status(201).json({ moment: inserted[0] });
  } catch (error) {
    res.status(500).json({ error: 'Could not publish moment.' });
  }
});

apiRouter.post('/moments/:id/like', requireAuth, requireAdultConfirmed, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid moment ID.' });
  try {
    const updated = await db
      .update(moments)
      .set({ likesCount: sql`${moments.likesCount} + 1` })
      .where(eq(moments.id, id))
      .returning();
    res.json({ moment: updated[0] });
  } catch (error) {
    res.status(500).json({ error: 'Could not appreciate moment.' });
  }
});

// ============================================================================
// SERVER-SIDE GEMINI AI ENDPOINTS (CONSENT-GATED)
// ============================================================================
async function requireAiConsent(userId: number): Promise<boolean> {
  const rows = await db
    .select()
    .from(userConsents)
    .where(and(eq(userConsents.userId, userId), eq(userConsents.consentType, 'ai_processing')));
  return rows[0]?.granted !== false;
}

apiRouter.post('/ai/icebreakers', requireAuth, requireAdultConfirmed, async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    matchName: z.string().min(1).max(80),
    matchCity: z.string().max(60),
    sharedInterests: z.array(z.string().max(50)).max(8),
    relationshipIntention: z.string().max(60),
    voiceTranscript: z.string().max(400).nullable().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid icebreaker request.' });

  try {
    const userId = req.dbUser!.id;
    if (!(await requireAiConsent(userId))) {
      return res.status(403).json({ error: 'AI processing consent is currently turned off in Privacy & Safety.' });
    }
    const myProf = await db.select().from(profiles).where(eq(profiles.userId, userId));
    const starters = await generateTamilIcebreakers({
      myName: myProf[0]?.displayName || 'Friend',
      ...parsed.data,
    });
    res.json({ icebreakers: starters });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'AI icebreaker generation failed.';
    res.status(502).json({ error: msg });
  }
});

apiRouter.post('/ai/compatibility', requireAuth, requireAdultConfirmed, async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    targetUserId: z.number().int().positive(),
    score: z.number().int().min(1).max(100),
    sharedInterests: z.array(z.string()).max(10),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid compatibility AI request.' });

  try {
    const userId = req.dbUser!.id;
    if (!(await requireAiConsent(userId))) {
      return res.status(403).json({ error: 'Enable AI Processing Consent in Privacy settings to generate AI insights.' });
    }

    const [myProf, targetProf, myInts, targetInts] = await Promise.all([
      db.select().from(profiles).where(eq(profiles.userId, userId)),
      db.select().from(profiles).where(eq(profiles.userId, parsed.data.targetUserId)),
      db
        .select({ labelEn: interests.labelEn })
        .from(profileInterests)
        .innerJoin(interests, eq(profileInterests.interestId, interests.id))
        .where(eq(profileInterests.userId, userId)),
      db
        .select({ labelEn: interests.labelEn })
        .from(profileInterests)
        .innerJoin(interests, eq(profileInterests.interestId, interests.id))
        .where(eq(profileInterests.userId, parsed.data.targetUserId)),
    ]);

    if (!targetProf[0]) return res.status(404).json({ error: 'Profile not found.' });

    const insight = await generateCompatibilityNarrative({
      myProfile: {
        city: myProf[0]?.city || 'Chennai',
        intention: myProf[0]?.relationshipIntention || 'Meaningful Relationship',
        communication: myProf[0]?.communicationStyle || 'Thoughtful & Warm',
        interests: myInts.map((i) => i.labelEn),
      },
      targetProfile: {
        name: targetProf[0].displayName,
        city: targetProf[0].city,
        intention: targetProf[0].relationshipIntention,
        communication: targetProf[0].communicationStyle,
        interests: targetInts.map((i) => i.labelEn),
      },
      score: parsed.data.score,
      sharedInterests: parsed.data.sharedInterests,
    });

    res.json({ insight });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unable to generate compatibility insight.';
    res.status(502).json({ error: msg });
  }
});

apiRouter.post('/ai/bio-assist', requireAuth, requireAdultConfirmed, async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    tone: z.enum(['warm', 'witty', 'poetic_tamil']).default('warm'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid tone.' });

  try {
    const userId = req.dbUser!.id;
    if (!(await requireAiConsent(userId))) {
      return res.status(403).json({ error: 'AI processing consent is turned off in Privacy settings.' });
    }
    const [prof, ints] = await Promise.all([
      db.select().from(profiles).where(eq(profiles.userId, userId)),
      db
        .select({ labelEn: interests.labelEn })
        .from(profileInterests)
        .innerJoin(interests, eq(profileInterests.interestId, interests.id))
        .where(eq(profileInterests.userId, userId)),
    ]);
    const suggestions = await generateProfileBioAssist({
      displayName: prof[0]?.displayName || 'Member',
      city: prof[0]?.city || 'Chennai',
      profession: prof[0]?.profession || '',
      interests: ints.map((i) => i.labelEn),
      intention: prof[0]?.relationshipIntention || 'Meaningful Relationship',
      tone: parsed.data.tone,
    });
    res.json({ suggestions });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unable to generate bio suggestions.';
    res.status(502).json({ error: msg });
  }
});

apiRouter.post('/ai/voice-topics', requireAuth, requireAdultConfirmed, async (req: AuthRequest, res: Response) => {
  const schema = z.object({ transcript: z.string().min(10).max(500) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Transcript must be between 10 and 500 characters.' });

  try {
    if (!(await requireAiConsent(req.dbUser!.id))) {
      return res.status(403).json({ error: 'AI processing consent is disabled.' });
    }
    const topics = await generateVoiceTopicsFromTranscript(parsed.data.transcript);
    res.json({ topics });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Could not extract voice topics.';
    res.status(502).json({ error: msg });
  }
});

// Multilingual Open Q&A Companion (ANBU AI Dost — English + all 22 scheduled Indian languages + Voice Messages)
apiRouter.post('/ai/chat', requireAuth, async (req: AuthRequest, res: Response) => {
  const userId = req.dbUser!.id;
  if (!checkRateLimit(`ai_chat:${userId}`, 30, 60_000)) {
    return res.status(429).json({ error: 'Too many chat messages right now. Please wait a moment.' });
  }

  const schema = z
    .object({
      message: z.string().trim().max(4000).optional(),
      audioBase64: z.string().max(3_500_000).optional(),
      audioMimeType: z.string().trim().max(80).optional(),
      language: z.string().trim().min(1).max(60).default('English'),
      history: z
        .array(
          z.object({
            role: z.enum(['user', 'model']),
            text: z.string().min(1).max(8000),
          })
        )
        .max(16)
        .optional(),
    })
    .refine(
      (data) => Boolean((data.message && data.message.length > 0) || (data.audioBase64 && data.audioBase64.length > 20)),
      { message: 'Please type a question or record a voice message.' }
    );

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please write a question or record a short voice message.' });
  }

  try {
    const profRows = await db.select().from(profiles).where(eq(profiles.userId, userId));
    const prof = profRows[0];
    const resolvedLang = resolveAiCompanionLanguage(parsed.data.language);
    const languageName = resolvedLang.englishName;
    const languageNativeName = resolvedLang.nativeName;

    const result = await chatWithAnbuCompanion({
      message: parsed.data.message,
      audioBase64: parsed.data.audioBase64,
      audioMimeType: parsed.data.audioMimeType,
      history: parsed.data.history || [],
      languageName,
      languageNativeName,
      userName: prof?.displayName || undefined,
      userCity: prof?.city || undefined,
    });

    res.json({
      reply: result.reply,
      transcript: result.transcript,
      language: languageName,
      languageCode: resolvedLang.code,
      languageNativeName,
      supportedLanguages: AI_COMPANION_MAJOR_LANGUAGES.map((l) => l.englishName),
      modelUsed: result.modelUsed,
    });
  } catch (error: unknown) {
    console.error('ANBU AI Chat error:', error);
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({
      error: formatted.message,
      code: formatted.code,
      retryable: formatted.retryable,
    });
  }
});

// Multilingual Relationship & Life Blog Native Translation (Server-cached, All 22 Indian Languages + English)
const blogTranslationCache = new Map<string, TranslatedBlogPayload>();

apiRouter.post('/blog/translate', async (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const clientIp = req.ip || 'unknown';
  if (!checkRateLimit(`blog_tr:${clientIp}`, 40, 60_000)) {
    return res.status(429).json({
      error: 'Too many translation requests. Please wait a moment and retry.',
      code: 'RATE_LIMITED',
      retryable: true,
    });
  }

  const schema = z.object({
    articleId: z.string().trim().min(2).max(80),
    language: z.string().trim().min(1).max(60),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'Invalid article ID or target language.',
      code: 'INVALID_REQUEST',
      retryable: false,
    });
  }

  const article = ANBU_BLOG_ARTICLES.find((a) => a.id === parsed.data.articleId);
  if (!article) {
    return res.status(404).json({
      error: 'Blog article not found.',
      code: 'ARTICLE_NOT_FOUND',
      retryable: false,
    });
  }

  // Resolve target language through verified 22-language ISO mapping + catalog
  const requestedRaw = parsed.data.language.trim();
  const requestedLower = requestedRaw.toLowerCase();
  const verifiedByCode = VERIFIED_TRANSLATION_LANGUAGES[requestedLower];
  const catalogMeta = getLanguageMeta(requestedRaw);
  const verifiedMeta = verifiedByCode || (catalogMeta ? VERIFIED_TRANSLATION_LANGUAGES[catalogMeta.code.toLowerCase()] : undefined);

  const targetCode = (verifiedMeta?.code || catalogMeta?.code || requestedLower).toLowerCase();
  const targetEnglish = verifiedMeta?.englishName || catalogMeta?.englishName || requestedRaw;
  const targetNative = verifiedMeta?.nativeName || catalogMeta?.nativeName || targetEnglish;
  const targetScript = verifiedMeta?.script || catalogMeta?.script;

  if (targetCode === 'en' || targetEnglish.toLowerCase() === 'english') {
    return res.json({
      articleId: article.id,
      languageCode: 'en',
      language: 'English',
      nativeName: 'English',
      translated: true,
      cached: true,
      content: article.en,
    });
  }

  if ((targetCode === 'ta' || targetEnglish.toLowerCase() === 'tamil') && article.ta) {
    return res.json({
      articleId: article.id,
      languageCode: 'ta',
      language: 'Tamil',
      nativeName: 'தமிழ்',
      translated: true,
      cached: true,
      content: article.ta,
    });
  }

  const cacheKey = `${article.id}:${targetCode}`;
  const cached = blogTranslationCache.get(cacheKey);
  if (cached) {
    return res.json({
      articleId: article.id,
      languageCode: targetCode,
      language: targetEnglish,
      nativeName: targetNative,
      translated: true,
      cached: true,
      content: cached,
    });
  }

  try {
    const { translated, modelUsed } = await translateBlogArticle({
      targetLanguageCode: targetCode,
      targetLanguageName: targetEnglish,
      targetLanguageNativeName: targetNative,
      targetScript,
      article: article.en,
    });

    if (blogTranslationCache.size > 300) {
      const oldestKey = blogTranslationCache.keys().next().value;
      if (oldestKey) blogTranslationCache.delete(oldestKey);
    }
    blogTranslationCache.set(cacheKey, translated);

    return res.json({
      articleId: article.id,
      languageCode: targetCode,
      language: targetEnglish,
      nativeName: targetNative,
      translated: true,
      cached: false,
      modelUsed,
      content: translated,
    });
  } catch (error: unknown) {
    console.error(`Blog translation error (${article.id} -> ${targetCode}/${targetEnglish}):`, error);
    const formatted = formatGeminiError(error);
    return res.status(formatted.status).json({
      error: formatted.message,
      code: formatted.code,
      retryable: formatted.retryable,
      translated: false,
    });
  }
});

// ============================================================================
// TRUST, SAFETY, VERIFICATION & SUPPORT (FREE FOR ALL USERS)
// ============================================================================
apiRouter.get('/safety/blocks', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const rows = await db
      .select({
        blockId: blocks.id,
        blockedId: blocks.blockedId,
        reason: blocks.reason,
        createdAt: blocks.createdAt,
        displayName: profiles.displayName,
        city: profiles.city,
      })
      .from(blocks)
      .innerJoin(profiles, eq(blocks.blockedId, profiles.userId))
      .where(eq(blocks.blockerId, req.dbUser!.id));
    res.json({ blocks: rows });
  } catch (error) {
    res.status(500).json({ error: 'Could not fetch blocked users.' });
  }
});

apiRouter.post('/safety/block', requireAuth, async (req: AuthRequest, res: Response) => {
  const schema = z.object({ targetUserId: z.number().int().positive(), reason: z.string().max(200).optional() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid block request.' });

  try {
    const userId = req.dbUser!.id;
    await db
      .insert(blocks)
      .values({ blockerId: userId, blockedId: parsed.data.targetUserId, reason: parsed.data.reason || null })
      .onConflictDoNothing();

    // Automatically unmatch any active match
    await db
      .update(matches)
      .set({ status: 'unmatched' })
      .where(
        or(
          and(eq(matches.userAId, userId), eq(matches.userBId, parsed.data.targetUserId)),
          and(eq(matches.userAId, parsed.data.targetUserId), eq(matches.userBId, userId))
        )
      );

    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: 'Could not block user.' });
  }
});

apiRouter.delete('/safety/block/:targetId', requireAuth, async (req: AuthRequest, res: Response) => {
  const targetId = Number(req.params.targetId);
  if (!Number.isInteger(targetId)) return res.status(400).json({ error: 'Invalid user ID.' });
  try {
    await db.delete(blocks).where(and(eq(blocks.blockerId, req.dbUser!.id), eq(blocks.blockedId, targetId)));
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: 'Could not unblock user.' });
  }
});

apiRouter.post('/safety/report', requireAuth, async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    reportedUserId: z.number().int().positive(),
    category: z.enum(['harassment', 'scam', 'impersonation', 'underage', 'inappropriate']),
    details: z.string().min(5).max(800),
    alsoBlock: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Please select a category and describe the concern.' });

  try {
    const userId = req.dbUser!.id;
    if (parsed.data.reportedUserId === userId) {
      return res.status(400).json({ error: 'Cannot report your own account.' });
    }
    const inserted = await db
      .insert(reports)
      .values({
        reporterId: userId,
        reportedUserId: parsed.data.reportedUserId,
        category: parsed.data.category,
        details: parsed.data.details.trim(),
        status: 'open',
      })
      .returning();

    // Increment automated suspicious score on reported user for moderation triage
    await db
      .update(users)
      .set({ suspiciousScore: sql`${users.suspiciousScore} + 25` })
      .where(eq(users.id, parsed.data.reportedUserId));

    if (parsed.data.alsoBlock) {
      await db
        .insert(blocks)
        .values({ blockerId: userId, blockedId: parsed.data.reportedUserId, reason: parsed.data.category })
        .onConflictDoNothing();

      await db
        .update(matches)
        .set({ status: 'unmatched' })
        .where(
          or(
            and(eq(matches.userAId, userId), eq(matches.userBId, parsed.data.reportedUserId)),
            and(eq(matches.userAId, parsed.data.reportedUserId), eq(matches.userBId, userId))
          )
        );
    }

    res.status(201).json({ report: inserted[0] });
  } catch (error) {
    res.status(500).json({ error: 'Could not submit safety report.' });
  }
});

apiRouter.post('/verification/submit', requireAuth, async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    method: z.enum(['selfie_liveness', 'age_id_check']),
    notes: z.string().max(240).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid verification method.' });

  try {
    const inserted = await db
      .insert(verifications)
      .values({
        userId: req.dbUser!.id,
        method: parsed.data.method,
        status: 'pending',
        notes: parsed.data.notes || 'Submitted for moderation review',
      })
      .returning();
    res.status(201).json({ verification: inserted[0] });
  } catch (error) {
    res.status(500).json({ error: 'Unable to submit verification request.' });
  }
});

apiRouter.get('/support/tickets', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const rows = await db
      .select()
      .from(supportTickets)
      .where(eq(supportTickets.userId, req.dbUser!.id))
      .orderBy(desc(supportTickets.createdAt));
    res.json({ tickets: rows });
  } catch (error) {
    res.status(500).json({ error: 'Unable to fetch support tickets.' });
  }
});

apiRouter.post('/support/tickets', requireAuth, async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    category: z
      .enum(['general', 'feedback', 'query', 'bug', 'billing', 'safety', 'privacy_dpdp', 'appeal'])
      .default('general'),
    subject: z.string().trim().min(2).max(120),
    message: z.string().trim().min(5).max(2000),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please fill in both subject (min 2 chars) and your message (min 5 chars).' });
  }

  try {
    const inserted = await db
      .insert(supportTickets)
      .values({
        userId: req.dbUser!.id,
        category: parsed.data.category,
        subject: parsed.data.subject,
        message: parsed.data.message,
      })
      .returning();
    res.status(201).json({ ticket: inserted[0] });
  } catch (error) {
    console.error('Support ticket creation error:', error);
    res.status(500).json({ error: 'Could not submit your message right now. Please try again.' });
  }
});

// ============================================================================
// SUBSCRIPTIONS & RAZORPAY SERVER-VERIFIED PAYMENTS
// ============================================================================
apiRouter.get('/payments/history', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.dbUser!.id;
    const [subRows, payRows, pricing] = await Promise.all([
      db.select().from(subscriptions).where(eq(subscriptions.userId, userId)),
      db.select().from(payments).where(eq(payments.userId, userId)).orderBy(desc(payments.createdAt)),
      getPricingConfig(),
    ]);

    res.json({
      subscription: subRows[0] || { tier: 'free', status: 'active' },
      payments: payRows,
      pricing,
      razorpayConfigured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
    });
  } catch (error) {
    res.status(500).json({ error: 'Unable to load billing history.' });
  }
});

apiRouter.post('/payments/create-order', requireAuth, async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    tier: z.enum(['plus', 'gold']),
    billingCycle: z.enum(['monthly', 'annual']),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid subscription tier or cycle.' });

  try {
    const userId = req.dbUser!.id;
    const pricing = await getPricingConfig();
    const tierCfg = parsed.data.tier === 'gold' ? pricing.gold : pricing.plus;
    const amountInr = parsed.data.billingCycle === 'annual' ? tierCfg.annualInr : tierCfg.monthlyInr;
    const invoiceNumber = `ANBU-${Date.now().toString().slice(-6)}-${userId}`;

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    const merchantId = process.env.RAZORPAY_MERCHANT_ID || 'Pu2rNM7kc0BnQP';
    const accountId = process.env.RAZORPAY_ACCOUNT_ID || 'acc_Pu2rNM7kc0BnQP';

    if (!keyId || !keySecret) {
      return res.status(200).json({
        configured: false,
        tier: parsed.data.tier,
        billingCycle: parsed.data.billingCycle,
        amountInr,
        invoiceNumber,
        setupMessage:
          'Razorpay live credentials (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) are not configured on the server yet. Configure them in Settings -> Secrets for live INR billing, or use the clearly labeled Sandbox Preview test below.',
      });
    }

    // Create genuine Razorpay Order via Razorpay REST API
    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const rzpResp = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountInr * 100, // paise
        currency: 'INR',
        receipt: invoiceNumber,
        notes: {
          userId: String(userId),
          tier: parsed.data.tier,
          billingCycle: parsed.data.billingCycle,
          merchantId,
          accountId,
        },
      }),
    });

    if (!rzpResp.ok) {
      return res.status(502).json({ error: 'Razorpay order creation failed. Check server credentials.' });
    }

    const rzpOrder = (await rzpResp.json()) as { id: string; amount: number; currency: string };

    const paymentRow = await db
      .insert(payments)
      .values({
        userId,
        tier: parsed.data.tier,
        billingCycle: parsed.data.billingCycle,
        amountInr,
        currency: 'INR',
        razorpayOrderId: rzpOrder.id,
        status: 'created',
        invoiceNumber,
      })
      .returning();

    res.json({
      configured: true,
      keyId,
      orderId: rzpOrder.id,
      amountPaise: rzpOrder.amount,
      amountInr,
      currency: rzpOrder.currency,
      paymentId: paymentRow[0].id,
      invoiceNumber,
    });
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({ error: 'Could not initialize payment order.' });
  }
});

async function activateVerifiedSubscription(
  payRow: typeof payments.$inferSelect,
  razorpayPaymentId: string | null,
  autoRenew: boolean
) {
  const periodDays = payRow.billingCycle === 'annual' ? 365 : 30;
  const periodEnd = new Date(Date.now() + periodDays * 24 * 60 * 60 * 1000);

  const subRows = await db
    .insert(subscriptions)
    .values({
      userId: payRow.userId,
      tier: payRow.tier,
      billingCycle: payRow.billingCycle,
      status: 'active',
      autoRenew,
      currentPeriodStart: new Date(),
      currentPeriodEnd: periodEnd,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: subscriptions.userId,
      set: {
        tier: payRow.tier,
        billingCycle: payRow.billingCycle,
        status: 'active',
        autoRenew,
        currentPeriodStart: new Date(),
        currentPeriodEnd: periodEnd,
        updatedAt: new Date(),
      },
    })
    .returning();

  const updatedPay = await db
    .update(payments)
    .set({
      status: 'verified',
      razorpayPaymentId: razorpayPaymentId || payRow.razorpayPaymentId,
      subscriptionId: subRows[0].id,
      failureReason: null,
    })
    .where(eq(payments.id, payRow.id))
    .returning();

  if (payRow.status !== 'verified') {
    await db.insert(notifications).values({
      userId: payRow.userId,
      type: 'system',
      title: `ANBU ${payRow.tier.toUpperCase()} Activated`,
      body: `Payment confirmed for invoice ${payRow.invoiceNumber} (₹${payRow.amountInr}). Your ANBU ${payRow.tier.toUpperCase()} membership is now active!`,
    });
  }

  return { subscription: subRows[0], payment: updatedPay[0] };
}

// Strict server-side Razorpay HMAC-SHA256 verification (NEVER trusts client-reported success)
apiRouter.post('/payments/verify', requireAuth, async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    razorpayOrderId: z.string().min(4),
    razorpayPaymentId: z.string().min(4),
    razorpaySignature: z.string().min(10),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Missing payment verification parameters.' });

  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    return res.status(503).json({ error: 'Razorpay server secret is not configured.' });
  }

  try {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = parsed.data;
    const expected = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    const sigValid =
      expected.length === razorpaySignature.length &&
      crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(razorpaySignature));

    if (!sigValid) {
      await db
        .update(payments)
        .set({ status: 'failed', failureReason: 'Signature mismatch' })
        .where(and(eq(payments.razorpayOrderId, razorpayOrderId), eq(payments.userId, req.dbUser!.id)));
      return res.status(400).json({ error: 'Payment signature verification failed. Premium access was not granted.' });
    }

    const payRows = await db
      .select()
      .from(payments)
      .where(and(eq(payments.razorpayOrderId, razorpayOrderId), eq(payments.userId, req.dbUser!.id)));

    if (!payRows[0]) return res.status(404).json({ error: 'Order record not found.' });

    const { subscription, payment } = await activateVerifiedSubscription(payRows[0], razorpayPaymentId, true);
    res.json({ verified: true, subscription, payment });
  } catch (error) {
    console.error('Payment verify error:', error);
    res.status(500).json({ error: 'Payment verification failed.' });
  }
});

// Live Razorpay order reconciliation (recovers payments stuck in 'created' if mobile UPI redirect dropped JS callback)
apiRouter.post('/payments/reconcile', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.dbUser!.id;
    const userPayments = await db
      .select()
      .from(payments)
      .where(eq(payments.userId, userId))
      .orderBy(desc(payments.createdAt));

    const openRazorpayOrders = userPayments.filter(
      (p) => p.status === 'created' && p.razorpayOrderId && p.razorpayOrderId.startsWith('order_')
    );

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    let reconciledPayment: typeof payments.$inferSelect | null = null;
    let activatedSub: typeof subscriptions.$inferSelect | null = null;

    if (keyId && keySecret && openRazorpayOrders.length > 0) {
      const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      for (const orderRow of openRazorpayOrders.slice(0, 5)) {
        try {
          const resp = await fetch(
            `https://api.razorpay.com/v1/orders/${encodeURIComponent(orderRow.razorpayOrderId!)}/payments`,
            { headers: { Authorization: `Basic ${authHeader}` } }
          );
          if (!resp.ok) continue;
          const body = (await resp.json()) as {
            items?: Array<{ id: string; status: string; amount: number }>;
          };
          const paid = (body.items || []).find(
            (item) =>
              (item.status === 'captured' || item.status === 'authorized') &&
              item.amount >= orderRow.amountInr * 100
          );
          if (paid) {
            const result = await activateVerifiedSubscription(orderRow, paid.id, true);
            reconciledPayment = result.payment;
            activatedSub = result.subscription;
            break;
          }
        } catch (err) {
          console.error('Razorpay order reconcile check failed:', err);
        }
      }
    }

    const [latestSub, latestPayments] = await Promise.all([
      db.select().from(subscriptions).where(eq(subscriptions.userId, userId)),
      db.select().from(payments).where(eq(payments.userId, userId)).orderBy(desc(payments.createdAt)),
    ]);

    const pendingUpiCount = latestPayments.filter((p) => p.status === 'pending_upi_review').length;

    res.json({
      reconciled: Boolean(reconciledPayment),
      reconciledPayment,
      subscription: activatedSub || latestSub[0] || { tier: 'free', status: 'active' },
      payments: latestPayments,
      pendingUpiCount,
      message: reconciledPayment
        ? `Payment confirmed! Your ANBU ${reconciledPayment.tier.toUpperCase()} subscription is now active.`
        : pendingUpiCount > 0
        ? 'Your Direct UPI UTR payment is in the Admin verification queue. Once approved in Admin -> UPI Payment Queue, your plan activates immediately.'
        : 'All Razorpay orders are synchronized with the server.',
    });
  } catch (error) {
    console.error('Payment reconcile error:', error);
    res.status(500).json({ error: 'Unable to reconcile payment status right now.' });
  }
});

// Explicit Sandbox Preview endpoint ONLY when Razorpay keys are not configured (never simulates live billing)
apiRouter.post('/payments/sandbox-preview', requireAuth, async (req: AuthRequest, res: Response) => {
  if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
    return res.status(403).json({ error: 'Sandbox preview is disabled when live Razorpay keys are configured.' });
  }
  const schema = z.object({
    tier: z.enum(['plus', 'gold']),
    billingCycle: z.enum(['monthly', 'annual']),
    outcome: z.enum(['success', 'failure']).default('success'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid sandbox test parameters.' });

  try {
    const userId = req.dbUser!.id;
    const pricing = await getPricingConfig();
    const tierCfg = parsed.data.tier === 'gold' ? pricing.gold : pricing.plus;
    const amountInr = parsed.data.billingCycle === 'annual' ? tierCfg.annualInr : tierCfg.monthlyInr;
    const invoiceNumber = `SANDBOX-${Date.now().toString().slice(-6)}`;

    if (parsed.data.outcome === 'failure') {
      const failedPay = await db
        .insert(payments)
        .values({
          userId,
          tier: parsed.data.tier,
          billingCycle: parsed.data.billingCycle,
          amountInr,
          status: 'failed',
          invoiceNumber,
          failureReason: 'Sandbox test: UPI mandate declined by issuing bank',
        })
        .returning();
      return res.json({ status: 'failed', payment: failedPay[0] });
    }

    const periodDays = parsed.data.billingCycle === 'annual' ? 365 : 30;
    const periodEnd = new Date(Date.now() + periodDays * 24 * 60 * 60 * 1000);
    const subRows = await db
      .insert(subscriptions)
      .values({
        userId,
        tier: parsed.data.tier,
        billingCycle: parsed.data.billingCycle,
        status: 'active',
        autoRenew: false,
        currentPeriodStart: new Date(),
        currentPeriodEnd: periodEnd,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: subscriptions.userId,
        set: {
          tier: parsed.data.tier,
          billingCycle: parsed.data.billingCycle,
          status: 'active',
          autoRenew: false,
          currentPeriodStart: new Date(),
          currentPeriodEnd: periodEnd,
          updatedAt: new Date(),
        },
      })
      .returning();

    const payRows = await db
      .insert(payments)
      .values({
        userId,
        subscriptionId: subRows[0].id,
        tier: parsed.data.tier,
        billingCycle: parsed.data.billingCycle,
        amountInr,
        status: 'sandbox_preview',
        invoiceNumber,
      })
      .returning();

    res.json({ status: 'sandbox_preview', subscription: subRows[0], payment: payRows[0] });
  } catch (error) {
    res.status(500).json({ error: 'Sandbox preview request failed.' });
  }
});

// Direct UPI QR submission (queued for admin verification — never auto-grants paid access without verification)
apiRouter.post('/payments/upi-manual-submit', requireAuth, async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    tier: z.enum(['plus', 'gold']),
    billingCycle: z.enum(['monthly', 'annual']),
    utr: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9\-]{8,36}$/, 'Enter a valid 8–36 character UPI Reference / UTR ID.'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid UPI submission.' });
  }

  try {
    const userId = req.dbUser!.id;
    const normalizedUtr = parsed.data.utr.toUpperCase();
    const existingUtr = await db
      .select()
      .from(payments)
      .where(eq(payments.razorpayPaymentId, `UTR:${normalizedUtr}`));
    if (existingUtr[0]) {
      return res.status(409).json({ error: 'This UPI Reference / UTR ID has already been submitted.' });
    }

    const pricing = await getPricingConfig();
    const tierCfg = parsed.data.tier === 'gold' ? pricing.gold : pricing.plus;
    const amountInr = parsed.data.billingCycle === 'annual' ? tierCfg.annualInr : tierCfg.monthlyInr;
    const invoiceNumber = `UPI-${Date.now().toString().slice(-6)}-${userId}`;

    const inserted = await db
      .insert(payments)
      .values({
        userId,
        tier: parsed.data.tier,
        billingCycle: parsed.data.billingCycle,
        amountInr,
        currency: 'INR',
        razorpayOrderId: 'UPI-QR:sridharvalla037-6@okicici',
        razorpayPaymentId: `UTR:${normalizedUtr}`,
        status: 'pending_upi_review',
        invoiceNumber,
      })
      .returning();

    await db.insert(notifications).values({
      userId,
      type: 'system',
      title: 'UPI Payment Reference Received',
      body: `We received UTR ${normalizedUtr} for ANBU ${parsed.data.tier.toUpperCase()} (${amountInr} INR). Admin verification unlocks your plan shortly.`,
    });

    res.status(201).json({
      status: 'pending_upi',
      payment: inserted[0],
    });
  } catch (error) {
    console.error('UPI manual submit error:', error);
    res.status(500).json({ error: 'Could not submit UPI payment reference.' });
  }
});

apiRouter.post('/payments/cancel', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const rows = await db
      .update(subscriptions)
      .set({ status: 'cancelled', autoRenew: false, tier: 'free', updatedAt: new Date() })
      .where(eq(subscriptions.userId, req.dbUser!.id))
      .returning();
    res.json({ subscription: rows[0] });
  } catch (error) {
    res.status(500).json({ error: 'Unable to cancel subscription.' });
  }
});

// Signed Razorpay Webhook Validation (verifies raw HTTP body HMAC & atomically activates subscription)
apiRouter.post('/webhooks/razorpay', async (req: Request, res: Response) => {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return res.status(503).json({ error: 'RAZORPAY_WEBHOOK_SECRET not configured.' });
  }

  const signature = req.headers['x-razorpay-signature'];
  if (typeof signature !== 'string') {
    return res.status(400).json({ error: 'Missing x-razorpay-signature header.' });
  }

  const rawBuffer =
    (req as Request & { rawBody?: Buffer }).rawBody || Buffer.from(JSON.stringify(req.body), 'utf8');
  const expected = crypto.createHmac('sha256', webhookSecret).update(rawBuffer).digest('hex');
  const valid =
    expected.length === signature.length &&
    crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));

  if (!valid) {
    return res.status(401).json({ error: 'Invalid webhook signature.' });
  }

  const event = req.body?.event as string | undefined;
  const paymentEntity = req.body?.payload?.payment?.entity as
    | { order_id?: string; id?: string; error_description?: string }
    | undefined;
  const orderEntity = req.body?.payload?.order?.entity as { id?: string } | undefined;
  const targetOrderId = paymentEntity?.order_id || orderEntity?.id;

  try {
    if ((event === 'payment.captured' || event === 'order.paid') && targetOrderId) {
      const matchedPayments = await db
        .select()
        .from(payments)
        .where(eq(payments.razorpayOrderId, targetOrderId));
      if (matchedPayments[0]) {
        await activateVerifiedSubscription(matchedPayments[0], paymentEntity?.id || null, true);
      }
    } else if (event === 'payment.failed' && targetOrderId) {
      await db
        .update(payments)
        .set({
          status: 'failed',
          failureReason: paymentEntity?.error_description || 'Payment failed at gateway',
        })
        .where(and(eq(payments.razorpayOrderId, targetOrderId), ne(payments.status, 'verified')));
    } else if (event === 'refund.processed' && targetOrderId) {
      const matchedPayments = await db
        .select()
        .from(payments)
        .where(eq(payments.razorpayOrderId, targetOrderId));
      await db
        .update(payments)
        .set({ status: 'refunded' })
        .where(eq(payments.razorpayOrderId, targetOrderId));
      if (matchedPayments[0]) {
        await db
          .update(subscriptions)
          .set({ status: 'cancelled', tier: 'free', autoRenew: false, updatedAt: new Date() })
          .where(eq(subscriptions.userId, matchedPayments[0].userId));
      }
    }

    res.json({ received: true, event: event || 'unknown' });
  } catch (error) {
    console.error('Razorpay webhook processing error:', error);
    res.status(500).json({ error: 'Webhook processing failed.' });
  }
});

// ============================================================================
// PROTECTED ADMIN DASHBOARD (RBAC + AUDIT LOGGING — NO PRIVATE CHATS EXPOSED)
// ============================================================================
apiRouter.get('/admin/overview', requireAuth, requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const [
      allUsers,
      allMatches,
      allSubs,
      allPayments,
      openReports,
      pendingVerifs,
      openTickets,
      weights,
      pricing,
      auditLogs,
    ] = await Promise.all([
      db.select().from(users),
      db.select().from(matches),
      db.select().from(subscriptions),
      db.select().from(payments),
      db
        .select({
          id: reports.id,
          category: reports.category,
          details: reports.details,
          status: reports.status,
          createdAt: reports.createdAt,
          reportedUserId: reports.reportedUserId,
          reportedName: profiles.displayName,
        })
        .from(reports)
        .innerJoin(profiles, eq(reports.reportedUserId, profiles.userId))
        .orderBy(desc(reports.createdAt))
        .limit(25),
      db
        .select({
          id: verifications.id,
          userId: verifications.userId,
          method: verifications.method,
          status: verifications.status,
          submittedAt: verifications.submittedAt,
          displayName: profiles.displayName,
        })
        .from(verifications)
        .innerJoin(profiles, eq(verifications.userId, profiles.userId))
        .where(eq(verifications.status, 'pending')),
      db.select().from(supportTickets).orderBy(desc(supportTickets.createdAt)).limit(25),
      getAppWeights(),
      getPricingConfig(),
      db.select().from(adminAuditLogs).orderBy(desc(adminAuditLogs.createdAt)).limit(30),
    ]);

    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const dayAgo = now - dayMs;
    const totalUsers = allUsers.length;
    const dau = allUsers.filter((u) => u.lastActiveAt && u.lastActiveAt.getTime() >= dayAgo).length;
    const newRegs = allUsers.filter((u) => u.createdAt.getTime() >= dayAgo).length;
    const verifiedProfiles = allUsers.filter((u) => u.isVerified).length;
    const paidSubs = allSubs.filter((s) => s.tier !== 'free' && s.status === 'active').length;
    const cancelledSubs = allSubs.filter((s) => s.status === 'cancelled').length;
    const validPayments = allPayments.filter((p) => p.status === 'verified' || p.status === 'sandbox_preview');
    const revenueInr = validPayments.reduce((acc, p) => acc + p.amountInr, 0);

    // Build 14-day UTC daily time series for Admin Recharts analytics
    const dayFormatter = new Intl.DateTimeFormat('en-IN', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    });
    const toUtcDayKey = (d: Date) => d.toISOString().slice(0, 10);

    const seriesBuckets = new Map<
      string,
      { date: string; label: string; dauUsers: Set<number>; newUsers: number; matches: number; revenueInr: number }
    >();
    const orderedKeys: string[] = [];
    for (let offset = 13; offset >= 0; offset -= 1) {
      const dt = new Date(now - offset * dayMs);
      const key = toUtcDayKey(dt);
      orderedKeys.push(key);
      seriesBuckets.set(key, {
        date: key,
        label: dayFormatter.format(dt),
        dauUsers: new Set<number>(),
        newUsers: 0,
        matches: 0,
        revenueInr: 0,
      });
    }

    for (const u of allUsers) {
      const createdKey = toUtcDayKey(u.createdAt);
      const createdBucket = seriesBuckets.get(createdKey);
      if (createdBucket) {
        createdBucket.newUsers += 1;
        createdBucket.dauUsers.add(u.id);
      }
      if (u.lastActiveAt) {
        const activeBucket = seriesBuckets.get(toUtcDayKey(u.lastActiveAt));
        if (activeBucket) activeBucket.dauUsers.add(u.id);
      }
    }

    for (const m of allMatches) {
      const matchBucket = seriesBuckets.get(toUtcDayKey(m.createdAt));
      if (matchBucket) matchBucket.matches += 1;
    }

    for (const p of validPayments) {
      const payBucket = seriesBuckets.get(toUtcDayKey(p.createdAt));
      if (payBucket) payBucket.revenueInr += p.amountInr;
    }

    const series = orderedKeys.map((key) => {
      const b = seriesBuckets.get(key)!;
      return {
        date: b.date,
        label: b.label,
        dau: b.dauUsers.size,
        newUsers: b.newUsers,
        matches: b.matches,
        revenueInr: b.revenueInr,
      };
    });

    const activePlusCount = allSubs.filter((s) => s.tier === 'plus' && s.status === 'active').length;
    const activeGoldCount = allSubs.filter((s) => s.tier === 'gold' && s.status === 'active').length;
    const freeUsersCount = Math.max(0, totalUsers - activePlusCount - activeGoldCount);
    const plusRevenueInr = validPayments
      .filter((p) => p.tier === 'plus')
      .reduce((acc, p) => acc + p.amountInr, 0);
    const goldRevenueInr = validPayments
      .filter((p) => p.tier === 'gold')
      .reduce((acc, p) => acc + p.amountInr, 0);

    const tierDistribution = [
      { tier: 'Free', count: freeUsersCount, revenueInr: 0 },
      { tier: 'ANBU Plus', count: activePlusCount, revenueInr: plusRevenueInr },
      { tier: 'ANBU Gold', count: activeGoldCount, revenueInr: goldRevenueInr },
    ];

    const suspiciousAccounts = allUsers
      .filter((u) => u.suspiciousScore >= 25 || u.isSuspended)
      .map((u) => ({
        userId: u.id,
        suspiciousScore: u.suspiciousScore,
        isSuspended: u.isSuspended,
        isVerified: u.isVerified,
        isDemo: u.isDemo,
      }));

    const userEmailMap = new Map(allUsers.map((u) => [u.id, u.email]));
    const allProfilesForPay = await db.select({ userId: profiles.userId, displayName: profiles.displayName }).from(profiles);
    const payNameMap = new Map(allProfilesForPay.map((p) => [p.userId, p.displayName]));

    const pendingUpiPayments = allPayments
      .filter((p) => p.status === 'pending_upi_review')
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .map((p) => ({
        id: p.id,
        userId: p.userId,
        displayName: payNameMap.get(p.userId) || 'Member',
        email: userEmailMap.get(p.userId) || '',
        tier: p.tier,
        billingCycle: p.billingCycle,
        amountInr: p.amountInr,
        utrRef: (p.razorpayPaymentId || '').replace(/^UTR:/, ''),
        invoiceNumber: p.invoiceNumber,
        createdAt: p.createdAt,
      }));

    res.json({
      metrics: {
        totalUsers,
        dailyActiveUsers: dau,
        newRegistrations24h: newRegs,
        verifiedProfiles,
        matchesCreated: allMatches.length,
        subscriptionRevenueInr: revenueInr,
        freeToPaidConversionPct: totalUsers > 0 ? Math.round((paidSubs / totalUsers) * 1000) / 10 : 0,
        activePaidSubscriptions: paidSubs,
        churnedSubscriptions: cancelledSubs,
      },
      series,
      tierDistribution,
      reports: openReports,
      pendingVerifications: pendingVerifs,
      pendingUpiPayments,
      suspiciousAccounts,
      supportTickets: openTickets,
      weights,
      pricing,
      auditLogs,
    });
  } catch (error) {
    console.error('Admin overview failed:', error);
    res.status(500).json({ error: 'Unable to load admin analytics.' });
  }
});

apiRouter.post('/admin/payments/:id/review', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const paymentId = Number(req.params.id);
  const schema = z.object({
    action: z.enum(['approve', 'reject']),
    reason: z.string().max(200).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!Number.isInteger(paymentId) || !parsed.success) {
    return res.status(400).json({ error: 'Invalid payment review request.' });
  }

  try {
    const payRows = await db.select().from(payments).where(eq(payments.id, paymentId));
    const payRow = payRows[0];
    if (!payRow || payRow.status !== 'pending_upi_review') {
      return res.status(404).json({ error: 'Pending UPI payment not found.' });
    }

    if (parsed.data.action === 'approve') {
      const periodDays = payRow.billingCycle === 'annual' ? 365 : 30;
      const periodEnd = new Date(Date.now() + periodDays * 24 * 60 * 60 * 1000);

      const subRows = await db
        .insert(subscriptions)
        .values({
          userId: payRow.userId,
          tier: payRow.tier,
          billingCycle: payRow.billingCycle,
          status: 'active',
          autoRenew: false,
          currentPeriodStart: new Date(),
          currentPeriodEnd: periodEnd,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: subscriptions.userId,
          set: {
            tier: payRow.tier,
            billingCycle: payRow.billingCycle,
            status: 'active',
            autoRenew: false,
            currentPeriodStart: new Date(),
            currentPeriodEnd: periodEnd,
            updatedAt: new Date(),
          },
        })
        .returning();

      await db
        .update(payments)
        .set({ status: 'verified', subscriptionId: subRows[0].id })
        .where(eq(payments.id, payRow.id));

      await db.insert(notifications).values({
        userId: payRow.userId,
        type: 'system',
        title: `ANBU ${payRow.tier.toUpperCase()} Activated`,
        body: `Your UPI payment (${payRow.invoiceNumber}) has been verified. Enjoy ANBU ${payRow.tier.toUpperCase()}!`,
      });
    } else {
      await db
        .update(payments)
        .set({
          status: 'failed',
          failureReason: parsed.data.reason || 'UPI reference could not be verified by admin',
        })
        .where(eq(payments.id, payRow.id));

      await db.insert(notifications).values({
        userId: payRow.userId,
        type: 'system',
        title: 'UPI Payment Verification Declined',
        body: `Your UPI reference for ${payRow.invoiceNumber} could not be matched. Please retry or contact support.`,
      });
    }

    await db.insert(adminAuditLogs).values({
      adminUserId: req.dbUser!.id,
      action: parsed.data.action === 'approve' ? 'payment:approve_upi' : 'payment:reject_upi',
      entityType: 'payment',
      entityId: String(payRow.id),
      details: {
        invoiceNumber: payRow.invoiceNumber,
        utr: payRow.razorpayPaymentId,
        amountInr: payRow.amountInr,
        reason: parsed.data.reason,
      },
    });

    res.json({ ok: true });
  } catch (error) {
    console.error('Admin UPI review error:', error);
    res.status(500).json({ error: 'Could not review UPI payment.' });
  }
});

apiRouter.get('/admin/firebase-health', requireAuth, requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const health = await verifyFirebaseAdminHealth();
    res.json(health);
  } catch {
    res.status(500).json({ error: 'Could not verify Firebase Admin SDK health.' });
  }
});

apiRouter.get('/admin/razorpay-status', requireAuth, requireAdmin, async (_req: AuthRequest, res: Response) => {
  const keyId = process.env.RAZORPAY_KEY_ID || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
  const webhookSecretConfigured = Boolean(process.env.RAZORPAY_WEBHOOK_SECRET);
  const merchantId = process.env.RAZORPAY_MERCHANT_ID || 'Pu2rNM7kc0BnQP';
  const accountId = process.env.RAZORPAY_ACCOUNT_ID || 'acc_Pu2rNM7kc0BnQP';
  const upiVpa = 'sridharvalla037-6@okicici';

  const keyMode = keyId.startsWith('rzp_live_')
    ? 'live'
    : keyId.startsWith('rzp_test_')
    ? 'test'
    : keyId
    ? 'custom'
    : 'not_set';

  if (!keyId || !keySecret) {
    return res.json({
      merchantId,
      accountId,
      upiVpa,
      keyIdConfigured: Boolean(keyId),
      keySecretConfigured: Boolean(keySecret),
      webhookSecretConfigured,
      keyMode,
      apiAuthOk: false,
      apiStatusMessage: 'RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are required on the server for Razorpay Checkout.',
    });
  }

  try {
    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const resp = await fetch('https://api.razorpay.com/v1/orders?count=1', {
      headers: { Authorization: `Basic ${authHeader}` },
    });
    if (resp.ok) {
      return res.json({
        merchantId,
        accountId,
        upiVpa,
        keyIdConfigured: true,
        keySecretConfigured: true,
        webhookSecretConfigured,
        keyMode,
        apiAuthOk: true,
        apiStatusMessage: 'Authenticated with Razorpay REST API.',
      });
    }
    const errBody = (await resp.json().catch(() => ({}))) as { error?: { description?: string } };
    return res.json({
      merchantId,
      accountId,
      upiVpa,
      keyIdConfigured: true,
      keySecretConfigured: true,
      webhookSecretConfigured,
      keyMode,
      apiAuthOk: false,
      apiStatusMessage: errBody?.error?.description || `Razorpay API returned HTTP ${resp.status}`,
    });
  } catch (err) {
    return res.json({
      merchantId,
      accountId,
      upiVpa,
      keyIdConfigured: true,
      keySecretConfigured: true,
      webhookSecretConfigured,
      keyMode,
      apiAuthOk: false,
      apiStatusMessage: err instanceof Error ? err.message : 'Unable to reach Razorpay API.',
    });
  }
});

apiRouter.get('/admin/export-zip', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const { buffer, fileCount } = buildProjectZipBuffer(process.cwd());
    await db.insert(adminAuditLogs).values({
      adminUserId: req.dbUser!.id,
      action: 'project:export_zip',
      entityType: 'system',
      entityId: String(fileCount),
      details: { fileCount, bytes: buffer.length },
    });

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="anbu-app-source.zip"');
    res.setHeader('Content-Length', String(buffer.length));
    res.setHeader('Cache-Control', 'no-store');
    res.send(buffer);
  } catch (error) {
    console.error('Project ZIP export failed:', error);
    res.status(500).json({ error: 'Unable to build project ZIP archive.' });
  }
});

// ============================================================================
// ANBUMATCH AI™ EDGE-COMPATIBLE SCORING ENDPOINT (MIRRORS SUPABASE EDGE FN)
// ============================================================================
apiRouter.post('/functions/anbu-match-ai', requireAuth, requireAdultConfirmed, async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    limit: z.number().int().min(1).max(25).optional(),
    city: z.string().max(80).optional(),
    verifiedOnly: z.boolean().optional(),
    weightsOverride: z
      .object({
        relationshipIntentions: z.number().int().min(0).max(100),
        sharedValuesLifestyle: z.number().int().min(0).max(100),
        interestsHobbies: z.number().int().min(0).max(100),
        communicationStyle: z.number().int().min(0).max(100),
        locationDistance: z.number().int().min(0).max(100),
        languagePreferences: z.number().int().min(0).max(100),
        mutualInteraction: z.number().int().min(0).max(100),
      })
      .optional(),
  });

  const parsed = schema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid AnbuMatch AI™ scoring parameters.' });
  }

  try {
    await ensureSeedData();
    const userId = req.dbUser!.id;
    const storedWeights = await getAppWeights();
    // Only admins may preview custom weight overrides without persisting
    const effectiveWeights =
      parsed.data.weightsOverride && req.dbUser!.role === 'admin'
        ? parsed.data.weightsOverride
        : storedWeights;
    const limit = parsed.data.limit ?? 10;
    const cityFilter = parsed.data.city?.trim() || '';
    const verifiedOnly = Boolean(parsed.data.verifiedOnly);

    const [
      myProfileRows,
      myPrefRows,
      myIntRows,
      myAnsRows,
      myBlocks,
      blockedBy,
      likesToMe,
      allUsers,
      allProfiles,
      allProfileInts,
      allAnswers,
    ] = await Promise.all([
      db.select().from(profiles).where(eq(profiles.userId, userId)),
      db.select().from(preferences).where(eq(preferences.userId, userId)),
      db
        .select({ labelEn: interests.labelEn })
        .from(profileInterests)
        .innerJoin(interests, eq(profileInterests.interestId, interests.id))
        .where(eq(profileInterests.userId, userId)),
      db.select().from(personalityAnswers).where(eq(personalityAnswers.userId, userId)),
      db.select().from(blocks).where(eq(blocks.blockerId, userId)),
      db.select().from(blocks).where(eq(blocks.blockedId, userId)),
      db.select().from(likes).where(eq(likes.toUserId, userId)),
      db.select().from(users).where(and(ne(users.id, userId), eq(users.isSuspended, false))),
      db.select().from(profiles),
      db
        .select({ userId: profileInterests.userId, labelEn: interests.labelEn })
        .from(profileInterests)
        .innerJoin(interests, eq(profileInterests.interestId, interests.id)),
      db.select().from(personalityAnswers),
    ]);

    const blockedSet = new Set([...myBlocks.map((b) => b.blockedId), ...blockedBy.map((b) => b.blockerId)]);
    const likedMeSet = new Set(likesToMe.map((l) => l.fromUserId));
    const profileMap = new Map(allProfiles.map((p) => [p.userId, p]));

    const myProfile = myProfileRows[0];
    const myAge = calcAge(req.dbUser!.dateOfBirth);
    if (myAge < 18) {
      return res.status(403).json({ error: 'ANBU is strictly for verified adults aged 18+.' });
    }

    const myCandidate: MatchCandidateData = {
      userId,
      displayName: myProfile?.displayName || 'Member',
      age: myAge,
      genderIdentity: myProfile?.genderIdentity || 'Prefer not to say',
      datingPreferences: myProfile?.datingPreferences || ['Everyone'],
      city: myProfile?.city || 'Chennai',
      approxRegion: myProfile?.approxRegion || 'Tamil Nadu',
      approxDistanceKm: 0,
      tamilProficiency: myProfile?.tamilProficiency || 'Native / Fluent (தாய்மொழி)',
      relationshipIntention: myProfile?.relationshipIntention || 'Meaningful Relationship',
      lifestyle: myProfile?.lifestyle || {},
      communicationStyle: myProfile?.communicationStyle || 'Thoughtful & Warm',
      interests: myIntRows.map((i) => i.labelEn),
      personalityAnswers: Object.fromEntries(myAnsRows.map((a) => [a.questionKey, a.answerValue])),
      completenessScore: myProfile?.completenessScore || 50,
    };

    const maxDistanceKm = myPrefRows[0]?.maxDistanceKm || 150;
    const scored = [];

    for (const u of allUsers) {
      if (blockedSet.has(u.id)) continue;
      const p = profileMap.get(u.id);
      if (!p || p.pauseMode || p.invisibleMode) continue;

      const age = calcAge(u.dateOfBirth);
      if (age < 18) continue;
      if (verifiedOnly && !u.isVerified) continue;
      if (cityFilter && cityFilter !== 'All' && p.city.toLowerCase() !== cityFilter.toLowerCase()) continue;

      const candData: MatchCandidateData = {
        userId: u.id,
        displayName: p.displayName,
        age,
        genderIdentity: p.genderIdentity,
        datingPreferences: p.datingPreferences,
        city: p.city,
        approxRegion: p.approxRegion,
        approxDistanceKm: p.approxDistanceKm,
        tamilProficiency: p.tamilProficiency,
        relationshipIntention: p.relationshipIntention,
        lifestyle: p.lifestyle,
        communicationStyle: p.communicationStyle,
        interests: allProfileInts.filter((i) => i.userId === u.id).map((i) => i.labelEn),
        personalityAnswers: Object.fromEntries(
          allAnswers.filter((a) => a.userId === u.id).map((a) => [a.questionKey, a.answerValue])
        ),
        hasMutualLikeSignal: likedMeSet.has(u.id),
        completenessScore: p.completenessScore,
      };

      const matchesPreference = (prefs: string[], gender: string) => {
        if (!prefs || prefs.length === 0) return true;
        const normalized = prefs.map((item) => item.toLowerCase());
        if (normalized.includes('everyone') || normalized.includes('all')) return true;
        const g = gender.toLowerCase();
        if (g === 'prefer not to say') return true;
        return normalized.some((item) => item === g || (item === 'women' && g === 'woman') || (item === 'men' && g === 'man'));
      };
      if (
        !matchesPreference(myCandidate.datingPreferences, candData.genderIdentity) ||
        !matchesPreference(candData.datingPreferences, myCandidate.genderIdentity)
      ) {
        continue;
      }

      const compatibility = computeAnbuCompatibility(myCandidate, candData, effectiveWeights, maxDistanceKm);

      scored.push({
        userId: u.id,
        displayName: p.displayName,
        age,
        city: p.city,
        isVerified: u.isVerified,
        relationshipIntention: p.relationshipIntention,
        compatibility,
      });
    }

    scored.sort((a, b) => b.compatibility.overallScore - a.compatibility.overallScore);

    res.json({
      engine: 'AnbuMatch AI™ v1.0',
      weights: effectiveWeights,
      evaluatedCount: scored.length,
      dailySoulMatches: scored.slice(0, 3),
      matches: scored.slice(0, limit),
      disclaimer:
        'AnbuMatch AI™ uses transparent, configurable weights without inferring caste, religion, or protected traits. Scores are discovery guides, not guarantees of romantic success.',
    });
  } catch (error) {
    console.error('AnbuMatch AI™ scoring endpoint failed:', error);
    res.status(500).json({ error: 'Unable to calculate AnbuMatch AI™ compatibility scores.' });
  }
});

apiRouter.post('/admin/moderate', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    targetUserId: z.number().int().positive(),
    reportId: z.number().int().positive().optional(),
    verificationId: z.number().int().positive().optional(),
    actionType: z.enum(['warn', 'suspend', 'reinstate', 'approve_verification', 'dismiss_report']),
    reason: z.string().min(3).max(300),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid moderation action.' });

  try {
    const adminId = req.dbUser!.id;
    const { targetUserId, reportId, verificationId, actionType, reason } = parsed.data;

    if (actionType === 'suspend') {
      await db.update(users).set({ isSuspended: true }).where(eq(users.id, targetUserId));
    } else if (actionType === 'reinstate') {
      await db.update(users).set({ isSuspended: false, suspiciousScore: 0 }).where(eq(users.id, targetUserId));
    } else if (actionType === 'approve_verification') {
      await db.update(users).set({ isVerified: true }).where(eq(users.id, targetUserId));
      if (verificationId) {
        await db
          .update(verifications)
          .set({ status: 'approved', reviewedAt: new Date() })
          .where(eq(verifications.id, verificationId));
      }
    }

    if (reportId) {
      await db
        .update(reports)
        .set({ status: actionType === 'dismiss_report' ? 'dismissed' : 'resolved' })
        .where(eq(reports.id, reportId));
    }

    await db.insert(moderationActions).values({
      adminUserId: adminId,
      targetUserId,
      reportId: reportId || null,
      actionType,
      reason,
    });

    await db.insert(adminAuditLogs).values({
      adminUserId: adminId,
      action: `moderation:${actionType}`,
      entityType: 'user',
      entityId: String(targetUserId),
      details: { reason, reportId, verificationId },
    });

    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: 'Moderation action failed.' });
  }
});

apiRouter.put('/admin/settings/weights', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    relationshipIntentions: z.number().int().min(0).max(100),
    sharedValuesLifestyle: z.number().int().min(0).max(100),
    interestsHobbies: z.number().int().min(0).max(100),
    communicationStyle: z.number().int().min(0).max(100),
    locationDistance: z.number().int().min(0).max(100),
    languagePreferences: z.number().int().min(0).max(100),
    mutualInteraction: z.number().int().min(0).max(100),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid algorithm weights.' });

  try {
    await db
      .insert(appSettings)
      .values({ key: 'anbu_weights', valueJson: parsed.data, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: appSettings.key,
        set: { valueJson: parsed.data, updatedAt: new Date() },
      });

    await db.insert(adminAuditLogs).values({
      adminUserId: req.dbUser!.id,
      action: 'settings:update_weights',
      entityType: 'app_settings',
      entityId: 'anbu_weights',
      details: parsed.data,
    });

    res.json({ weights: parsed.data });
  } catch (error) {
    res.status(500).json({ error: 'Could not update algorithm weights.' });
  }
});

apiRouter.put('/admin/settings/pricing', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    plusMonthlyInr: z.number().int().min(49).max(9999),
    plusAnnualInr: z.number().int().min(299).max(99999),
    goldMonthlyInr: z.number().int().min(99).max(19999),
    goldAnnualInr: z.number().int().min(499).max(199999),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid pricing configuration.' });

  try {
    const current = await getPricingConfig();
    const updated = {
      ...current,
      plus: { ...current.plus, monthlyInr: parsed.data.plusMonthlyInr, annualInr: parsed.data.plusAnnualInr },
      gold: { ...current.gold, monthlyInr: parsed.data.goldMonthlyInr, annualInr: parsed.data.goldAnnualInr },
    };

    await db
      .insert(appSettings)
      .values({ key: 'pricing_config', valueJson: updated, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: appSettings.key,
        set: { valueJson: updated, updatedAt: new Date() },
      });

    await db.insert(adminAuditLogs).values({
      adminUserId: req.dbUser!.id,
      action: 'settings:update_pricing',
      entityType: 'app_settings',
      entityId: 'pricing_config',
      details: parsed.data,
    });

    res.json({ pricing: updated });
  } catch (error) {
    res.status(500).json({ error: 'Could not save pricing.' });
  }
});

apiRouter.post('/admin/notifications/broadcast', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    title: z.string().min(3).max(80),
    body: z.string().min(5).max(300),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid broadcast content.' });

  try {
    const realUsers = await db.select().from(users).where(eq(users.isDemo, false));
    for (const u of realUsers) {
      await db.insert(notifications).values({
        userId: u.id,
        type: 'system',
        title: parsed.data.title,
        body: parsed.data.body,
      });
    }

    const fcmResult = await sendFcmHttpV1Push({
      userIds: realUsers.map((u) => u.id),
      title: parsed.data.title,
      body: parsed.data.body,
      data: { type: 'broadcast' },
    });

    await db.insert(adminAuditLogs).values({
      adminUserId: req.dbUser!.id,
      action: 'notifications:broadcast',
      entityType: 'notifications',
      entityId: String(realUsers.length),
      details: { ...parsed.data, fcmAttempted: fcmResult.attempted, fcmSent: fcmResult.successCount },
    });

    res.json({
      ok: true,
      recipients: realUsers.length,
      fcmPushAttempted: fcmResult.attempted,
      fcmPushSent: fcmResult.successCount,
    });
  } catch (error) {
    res.status(500).json({ error: 'Could not send notification.' });
  }
});

apiRouter.patch('/admin/tickets/:id', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const schema = z.object({ status: z.enum(['open', 'in_progress', 'resolved']) });
  const parsed = schema.safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) return res.status(400).json({ error: 'Invalid ticket update.' });

  try {
    const updated = await db
      .update(supportTickets)
      .set({ status: parsed.data.status })
      .where(eq(supportTickets.id, id))
      .returning();

    await db.insert(adminAuditLogs).values({
      adminUserId: req.dbUser!.id,
      action: 'support:update_ticket',
      entityType: 'support_ticket',
      entityId: String(id),
      details: parsed.data,
    });

    res.json({ ticket: updated[0] });
  } catch (error) {
    res.status(500).json({ error: 'Could not update ticket.' });
  }
});
