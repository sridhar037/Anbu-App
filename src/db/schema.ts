import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(),
    email: text('email').notNull(),
    phoneMasked: text('phone_masked'),
    role: text('role').notNull().default('user'), // 'user' | 'admin'
    dateOfBirth: text('date_of_birth'), // YYYY-MM-DD
    isAgeConfirmed: boolean('is_age_confirmed').notNull().default(false),
    isVerified: boolean('is_verified').notNull().default(false),
    isSuspended: boolean('is_suspended').notNull().default(false),
    isDemo: boolean('is_demo').notNull().default(false),
    suspiciousScore: integer('suspicious_score').notNull().default(0),
    languagePref: text('language_pref').notNull().default('bilingual'), // 'ta' | 'en' | 'bilingual'
    lastActiveAt: timestamp('last_active_at').defaultNow(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_users_role').on(table.role),
    index('idx_users_last_active').on(table.lastActiveAt),
  ]
);

export const profiles = pgTable(
  'profiles',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: 'cascade' }),
    displayName: text('display_name').notNull(),
    genderIdentity: text('gender_identity').notNull().default('Prefer not to say'),
    genderSelfDescription: text('gender_self_description'),
    showGenderIdentity: boolean('show_gender_identity').notNull().default(false),
    datingPreferences: jsonb('dating_preferences').$type<string[]>().notNull().default(['Everyone']),
    connectionPurposes: jsonb('connection_purposes')
      .$type<string[]>()
      .notNull()
      .default(['friendship', 'dating', 'serious']),
    city: text('city').notNull().default('Chennai'),
    state: text('state').notNull().default('Tamil Nadu'),
    approxRegion: text('approx_region').notNull().default('Tamil Nadu'),
    approxDistanceKm: integer('approx_distance_km').notNull().default(12),
    preferredLanguage: text('preferred_language').notNull().default('Tamil'),
    motherTongue: text('mother_tongue').notNull().default('Tamil'),
    languagesSpoken: jsonb('languages_spoken').$type<string[]>().notNull().default(['Tamil', 'English']),
    tamilProficiency: text('tamil_proficiency').notNull().default('Native / Fluent'),
    nativeDistrict: text('native_district'),
    education: text('education'),
    profession: text('profession'),
    relationshipIntention: text('relationship_intention').notNull().default('Meaningful Relationship'),
    lifestyle: jsonb('lifestyle')
      .$type<{
        diet?: string;
        smoking?: string;
        drinking?: string;
        fitness?: string;
        familyValues?: string;
      }>()
      .notNull()
      .default({}),
    communicationStyle: text('communication_style').notNull().default('Thoughtful & Warm'),
    culturalPreferences: jsonb('cultural_preferences')
      .$type<{
        festivals?: string[];
        tamilCinema?: string;
        musicTaste?: string;
        foodLover?: string;
        optionalNote?: string;
      }>()
      .notNull()
      .default({}),
    bio: text('bio').notNull().default(''),
    voiceIntroUrl: text('voice_intro_url'),
    voiceTranscript: text('voice_transcript'),
    voiceConsent: boolean('voice_consent').notNull().default(false),
    festivalPrompt: text('festival_prompt'),
    playlistUrl: text('playlist_url'),
    hiddenFields: jsonb('hidden_fields').$type<string[]>().notNull().default([]),
    pauseMode: boolean('pause_mode').notNull().default(false),
    invisibleMode: boolean('invisible_mode').notNull().default(false),
    completenessScore: integer('completeness_score').notNull().default(20),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_profiles_city').on(table.city),
    index('idx_profiles_state').on(table.state),
    index('idx_profiles_language').on(table.preferredLanguage),
  ]
);

export const profilePhotos = pgTable(
  'profile_photos',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    url: text('url').notNull(),
    caption: text('caption'),
    sortOrder: integer('sort_order').notNull().default(0),
    isPrimary: boolean('is_primary').notNull().default(false),
    moderationStatus: text('moderation_status').notNull().default('approved'), // 'pending' | 'approved' | 'flagged'
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_profile_photos_user').on(table.userId)]
);

