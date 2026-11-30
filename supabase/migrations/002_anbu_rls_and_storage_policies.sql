-- ============================================================================
-- Migration 002: ANBU (அன்பு) Row Level Security (RLS) & Private Storage Rules
-- Enforces strict owner-only access, block isolation, mutual-match messaging,
-- and server-verified subscription protection.
-- ============================================================================

-- Helper functions (SECURITY DEFINER to safely inspect ownership/blocks without recursion)
CREATE OR REPLACE FUNCTION public.anbu_current_user_id()
RETURNS INTEGER
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT id FROM public.users WHERE uid = auth.uid()::text LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.anbu_is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users WHERE uid = auth.uid()::text AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.anbu_is_blocked(other_user_id INTEGER)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.blocks b
    WHERE (b.blocker_id = public.anbu_current_user_id() AND b.blocked_id = other_user_id)
       OR (b.blocker_id = other_user_id AND b.blocked_id = public.anbu_current_user_id())
  );
$$;

-- Enable RLS across all user-owned and operational tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_interests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.personality_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.passes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.privacy_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- USERS: Users may only view and update their own private account row (email/DOB never exposed)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "users_self_select" ON public.users;
CREATE POLICY "users_self_select" ON public.users
  FOR SELECT USING (uid = auth.uid()::text OR public.anbu_is_admin());

DROP POLICY IF EXISTS "users_self_update" ON public.users;
CREATE POLICY "users_self_update" ON public.users
  FOR UPDATE USING (uid = auth.uid()::text)
  WITH CHECK (uid = auth.uid()::text AND role = 'user');

-- ----------------------------------------------------------------------------
-- PROFILES & PHOTOS: Discoverable to signed-in adults unless paused, invisible, or blocked
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "profiles_discoverable_select" ON public.profiles;
CREATE POLICY "profiles_discoverable_select" ON public.profiles
  FOR SELECT USING (
    user_id = public.anbu_current_user_id()
    OR (
      pause_mode = FALSE
      AND invisible_mode = FALSE
      AND NOT public.anbu_is_blocked(user_id)
    )
  );

DROP POLICY IF EXISTS "profiles_owner_modify" ON public.profiles;
CREATE POLICY "profiles_owner_modify" ON public.profiles
  FOR ALL USING (user_id = public.anbu_current_user_id())
  WITH CHECK (user_id = public.anbu_current_user_id());

DROP POLICY IF EXISTS "profile_photos_select" ON public.profile_photos;
CREATE POLICY "profile_photos_select" ON public.profile_photos
  FOR SELECT USING (
    user_id = public.anbu_current_user_id()
    OR (moderation_status = 'approved' AND NOT public.anbu_is_blocked(user_id))
  );

DROP POLICY IF EXISTS "profile_photos_owner_modify" ON public.profile_photos;
CREATE POLICY "profile_photos_owner_modify" ON public.profile_photos
  FOR ALL USING (user_id = public.anbu_current_user_id())
  WITH CHECK (user_id = public.anbu_current_user_id());

-- ----------------------------------------------------------------------------
-- PREFERENCES, PRIVACY, CONSENTS, PERSONALITY ANSWERS: Strictly Owner-Only
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "preferences_owner_all" ON public.preferences;
CREATE POLICY "preferences_owner_all" ON public.preferences
  FOR ALL USING (user_id = public.anbu_current_user_id())
  WITH CHECK (user_id = public.anbu_current_user_id());

DROP POLICY IF EXISTS "privacy_settings_owner_all" ON public.privacy_settings;
CREATE POLICY "privacy_settings_owner_all" ON public.privacy_settings
  FOR ALL USING (user_id = public.anbu_current_user_id())
  WITH CHECK (user_id = public.anbu_current_user_id());

DROP POLICY IF EXISTS "user_consents_owner_all" ON public.user_consents;
CREATE POLICY "user_consents_owner_all" ON public.user_consents
  FOR ALL USING (user_id = public.anbu_current_user_id())
  WITH CHECK (user_id = public.anbu_current_user_id());

DROP POLICY IF EXISTS "personality_answers_owner_all" ON public.personality_answers;
CREATE POLICY "personality_answers_owner_all" ON public.personality_answers
  FOR ALL USING (user_id = public.anbu_current_user_id())
  WITH CHECK (user_id = public.anbu_current_user_id());

