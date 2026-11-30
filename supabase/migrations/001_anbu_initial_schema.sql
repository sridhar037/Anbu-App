-- ============================================================================
-- Migration 001: ANBU (அன்பு) Core PostgreSQL / Supabase Schema
-- Complete relational schema with constraints, foreign keys, and indexes.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. USERS
CREATE TABLE IF NOT EXISTS public.users (
  id SERIAL PRIMARY KEY,
  uid TEXT NOT NULL UNIQUE, -- Auth subject UID (Firebase Auth / Supabase auth.uid())
  email TEXT NOT NULL UNIQUE,
  phone_masked TEXT,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  date_of_birth DATE,
  is_age_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  suspicious_score INTEGER NOT NULL DEFAULT 0 CHECK (suspicious_score >= 0),
  language_pref TEXT NOT NULL DEFAULT 'bilingual' CHECK (language_pref IN ('ta', 'en', 'bilingual')),
  last_active_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_users_adult_dob CHECK (
    date_of_birth IS NULL OR date_of_birth <= (CURRENT_DATE - INTERVAL '18 years')
  )
);

CREATE INDEX IF NOT EXISTS idx_users_role ON public.users (role);
CREATE INDEX IF NOT EXISTS idx_users_last_active ON public.users (last_active_at DESC);
CREATE INDEX IF NOT EXISTS idx_users_created_at ON public.users (created_at DESC);