export const preferences = pgTable('preferences', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: 'cascade' }),
  minAge: integer('min_age').notNull().default(21),
  maxAge: integer('max_age').notNull().default(36),
  maxDistanceKm: integer('max_distance_km').notNull().default(250),
  connectionPurposes: jsonb('connection_purposes')
    .$type<string[]>()
    .notNull()
    .default(['friendship', 'dating', 'serious', 'partner', 'casual', 'social']),
  preferredGenders: jsonb('preferred_genders').$type<string[]>().notNull().default(['Everyone']),
  preferredStates: jsonb('preferred_states').$type<string[]>().notNull().default(['Tamil Nadu']),
  crossStateMatching: boolean('cross_state_matching').notNull().default(true),
  preferredCities: jsonb('preferred_cities').$type<string[]>().notNull().default([]),
  preferredIntentions: jsonb('preferred_intentions').$type<string[]>().notNull().default([]),
  preferredLanguages: jsonb('preferred_languages').$type<string[]>().notNull().default(['Tamil', 'English']),
  nativeLanguageOnly: boolean('native_language_only').notNull().default(false),
  sameLanguagePriority: boolean('same_language_priority').notNull().default(true),
  internationalMatching: boolean('international_matching').notNull().default(false),
  preferredInterests: jsonb('preferred_interests').$type<string[]>().notNull().default([]),
  lifestyleFilter: text('lifestyle_filter'),
  onlineOnly: boolean('online_only').notNull().default(false),
  verifiedOnly: boolean('verified_only').notNull().default(false),
  recentlyActiveOnly: boolean('recently_active_only').notNull().default(false),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const interests = pgTable('interests', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  labelEn: text('label_en').notNull(),
  labelTa: text('label_ta').notNull(),
  category: text('category').notNull(), // 'culture' | 'lifestyle' | 'arts' | 'food' | 'travel'
});

export const profileInterests = pgTable(
  'profile_interests',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    interestId: integer('interest_id')
      .notNull()
      .references(() => interests.id, { onDelete: 'cascade' }),
  },
  (table) => [uniqueIndex('uniq_profile_interest').on(table.userId, table.interestId)]
);

export const personalityAnswers = pgTable(
  'personality_answers',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    questionKey: text('question_key').notNull(),
    answerValue: text('answer_value').notNull(),
    answerLabel: text('answer_label').notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('uniq_user_question').on(table.userId, table.questionKey)]
);