-- ----------------------------------------------------------------------------
-- INTERESTS & MOMENTS
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "interests_public_read" ON public.interests;
CREATE POLICY "interests_public_read" ON public.interests
  FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "profile_interests_read" ON public.profile_interests;
CREATE POLICY "profile_interests_read" ON public.profile_interests
  FOR SELECT USING (NOT public.anbu_is_blocked(user_id));

DROP POLICY IF EXISTS "profile_interests_owner_write" ON public.profile_interests;
CREATE POLICY "profile_interests_owner_write" ON public.profile_interests
  FOR ALL USING (user_id = public.anbu_current_user_id())
  WITH CHECK (user_id = public.anbu_current_user_id());

DROP POLICY IF EXISTS "moments_select" ON public.moments;
CREATE POLICY "moments_select" ON public.moments
  FOR SELECT USING (NOT public.anbu_is_blocked(user_id));

DROP POLICY IF EXISTS "moments_owner_write" ON public.moments;
CREATE POLICY "moments_owner_write" ON public.moments
  FOR ALL USING (user_id = public.anbu_current_user_id())
  WITH CHECK (user_id = public.anbu_current_user_id());

-- ----------------------------------------------------------------------------
-- LIKES, PASSES & MATCHES
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "likes_participant_select" ON public.likes;
CREATE POLICY "likes_participant_select" ON public.likes
  FOR SELECT USING (
    from_user_id = public.anbu_current_user_id()
    OR (to_user_id = public.anbu_current_user_id() AND NOT public.anbu_is_blocked(from_user_id))
  );

DROP POLICY IF EXISTS "likes_sender_insert" ON public.likes;
CREATE POLICY "likes_sender_insert" ON public.likes
  FOR INSERT WITH CHECK (
    from_user_id = public.anbu_current_user_id()
    AND NOT public.anbu_is_blocked(to_user_id)
  );

DROP POLICY IF EXISTS "passes_owner_all" ON public.passes;
CREATE POLICY "passes_owner_all" ON public.passes
  FOR ALL USING (from_user_id = public.anbu_current_user_id())
  WITH CHECK (from_user_id = public.anbu_current_user_id());

DROP POLICY IF EXISTS "matches_participant_select" ON public.matches;
CREATE POLICY "matches_participant_select" ON public.matches
  FOR SELECT USING (
    user_a_id = public.anbu_current_user_id() OR user_b_id = public.anbu_current_user_id()
  );

DROP POLICY IF EXISTS "matches_participant_unmatch" ON public.matches;
CREATE POLICY "matches_participant_unmatch" ON public.matches
  FOR UPDATE USING (
    user_a_id = public.anbu_current_user_id() OR user_b_id = public.anbu_current_user_id()
  );

-- ----------------------------------------------------------------------------
-- PRIVATE MESSAGES: Mutual active match participants ONLY (admins excluded!)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "messages_match_participants_select" ON public.messages;
CREATE POLICY "messages_match_participants_select" ON public.messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.matches m
      WHERE m.id = messages.match_id
        AND m.status = 'active'
        AND (m.user_a_id = public.anbu_current_user_id() OR m.user_b_id = public.anbu_current_user_id())
    )
  );

DROP POLICY IF EXISTS "messages_match_participants_insert" ON public.messages;
CREATE POLICY "messages_match_participants_insert" ON public.messages
  FOR INSERT WITH CHECK (
    sender_id = public.anbu_current_user_id()
    AND EXISTS (
      SELECT 1 FROM public.matches m
      WHERE m.id = messages.match_id
        AND m.status = 'active'
        AND (m.user_a_id = public.anbu_current_user_id() OR m.user_b_id = public.anbu_current_user_id())
    )
  );

DROP POLICY IF EXISTS "messages_sender_delete" ON public.messages;
CREATE POLICY "messages_sender_delete" ON public.messages
  FOR UPDATE USING (sender_id = public.anbu_current_user_id());

DROP POLICY IF EXISTS "message_attachments_match_select" ON public.message_attachments;
CREATE POLICY "message_attachments_match_select" ON public.message_attachments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.messages msg
      JOIN public.matches m ON m.id = msg.match_id
      WHERE msg.id = message_attachments.message_id
        AND m.status = 'active'
        AND (m.user_a_id = public.anbu_current_user_id() OR m.user_b_id = public.anbu_current_user_id())
    )
  );