-- 2. PROFILES
CREATE TABLE IF NOT EXISTS public.profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  gender_identity TEXT NOT NULL DEFAULT 'Prefer not to say',
  dating_preferences JSONB NOT NULL DEFAULT '[]'::jsonb,
  city TEXT NOT NULL DEFAULT 'Chennai',
  approx_region TEXT NOT NULL DEFAULT 'Tamil Nadu',
  approx_distance_km INTEGER NOT NULL DEFAULT 12 CHECK (approx_distance_km >= 0),
  tamil_proficiency TEXT NOT NULL DEFAULT 'Native / Fluent',
  native_district TEXT,
  education TEXT,
  profession TEXT,
  relationship_intention TEXT NOT NULL DEFAULT 'Meaningful Relationship',
  lifestyle JSONB NOT NULL DEFAULT '{}'::jsonb,
  communication_style TEXT NOT NULL DEFAULT 'Thoughtful & Warm',
  cultural_preferences JSONB NOT NULL DEFAULT '{}'::jsonb,
  bio TEXT NOT NULL DEFAULT '',
  voice_intro_url TEXT,
  voice_transcript TEXT,
  voice_consent BOOLEAN NOT NULL DEFAULT FALSE,
  festival_prompt TEXT,
  playlist_url TEXT,
  hidden_fields JSONB NOT NULL DEFAULT '[]'::jsonb,
  pause_mode BOOLEAN NOT NULL DEFAULT FALSE,
  invisible_mode BOOLEAN NOT NULL DEFAULT FALSE,
  completeness_score INTEGER NOT NULL DEFAULT 20 CHECK (completeness_score BETWEEN 0 AND 100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_city ON public.profiles (city);
CREATE INDEX IF NOT EXISTS idx_profiles_discoverable ON public.profiles (pause_mode, invisible_mode, city);
CREATE INDEX IF NOT EXISTS idx_profiles_intention ON public.profiles (relationship_intention);

-- 3. PROFILE PHOTOS (3-6 photos per profile)
CREATE TABLE IF NOT EXISTS public.profile_photos (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  caption TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order BETWEEN 0 AND 5),
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  moderation_status TEXT NOT NULL DEFAULT 'approved' CHECK (moderation_status IN ('pending', 'approved', 'flagged')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profile_photos_user ON public.profile_photos (user_id, sort_order);

-- 4. DISCOVERY PREFERENCES
CREATE TABLE IF NOT EXISTS public.preferences (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  min_age INTEGER NOT NULL DEFAULT 21 CHECK (min_age >= 18),
  max_age INTEGER NOT NULL DEFAULT 36 CHECK (max_age >= min_age),
  max_distance_km INTEGER NOT NULL DEFAULT 100 CHECK (max_distance_km >= 5),
  preferred_cities JSONB NOT NULL DEFAULT '[]'::jsonb,
  preferred_intentions JSONB NOT NULL DEFAULT '[]'::jsonb,
  preferred_languages JSONB NOT NULL DEFAULT '["Tamil","English"]'::jsonb,
  verified_only BOOLEAN NOT NULL DEFAULT FALSE,
  recently_active_only BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. INTERESTS & PROFILE INTERESTS
CREATE TABLE IF NOT EXISTS public.interests (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  label_en TEXT NOT NULL,
  label_ta TEXT NOT NULL,
  category TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.profile_interests (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  interest_id INTEGER NOT NULL REFERENCES public.interests(id) ON DELETE CASCADE,
  CONSTRAINT uniq_profile_interest UNIQUE (user_id, interest_id)
);

CREATE INDEX IF NOT EXISTS idx_profile_interests_user ON public.profile_interests (user_id);

-- 6. MANASU MATCH PERSONALITY ANSWERS
CREATE TABLE IF NOT EXISTS public.personality_answers (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  question_key TEXT NOT NULL,
  answer_value TEXT NOT NULL,
  answer_label TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uniq_user_question UNIQUE (user_id, question_key)
);

-- 7. LIKES & PASSES (SECOND CHANCE)
CREATE TABLE IF NOT EXISTS public.likes (
  id SERIAL PRIMARY KEY,
  from_user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  to_user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  like_type TEXT NOT NULL DEFAULT 'like' CHECK (like_type IN ('like', 'super_spark', 'secret_spark')),
  appreciation_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_like_not_self CHECK (from_user_id <> to_user_id),
  CONSTRAINT uniq_like_pair UNIQUE (from_user_id, to_user_id)
);

CREATE INDEX IF NOT EXISTS idx_likes_to_user ON public.likes (to_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_likes_from_user ON public.likes (from_user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.passes (
  id SERIAL PRIMARY KEY,
  from_user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  to_user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  rewound_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_pass_not_self CHECK (from_user_id <> to_user_id)
);

CREATE INDEX IF NOT EXISTS idx_passes_from_user ON public.passes (from_user_id, created_at DESC);

-- 8. MATCHES
CREATE TABLE IF NOT EXISTS public.matches (
  id SERIAL PRIMARY KEY,
  user_a_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  user_b_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  compatibility_score INTEGER NOT NULL DEFAULT 80 CHECK (compatibility_score BETWEEN 0 AND 100),
  compatibility_breakdown JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'unmatched')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_match_distinct_users CHECK (user_a_id <> user_b_id)
);

CREATE INDEX IF NOT EXISTS idx_matches_user_a ON public.matches (user_a_id, status);
CREATE INDEX IF NOT EXISTS idx_matches_user_b ON public.matches (user_b_id, status);
CREATE INDEX IF NOT EXISTS idx_matches_created_at ON public.matches (created_at DESC);

-- 9. MESSAGES & MESSAGE ATTACHMENTS
CREATE TABLE IF NOT EXISTS public.messages (
  id SERIAL PRIMARY KEY,
  match_id INTEGER NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  sender_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  message_type TEXT NOT NULL DEFAULT 'text' CHECK (message_type IN ('text', 'voice', 'image', 'coffee_invite', 'sticker')),
  reply_to_id INTEGER REFERENCES public.messages(id) ON DELETE SET NULL,
  reaction TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  flagged_spam BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_match_created ON public.messages (match_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_messages_sender ON public.messages (sender_id);

CREATE TABLE IF NOT EXISTS public.message_attachments (
  id SERIAL PRIMARY KEY,
  message_id INTEGER NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  media_type TEXT NOT NULL CHECK (media_type IN ('audio', 'image', 'coffee_card')),
  storage_key TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_message_attachments_msg ON public.message_attachments (message_id);

-- 10. TRUST & SAFETY (BLOCKS, REPORTS, VERIFICATIONS, MODERATION)
CREATE TABLE IF NOT EXISTS public.blocks (
  id SERIAL PRIMARY KEY,
  blocker_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  blocked_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_block_not_self CHECK (blocker_id <> blocked_id),
  CONSTRAINT uniq_block_pair UNIQUE (blocker_id, blocked_id)
);

CREATE TABLE IF NOT EXISTS public.reports (
  id SERIAL PRIMARY KEY,
  reporter_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  reported_user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('harassment', 'scam', 'impersonation', 'underage', 'inappropriate')),
  details TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewing', 'resolved', 'dismissed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reports_status ON public.reports (status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.verifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  method TEXT NOT NULL DEFAULT 'selfie_liveness' CHECK (method IN ('selfie_liveness', 'age_id_check')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  notes TEXT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ
);

-- 11. SUBSCRIPTIONS & PAYMENTS (SERVER-VERIFIED RAZORPAY)
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  tier TEXT NOT NULL DEFAULT 'free' CHECK (tier IN ('free', 'plus', 'gold')),
  billing_cycle TEXT NOT NULL DEFAULT 'monthly' CHECK (billing_cycle IN ('monthly', 'annual')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'expired', 'past_due')),
  razorpay_sub_id TEXT,
  auto_renew BOOLEAN NOT NULL DEFAULT TRUE,
  current_period_start TIMESTAMPTZ DEFAULT NOW(),
  current_period_end TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_tier_status ON public.subscriptions (tier, status);

CREATE TABLE IF NOT EXISTS public.payments (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  subscription_id INTEGER REFERENCES public.subscriptions(id) ON DELETE SET NULL,
  tier TEXT NOT NULL CHECK (tier IN ('plus', 'gold')),
  billing_cycle TEXT NOT NULL DEFAULT 'monthly' CHECK (billing_cycle IN ('monthly', 'annual')),
  amount_inr INTEGER NOT NULL CHECK (amount_inr >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  razorpay_order_id TEXT,
  razorpay_payment_id TEXT,
  status TEXT NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'verified', 'failed', 'refunded', 'sandbox_preview')),
  invoice_number TEXT NOT NULL UNIQUE,
  failure_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_user_created ON public.payments (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payments_status_created ON public.payments (status, created_at DESC);

-- 12. NOTIFICATIONS, CONSENTS, PRIVACY, MOMENTS, SUPPORT & ADMIN AUDIT
CREATE TABLE IF NOT EXISTS public.notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications (user_id, is_read, created_at DESC);

CREATE TABLE IF NOT EXISTS public.user_consents (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  consent_type TEXT NOT NULL CHECK (consent_type IN ('dpdp_privacy', 'ai_processing', 'voice_display', 'terms_18_plus')),
  granted BOOLEAN NOT NULL DEFAULT FALSE,
  version TEXT NOT NULL DEFAULT '2026.1',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uniq_user_consent UNIQUE (user_id, consent_type)
);

CREATE TABLE IF NOT EXISTS public.privacy_settings (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  read_receipts BOOLEAN NOT NULL DEFAULT TRUE,
  show_online_status BOOLEAN NOT NULL DEFAULT FALSE,
  incognito_discovery BOOLEAN NOT NULL DEFAULT FALSE,
  hide_exact_location BOOLEAN NOT NULL DEFAULT TRUE,
  digital_wellbeing_minutes INTEGER NOT NULL DEFAULT 30 CHECK (digital_wellbeing_minutes BETWEEN 10 AND 180),
  high_contrast_mode BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.moderation_actions (
  id SERIAL PRIMARY KEY,
  admin_user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  target_user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  report_id INTEGER REFERENCES public.reports(id) ON DELETE SET NULL,
  action_type TEXT NOT NULL,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id SERIAL PRIMARY KEY,
  admin_user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_created ON public.admin_audit_logs (created_at DESC);

CREATE TABLE IF NOT EXISTS public.moments (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  prompt_ta TEXT NOT NULL,
  prompt_en TEXT NOT NULL,
  caption TEXT NOT NULL,
  image_url TEXT,
  likes_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_moments_created ON public.moments (created_at DESC);

CREATE TABLE IF NOT EXISTS public.app_settings (
  id SERIAL PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  value_json JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.support_tickets (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  category TEXT NOT NULL DEFAULT 'general',
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