export const likes = pgTable(
  'likes',
  {
    id: serial('id').primaryKey(),
    fromUserId: integer('from_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    toUserId: integer('to_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    likeType: text('like_type').notNull().default('like'), // 'like' | 'super_spark' | 'secret_spark'
    appreciationNote: text('appreciation_note'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('uniq_like_pair').on(table.fromUserId, table.toUserId),
    index('idx_likes_to_user').on(table.toUserId),
  ]
);

export const passes = pgTable(
  'passes',
  {
    id: serial('id').primaryKey(),
    fromUserId: integer('from_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    toUserId: integer('to_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    rewoundAt: timestamp('rewound_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_passes_from_user').on(table.fromUserId)]
);

export const matches = pgTable(
  'matches',
  {
    id: serial('id').primaryKey(),
    userAId: integer('user_a_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    userBId: integer('user_b_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    compatibilityScore: integer('compatibility_score').notNull().default(80),
    compatibilityBreakdown: jsonb('compatibility_breakdown').$type<Record<string, number>>().notNull().default({}),
    status: text('status').notNull().default('active'), // 'active' | 'unmatched'
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_matches_user_a').on(table.userAId),
    index('idx_matches_user_b').on(table.userBId),
  ]
);

export const messages = pgTable(
  'messages',
  {
    id: serial('id').primaryKey(),
    matchId: integer('match_id')
      .notNull()
      .references(() => matches.id, { onDelete: 'cascade' }),
    senderId: integer('sender_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    content: text('content').notNull(),
    messageType: text('message_type').notNull().default('text'), // 'text' | 'voice' | 'image' | 'coffee_invite' | 'sticker'
    replyToId: integer('reply_to_id'),
    reaction: text('reaction'),
    isRead: boolean('is_read').notNull().default(false),
    isDeleted: boolean('is_deleted').notNull().default(false),
    flaggedSpam: boolean('flagged_spam').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_messages_match').on(table.matchId)]
);

export const messageAttachments = pgTable('message_attachments', {
  id: serial('id').primaryKey(),
  messageId: integer('message_id')
    .notNull()
    .references(() => messages.id, { onDelete: 'cascade' }),
  mediaType: text('media_type').notNull(), // 'audio' | 'image' | 'coffee_card'
  storageKey: text('storage_key').notNull(),
  metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const blocks = pgTable(
  'blocks',
  {
    id: serial('id').primaryKey(),
    blockerId: integer('blocker_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    blockedId: integer('blocked_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    reason: text('reason'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('uniq_block_pair').on(table.blockerId, table.blockedId)]
);

export const reports = pgTable(
  'reports',
  {
    id: serial('id').primaryKey(),
    reporterId: integer('reporter_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    reportedUserId: integer('reported_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    category: text('category').notNull(), // 'harassment' | 'scam' | 'impersonation' | 'underage' | 'inappropriate'
    details: text('details').notNull(),
    status: text('status').notNull().default('open'), // 'open' | 'reviewing' | 'resolved' | 'dismissed'
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_reports_status').on(table.status)]
);

export const verifications = pgTable('verifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  method: text('method').notNull().default('selfie_liveness'), // 'selfie_liveness' | 'age_id_check'
  status: text('status').notNull().default('pending'), // 'pending' | 'approved' | 'rejected'
  notes: text('notes'),
  submittedAt: timestamp('submitted_at').defaultNow().notNull(),
  reviewedAt: timestamp('reviewed_at'),
});

export const subscriptions = pgTable(
  'subscriptions',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: 'cascade' }),
    tier: text('tier').notNull().default('free'), // 'free' | 'plus' | 'gold'
    billingCycle: text('billing_cycle').notNull().default('monthly'), // 'monthly' | 'annual'
    status: text('status').notNull().default('active'), // 'active' | 'cancelled' | 'expired' | 'past_due'
    razorpaySubId: text('razorpay_sub_id'),
    autoRenew: boolean('auto_renew').notNull().default(true),
    currentPeriodStart: timestamp('current_period_start').defaultNow(),
    currentPeriodEnd: timestamp('current_period_end'),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('idx_subscriptions_tier').on(table.tier)]
);

export const payments = pgTable(
  'payments',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    subscriptionId: integer('subscription_id').references(() => subscriptions.id, { onDelete: 'set null' }),
    tier: text('tier').notNull(),
    billingCycle: text('billing_cycle').notNull().default('monthly'),
    amountInr: integer('amount_inr').notNull(),
    currency: text('currency').notNull().default('INR'),
    razorpayOrderId: text('razorpay_order_id'),
    razorpayPaymentId: text('razorpay_payment_id'),
    status: text('status').notNull().default('created'), // 'created' | 'verified' | 'failed' | 'refunded' | 'sandbox_preview'
    invoiceNumber: text('invoice_number').notNull(),
    failureReason: text('failure_reason'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_payments_user').on(table.userId)]
);

export const notifications = pgTable(
  'notifications',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    type: text('type').notNull(), // 'match' | 'message' | 'spark' | 'safety' | 'system'
    title: text('title').notNull(),
    body: text('body').notNull(),
    isRead: boolean('is_read').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_notifications_user').on(table.userId)]
);

export const fcmTokens = pgTable(
  'fcm_tokens',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    token: text('token').notNull().unique(),
    platform: text('platform').notNull().default('web'), // 'web' | 'android' | 'ios'
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('idx_fcm_tokens_user').on(table.userId)]
);

export const userConsents = pgTable(
  'user_consents',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    consentType: text('consent_type').notNull(), // 'dpdp_privacy' | 'ai_processing' | 'voice_display' | 'terms_18_plus'
    granted: boolean('granted').notNull().default(false),
    version: text('version').notNull().default('2026.1'),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('uniq_user_consent').on(table.userId, table.consentType)]
);

export const privacySettings = pgTable('privacy_settings', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: 'cascade' }),
  readReceipts: boolean('read_receipts').notNull().default(true),
  showOnlineStatus: boolean('show_online_status').notNull().default(false),
  incognitoDiscovery: boolean('incognito_discovery').notNull().default(false),
  hideExactLocation: boolean('hide_exact_location').notNull().default(true),
  digitalWellbeingMinutes: integer('digital_wellbeing_minutes').notNull().default(30),
  highContrastMode: boolean('high_contrast_mode').notNull().default(false),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const moderationActions = pgTable('moderation_actions', {
  id: serial('id').primaryKey(),
  adminUserId: integer('admin_user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  targetUserId: integer('target_user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  reportId: integer('report_id').references(() => reports.id, { onDelete: 'set null' }),
  actionType: text('action_type').notNull(), // 'warn' | 'suspend' | 'reinstate' | 'approve_verification' | 'dismiss_report'
  reason: text('reason').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const adminAuditLogs = pgTable(
  'admin_audit_logs',
  {
    id: serial('id').primaryKey(),
    adminUserId: integer('admin_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id'),
    details: jsonb('details').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_audit_created').on(table.createdAt)]
);

export const moments = pgTable(
  'moments',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    category: text('category').notNull(), // 'Tamil Cinema' | 'Filter Coffee' | 'Books & Poetry' | 'Festivals' | 'Travel' | 'Music'
    promptTa: text('prompt_ta').notNull(),
    promptEn: text('prompt_en').notNull(),
    caption: text('caption').notNull(),
    imageUrl: text('image_url'),
    likesCount: integer('likes_count').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_moments_created').on(table.createdAt)]
);

export const appSettings = pgTable('app_settings', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  valueJson: jsonb('value_json').$type<Record<string, unknown>>().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const supportTickets = pgTable('support_tickets', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  category: text('category').notNull().default('general'),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  status: text('status').notNull().default('open'), // 'open' | 'in_progress' | 'resolved'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ one, many }) => ({
  profile: one(profiles, { fields: [users.id], references: [profiles.userId] }),
  preferences: one(preferences, { fields: [users.id], references: [preferences.userId] }),
  subscription: one(subscriptions, { fields: [users.id], references: [subscriptions.userId] }),
  privacySettings: one(privacySettings, { fields: [users.id], references: [privacySettings.userId] }),
  photos: many(profilePhotos),
  interests: many(profileInterests),
  personalityAnswers: many(personalityAnswers),
  moments: many(moments),
}));