-- ----------------------------------------------------------------------------
-- SUBSCRIPTIONS & PAYMENTS: Read-only for owner; writes strictly via Service Role / Verified Webhook
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "subscriptions_owner_read" ON public.subscriptions;
CREATE POLICY "subscriptions_owner_read" ON public.subscriptions
  FOR SELECT USING (user_id = public.anbu_current_user_id() OR public.anbu_is_admin());

DROP POLICY IF EXISTS "payments_owner_read" ON public.payments;
CREATE POLICY "payments_owner_read" ON public.payments
  FOR SELECT USING (user_id = public.anbu_current_user_id() OR public.anbu_is_admin());

-- ----------------------------------------------------------------------------
-- SAFETY, VERIFICATIONS, SUPPORT & ADMIN AUDIT LOGS
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "blocks_owner_all" ON public.blocks;
CREATE POLICY "blocks_owner_all" ON public.blocks
  FOR ALL USING (blocker_id = public.anbu_current_user_id())
  WITH CHECK (blocker_id = public.anbu_current_user_id());

DROP POLICY IF EXISTS "reports_reporter_insert" ON public.reports;
CREATE POLICY "reports_reporter_insert" ON public.reports
  FOR INSERT WITH CHECK (reporter_id = public.anbu_current_user_id());

DROP POLICY IF EXISTS "reports_admin_select" ON public.reports;
CREATE POLICY "reports_admin_select" ON public.reports
  FOR SELECT USING (reporter_id = public.anbu_current_user_id() OR public.anbu_is_admin());

DROP POLICY IF EXISTS "verifications_owner_or_admin" ON public.verifications;
CREATE POLICY "verifications_owner_or_admin" ON public.verifications
  FOR SELECT USING (user_id = public.anbu_current_user_id() OR public.anbu_is_admin());

DROP POLICY IF EXISTS "verifications_owner_insert" ON public.verifications;
CREATE POLICY "verifications_owner_insert" ON public.verifications
  FOR INSERT WITH CHECK (user_id = public.anbu_current_user_id());

DROP POLICY IF EXISTS "notifications_owner_read" ON public.notifications;
CREATE POLICY "notifications_owner_read" ON public.notifications
  FOR SELECT USING (user_id = public.anbu_current_user_id());

DROP POLICY IF EXISTS "support_tickets_owner_or_admin" ON public.support_tickets;
CREATE POLICY "support_tickets_owner_or_admin" ON public.support_tickets
  FOR ALL USING (user_id = public.anbu_current_user_id() OR public.anbu_is_admin());

DROP POLICY IF EXISTS "moderation_actions_admin_only" ON public.moderation_actions;
CREATE POLICY "moderation_actions_admin_only" ON public.moderation_actions
  FOR ALL USING (public.anbu_is_admin());

DROP POLICY IF EXISTS "admin_audit_logs_admin_only" ON public.admin_audit_logs;
CREATE POLICY "admin_audit_logs_admin_only" ON public.admin_audit_logs
  FOR SELECT USING (public.anbu_is_admin());

DROP POLICY IF EXISTS "app_settings_public_read" ON public.app_settings;
CREATE POLICY "app_settings_public_read" ON public.app_settings
  FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "app_settings_admin_write" ON public.app_settings;
CREATE POLICY "app_settings_admin_write" ON public.app_settings
  FOR ALL USING (public.anbu_is_admin());

-- ----------------------------------------------------------------------------
-- PRIVATE SUPABASE STORAGE BUCKET POLICIES (Signed URLs only)
-- ----------------------------------------------------------------------------
-- Run in Supabase Storage context:
-- INSERT INTO storage.buckets (id, name, public) VALUES
--   ('profile-photos', 'profile-photos', false),
--   ('voice-intros', 'voice-intros', false),
--   ('message-attachments', 'message-attachments', false),
--   ('verification-docs', 'verification-docs', false)
-- ON CONFLICT (id) DO NOTHING;
--
-- CREATE POLICY "owner_upload_profile_media" ON storage.objects
--   FOR INSERT TO authenticated
--   WITH CHECK (bucket_id IN ('profile-photos', 'voice-intros') AND (storage.foldername(name))[1] = auth.uid()::text);
--
-- CREATE POLICY "verification_docs_private_upload" ON storage.objects
--   FOR INSERT TO authenticated
--   WITH CHECK (bucket_id = 'verification-docs' AND (storage.foldername(name))[1] = auth.uid()::text);
