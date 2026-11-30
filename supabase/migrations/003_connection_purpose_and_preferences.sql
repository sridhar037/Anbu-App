-- ============================================================================
-- ANBU (அன்பு) India Multilingual Platform — Migration 003
-- Connection Purpose, Gender Identity/Preference & Mutual Discovery Preferences
-- Safe additive migration preserving all existing data and policies.
-- ============================================================================

BEGIN;

-- 1. Extend profiles with connection purposes, optional gender self-description,
--    explicit gender visibility control (private by default), state & language.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS gender_self_description TEXT,
  ADD COLUMN IF NOT EXISTS show_gender_identity BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS connection_purposes JSONB NOT NULL DEFAULT '["friendship","dating","serious"]'::jsonb,
  ADD COLUMN IF NOT EXISTS state TEXT NOT NULL DEFAULT 'Tamil Nadu',
  ADD COLUMN IF NOT EXISTS preferred_language TEXT NOT NULL DEFAULT 'Tamil';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_profiles_gender_identity_valid'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT chk_profiles_gender_identity_valid
      CHECK (
        gender_identity IN (
          'Man',
          'Woman',
          'Non-binary',
          'Prefer to self-describe',
          'Prefer not to say'
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_profiles_connection_purposes_array'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT chk_profiles_connection_purposes_array
      CHECK (jsonb_typeof(connection_purposes) = 'array');
  END IF;
END $$;

-- 2. Extend preferences with mutual discovery controls, preferred genders,
--    Indian states, cross-state matching, interests, online status & lifestyle.
ALTER TABLE public.preferences
  ADD COLUMN IF NOT EXISTS connection_purposes JSONB NOT NULL DEFAULT '["friendship","dating","serious","partner","casual","social"]'::jsonb,
  ADD COLUMN IF NOT EXISTS preferred_genders JSONB NOT NULL DEFAULT '["Everyone"]'::jsonb,
  ADD COLUMN IF NOT EXISTS preferred_states JSONB NOT NULL DEFAULT '["Tamil Nadu"]'::jsonb,
  ADD COLUMN IF NOT EXISTS cross_state_matching BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS preferred_interests JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS lifestyle_filter TEXT,
  ADD COLUMN IF NOT EXISTS online_only BOOLEAN NOT NULL DEFAULT FALSE;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_preferences_age_18_plus'
  ) THEN
    ALTER TABLE public.preferences
      ADD CONSTRAINT chk_preferences_age_18_plus
      CHECK (min_age >= 18 AND max_age >= min_age AND max_age <= 99);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_preferences_genders_array'
  ) THEN
    ALTER TABLE public.preferences
      ADD CONSTRAINT chk_preferences_genders_array
      CHECK (jsonb_typeof(preferred_genders) = 'array');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_preferences_states_array'
  ) THEN
    ALTER TABLE public.preferences
      ADD CONSTRAINT chk_preferences_states_array
      CHECK (jsonb_typeof(preferred_states) = 'array');
  END IF;
END $$;

-- 3. Performance Indexes for State-Based, Language-Based & Purpose-Based Matching
CREATE INDEX IF NOT EXISTS idx_profiles_state ON public.profiles (state);
CREATE INDEX IF NOT EXISTS idx_profiles_language ON public.profiles (preferred_language);
CREATE INDEX IF NOT EXISTS idx_profiles_connection_purposes_gin ON public.profiles USING GIN (connection_purposes);
CREATE INDEX IF NOT EXISTS idx_preferences_genders_gin ON public.preferences USING GIN (preferred_genders);
CREATE INDEX IF NOT EXISTS idx_preferences_states_gin ON public.preferences USING GIN (preferred_states);
CREATE INDEX IF NOT EXISTS idx_preferences_languages_gin ON public.preferences USING GIN (preferred_languages);
CREATE INDEX IF NOT EXISTS idx_preferences_cross_state ON public.preferences (cross_state_matching);

-- 4. Row Level Security Hardening:
--    Private discovery preferences MUST remain strictly scoped to the owning user.
--    Other members never query another user's preferences row directly; mutual
--    matching is evaluated strictly server-side (Edge Function / Express API).
ALTER TABLE public.preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS preferences_select_own ON public.preferences;
CREATE POLICY preferences_select_own
  ON public.preferences
  FOR SELECT
  USING (user_id = public.anbu_current_user_id());

DROP POLICY IF EXISTS preferences_insert_own ON public.preferences;
CREATE POLICY preferences_insert_own
  ON public.preferences
  FOR INSERT
  WITH CHECK (user_id = public.anbu_current_user_id());

DROP POLICY IF EXISTS preferences_update_own ON public.preferences;
CREATE POLICY preferences_update_own
  ON public.preferences
  FOR UPDATE
  USING (user_id = public.anbu_current_user_id())
  WITH CHECK (user_id = public.anbu_current_user_id());

DROP POLICY IF EXISTS preferences_delete_own ON public.preferences;
CREATE POLICY preferences_delete_own
  ON public.preferences
  FOR DELETE
  USING (user_id = public.anbu_current_user_id());

-- Safe public projection helper view that hides gender_identity when show_gender_identity = FALSE
CREATE OR REPLACE VIEW public.discoverable_profiles_safe AS
SELECT
  p.user_id,
  p.display_name,
  CASE WHEN p.show_gender_identity THEN p.gender_identity ELSE NULL END AS public_gender_identity,
  CASE WHEN p.show_gender_identity AND p.gender_identity = 'Prefer to self-describe'
       THEN p.gender_self_description ELSE NULL END AS public_gender_self_description,
  p.connection_purposes,
  p.city,
  p.state,
  p.approx_region,
  p.preferred_language,
  p.tamil_proficiency,
  p.relationship_intention,
  p.communication_style,
  p.bio,
  p.completeness_score,
  p.updated_at
FROM public.profiles p
WHERE p.pause_mode = FALSE AND p.invisible_mode = FALSE;

COMMIT;
