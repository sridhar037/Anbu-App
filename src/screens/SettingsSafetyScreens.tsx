import React, { useCallback, useEffect, useState } from 'react';
import {
  BadgeCheck,
  Bell,
  Camera,
  ChevronRight,
  Crown,
  Download,
  Eye,
  Flag,
  Globe,
  HelpCircle,
  HeartHandshake,
  Languages,
  Lock,
  LogOut,
  PhoneCall,
  Shield,
  Sliders,
  Sparkles,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useAnbu } from '../context/AnbuContext.tsx';
import { AppLang } from '../lib/constants.ts';
import { formatLanguageWithScript, UI_INTERFACE_LANGUAGES } from '../lib/indianLanguages.ts';
import { PWAInstallButton } from '../components/PWAInstallButton.tsx';
import {
  Button,
  Card,
  CompatibilityRing,
  Input,
  SafeImage,
  Textarea,
  ToggleSwitch,
} from '../components/ui/Primitives.tsx';

export const ProfileSettingsScreen: React.FC = () => {
  const {
    me,
    setScreen,
    apiFetch,
    refreshMe,
    darkMode,
    toggleDarkMode,
    lang,
    saveLanguagePreferences,
    logout,
    toast,
    tr,
  } = useAnbu();
  const [saving, setSaving] = useState(false);

  const toggleProfileFlag = async (key: 'pauseMode' | 'invisibleMode', val: boolean) => {
    setSaving(true);
    try {
      await apiFetch('/api/me/profile', {
        method: 'PUT',
        body: JSON.stringify({ [key]: val }),
      });
      await refreshMe();
      toast(val ? 'Mode enabled.' : 'Mode disabled.', 'success');
    } catch {
      toast('Could not update visibility mode.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleInterfaceLangChange = async (nextLang: AppLang) => {
    try {
      await saveLanguagePreferences({ interfaceLanguage: nextLang });
      toast('App interface language updated (mother tongue & matchmaking preferences unchanged).', 'success');
    } catch {
      toast('Interface language updated locally.', 'info');
    }
  };

  const currentMotherTongue = me?.profile?.motherTongue || me?.profile?.preferredLanguage || 'Tamil';
  const currentPreferredLangs = me?.preferences?.preferredLanguages?.join(', ') || currentMotherTongue;

  const navRows = [
    {
      icon: Globe,
      label: 'ANBU Native Connect — Mother Tongue & Matching Languages',
      sub: `${formatLanguageWithScript(currentMotherTongue)} · Matching: ${currentPreferredLangs}`,
      to: 'language' as const,
    },
    { icon: UserCheck, label: 'Edit Profile, Bio & Voice Intro', sub: 'Name, cultural roots, AI bio, 20s voice', to: 'profile_create' as const },
    { icon: HeartHandshake, label: 'Connection Purpose & Gender Identity', sub: `${me?.profile?.connectionPurposes?.length || 0} purposes · ${me?.profile?.genderIdentity || 'Private'}`, to: 'connection_purpose' as const },
    { icon: UserCheck, label: 'Update Gender Identity & Privacy', sub: me?.profile?.showGenderIdentity ? `Visible (${me?.profile?.genderIdentity})` : 'Private · Used only for mutual matching', to: 'gender_identity' as const },
    { icon: Sliders, label: 'Advanced Search & Location Preferences', sub: `${me?.preferences?.preferredGenders?.[0] || 'Everyone'} · ${me?.preferences?.minAge || 21}–${me?.preferences?.maxAge || 36} yrs · ${me?.profile?.state || 'Tamil Nadu'}`, to: 'search_preferences' as const },
    { icon: Camera, label: 'Manage Profile Photos (3–6)', sub: `${me?.photos?.length || 0} photos uploaded`, to: 'photo_upload' as const },
    { icon: Sliders, label: 'Relationship & Discovery Preferences', sub: 'Cities, age range, intentions', to: 'preferences' as const },
    { icon: HeartHandshake, label: 'மனசு Match — 10-Question Quiz', sub: `${me?.personalityAnswers?.length || 0}/10 answered`, to: 'personality_quiz' as const },
    { icon: Crown, label: 'ANBU Membership & Billing', sub: `Current tier: ${(me?.subscription?.tier || 'free').toUpperCase()}`, to: 'premium_pricing' as const },
    { icon: Lock, label: 'Privacy, DPDP Consents & Data Export', sub: 'Read receipts, AI consent, wellbeing, delete account', to: 'privacy_safety' as const },
    { icon: BadgeCheck, label: 'Optional Profile Verification', sub: me?.user?.isVerified ? 'Verified badge active' : 'Submit selfie/age verification', to: 'verification' as const },
    { icon: Flag, label: 'Report, Block & Emergency Safety', sub: 'Always free for every member', to: 'report_block' as const },
    { icon: HelpCircle, label: tr('help_title'), sub: 'Multilingual FAQ, policies & support desk', to: 'help_support' as const },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-8">
      {/* Profile Hero Summary */}
      <Card className="flex flex-wrap items-center justify-between gap-6 p-6">
        <div className="flex items-center gap-4">
          <SafeImage
            src={me?.photos?.[0]?.url}
            alt={me?.profile?.displayName || 'Your profile'}
            className="h-20 w-20 rounded-2xl"
            fallbackLabel={me?.profile?.displayName?.slice(0, 2) || 'AN'}
          />
          <div>
            <h1 className="font-display text-2xl font-semibold text-[#381B45] dark:text-[#FFF9F7]">
              {me?.profile?.displayName || 'ANBU Member'}
            </h1>
            <p className="text-xs text-[#6B5478] dark:text-[#B59EC2]">
              {me?.profile?.city || 'Chennai'} · {me?.profile?.relationshipIntention} ·{' '}
              {(me?.subscription?.tier || 'free').toUpperCase()}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <PWAInstallButton compact />
              {me?.user?.role === 'admin' && (
                <Button variant="gold" size="sm" onClick={() => setScreen('admin')}>
                  <Shield className="h-3.5 w-3.5" />
                  <span>Open Admin Dashboard</span>
                </Button>
              )}
            </div>
          </div>
        </div>
        <CompatibilityRing score={me?.profile?.completenessScore || 25} size={76} label="Complete" />
      </Card>

      {/* Navigation Rows */}
      <Card className="divide-y divide-[#381B45]/10 p-2 dark:divide-white/10">
        {navRows.map((row) => {
          const Icon = row.icon;
          return (
            <button
              key={row.to}
              type="button"
              onClick={() => setScreen(row.to)}
              className="flex min-h-[60px] w-full items-center justify-between gap-4 rounded-2xl px-4 py-3 text-left transition-colors hover:bg-[#381B45]/5 dark:hover:bg-white/6 cursor-pointer"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#381B45]/8 text-[#381B45] dark:bg-[#FF647C]/15 dark:text-[#FF647C]">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#23102B] dark:text-[#FFF9F7]">{row.label}</p>
                  <p className="text-xs text-[#6B5478] dark:text-[#B59EC2]">{row.sub}</p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#7E678A]" />
            </button>
          );
        })}
      </Card>

      {/* Quick Wellbeing, Visibility, Theme & Language */}
      <Card className="divide-y divide-[#381B45]/10 dark:divide-white/10">
        <ToggleSwitch
          checked={Boolean(me?.profile?.pauseMode)}
          onChange={(v) => toggleProfileFlag('pauseMode', v)}
          disabled={saving}
          label="Pause Dating Mode"
          description="Temporarily hide your profile from Discover while keeping your existing matches and chats."
        />
        <ToggleSwitch
          checked={Boolean(me?.profile?.invisibleMode)}
          onChange={(v) => toggleProfileFlag('invisibleMode', v)}
          disabled={saving}
          label="Invisible Mode"
          description="Browse calmly without appearing in public discovery feeds."
        />
        <ToggleSwitch
          checked={darkMode}
          onChange={toggleDarkMode}
          label="Midnight Purple Dark Mode"
          description="Comfortable low-light palette with WCAG AA contrast."
        />
        <div className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div>
            <p className="flex items-center gap-1.5 text-sm font-medium text-[#23102B] dark:text-[#F8EFFB]">
              <Languages className="h-4 w-4 text-[#FF647C]" />
              <span>{tr('lang_interface_label')}</span>
            </p>
            <p className="text-xs text-[#6B5478] dark:text-[#B59EC2]">
              Translate app menus across all 22 scheduled Indian languages without changing your mother tongue or
              matchmaking preferences.
            </p>
          </div>
          <select
            aria-label="App interface language"
            value={lang}
            onChange={(e) => handleInterfaceLangChange(e.target.value as AppLang)}
            className="min-h-[42px] rounded-xl border border-[#381B45]/20 bg-[#FFF9F7] px-3 text-xs font-medium text-[#381B45] focus:border-[#FF647C] focus:outline-none dark:border-white/15 dark:bg-[#14091B] dark:text-[#FFF9F7]"
          >
            {UI_INTERFACE_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.nativeName} ({l.englishName})
              </option>
            ))}
          </select>
        </div>
      </Card>

      {/* Recent Notifications */}
      {me?.notifications && me.notifications.length > 0 && (
        <Card className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#381B45] dark:text-[#E9B96E]">
            <Bell className="h-4 w-4" />
            <span>{tr('notifications_title')}</span>
          </div>
          <div className="space-y-2">
            {me.notifications.slice(0, 4).map((n) => (
              <div key={n.id} className="rounded-xl bg-[#381B45]/4 p-3 text-xs dark:bg-white/6">
                <p className="font-semibold text-[#23102B] dark:text-[#FFF9F7]">{n.title}</p>
                <p className="mt-0.5 text-[#5E476B] dark:text-[#C5B2D1]">{n.body}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="flex justify-end">
        <Button variant="outline" onClick={logout}>
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </Button>
      </div>
    </div>
  );
};

export const PrivacySafetyScreen: React.FC = () => {
  const { me, apiFetch, refreshMe, logout, setScreen, toast } = useAnbu();
  const priv = me?.privacy;
  const aiConsent = me?.consents?.find((c) => c.consentType === 'ai_processing')?.granted !== false;
  const [confirmDelete, setConfirmDelete] = useState(false);

  const updatePrivacy = async (patch: Record<string, unknown>) => {
    try {
      await apiFetch('/api/me/privacy', { method: 'PUT', body: JSON.stringify(patch) });
      await refreshMe();
      toast('Privacy setting updated.', 'success');
    } catch (error: unknown) {
      toast(error instanceof Error ? error.message : 'Unable to update privacy setting.', 'error');
    }
  };

  const updateConsent = async (consentType: string, granted: boolean) => {
    try {
      await apiFetch('/api/me/consents', { method: 'PUT', body: JSON.stringify({ consentType, granted }) });
      await refreshMe();
      toast('Consent preference saved.', 'success');
    } catch {
      toast('Could not save consent.', 'error');
    }
  };

  const handleExport = async () => {
    try {
      const data = await apiFetch('/api/account/export');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `anbu-dpdp-data-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast('Personal data exported cleanly (JSON).', 'success');
    } catch {
      toast('Unable to export account data.', 'error');
    }
  };

  const handleDeleteAccount = async () => {
    try {
      await apiFetch('/api/account/delete', { method: 'DELETE' });
      toast('Your ANBU account and associated records have been deleted.', 'info');
      await logout();
    } catch {
      toast('Could not delete account.', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-8">
      <Button variant="ghost" onClick={() => setScreen('profile_settings')}>
        ← Back to Profile
      </Button>

      <div>
        <h1 className="font-display text-2xl font-semibold text-[#381B45] dark:text-[#FFF9F7] sm:text-3xl">
          Privacy, Safety & DPDP Controls
        </h1>
        <p className="mt-1 text-sm text-[#5E476B] dark:text-[#C5B2D1]">
          You control what other members see, whether AI assists your profile, and how your data is retained.
        </p>
      </div>

      {/* Profile Privacy Preview */}
      <Card className="space-y-2 bg-[#381B45]/4 dark:bg-white/6">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#381B45] dark:text-[#E9B96E]">
          <Eye className="h-4 w-4" />
          <span>Profile Privacy Preview (What Other Members See)</span>
        </div>
        <p className="text-xs text-[#4A3654] dark:text-[#D5C3DE]">
          <strong>Visible:</strong> {me?.profile?.displayName} · {me?.profile?.city} (approx distance only) ·{' '}
          {me?.profile?.relationshipIntention}
        </p>
        <p className="text-xs text-[#6B5478] dark:text-[#B59EC2]">
          <strong>Strictly Hidden from All Members:</strong> Your email ({me?.user?.email}), exact birth date, phone
          number, exact GPS coordinates, and private chat history.
        </p>
      </Card>

      <Card className="divide-y divide-[#381B45]/10 dark:divide-white/10">
        <ToggleSwitch
          checked={aiConsent}
          onChange={(v) => updateConsent('ai_processing', v)}
          label="Consent for AnbuMatch AI™ & Icebreaker AI"
          description="Allows Gemini API to generate icebreakers and bio drafts strictly from your shared profile fields—never from private chats."
        />
        <ToggleSwitch
          checked={priv?.readReceipts !== false}
          onChange={(v) => updatePrivacy({ readReceipts: v })}
          label="Read Receipts in Chat"
          description="Show when you have read messages from your mutual matches."
        />
        <ToggleSwitch
          checked={Boolean(priv?.showOnlineStatus)}
          onChange={(v) => updatePrivacy({ showOnlineStatus: v })}
          label="Voluntary Online Status"
          description="Off by default. Enable only if you want matches to see when you are currently active."
        />
        <ToggleSwitch
          checked={Boolean(priv?.incognitoDiscovery)}
          onChange={(v) => updatePrivacy({ incognitoDiscovery: v })}
          label="Incognito Discovery (ANBU Gold)"
          description="Only people you like first can view your profile."
        />
        <ToggleSwitch
          checked={Boolean(priv?.highContrastMode)}
          onChange={(v) => updatePrivacy({ highContrastMode: v })}
          label="Accessibility: Enhanced Contrast"
          description="Increases text legibility and control outlines."
        />
        <div className="py-3">
          <p className="text-sm font-medium text-[#23102B] dark:text-[#F8EFFB]">
            Digital Wellbeing Daily Reminder: <strong className="tabular-nums">{priv?.digitalWellbeingMinutes || 30} min</strong>
          </p>
          <p className="text-xs text-[#6B5478] dark:text-[#B59EC2]">
            Gentle mindful dating check-in so ANBU stays healthy and unhurried.
          </p>
          <input
            type="range"
            min={15}
            max={120}
            step={15}
            value={priv?.digitalWellbeingMinutes || 30}
            onChange={(e) => updatePrivacy({ digitalWellbeingMinutes: Number(e.target.value) })}
            className="mt-2 w-full max-w-xs accent-[#FF647C]"
          />
        </div>
      </Card>

      {/* DPDP Data Export & Account Deletion */}
      <Card className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-[#381B45] dark:text-[#FFF9F7]">
          Your Data Rights (India DPDP Framework)
        </h2>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={handleExport}>
            <Download className="h-4 w-4" />
            <span>Export My Personal Data (JSON)</span>
          </Button>
          {!confirmDelete ? (
            <Button variant="danger" onClick={() => setConfirmDelete(true)}>
              <Trash2 className="h-4 w-4" />
              <span>Delete Account Permanently</span>
            </Button>
          ) : (
            <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-rose-50 p-3 dark:bg-rose-950/40">
              <span className="text-xs font-medium text-rose-700 dark:text-rose-200">
                This permanently erases your profile, matches, and messages. Continue?
              </span>
              <Button variant="danger" size="sm" onClick={handleDeleteAccount}>
                Yes, Delete Forever
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
                Cancel
              </Button>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};

export const VerificationScreen: React.FC = () => {
  const { me, apiFetch, refreshMe, setScreen, toast } = useAnbu();
  const [method, setMethod] = useState<'selfie_liveness' | 'age_id_check'>('selfie_liveness');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch('/api/verification/submit', {
        method: 'POST',
        body: JSON.stringify({ method, notes }),
      });
      await refreshMe();
      toast('Verification request submitted to our human moderation queue.', 'success');
    } catch (error: unknown) {
      toast(error instanceof Error ? error.message : 'Unable to submit verification.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-8">
      <Button variant="ghost" onClick={() => setScreen('profile_settings')}>
        ← Back to Profile
      </Button>

      <Card className="space-y-5 p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <BadgeCheck className="h-7 w-7 text-[#E9B96E]" />
          <div>
            <h1 className="font-display text-2xl font-semibold text-[#381B45] dark:text-[#FFF9F7]">
              Optional Profile Verification
            </h1>
            <p className="text-xs text-[#6B5478] dark:text-[#B59EC2]">
              Status:{' '}
              <strong>
                {me?.user?.isVerified ? 'Verified' : me?.verification?.status || 'Not submitted yet'}
              </strong>
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-[#E9B96E]/15 p-4 text-xs leading-relaxed text-[#381B45] dark:text-[#F8EFFB]">
          <strong>Important Safety Notice:</strong> A verification badge confirms a liveness or risk-based age check was
          completed at the time of review. It <strong>never guarantees</strong> that a person is safe—always follow
          public meeting practices and trust your instincts. Identity documents are never shown to other users.
        </div>

        {!me?.user?.isVerified && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  { id: 'selfie_liveness', title: 'Selfie Liveness Check', desc: 'Compare a quick pose against your profile photos.' },
                  { id: 'age_id_check', title: 'Risk-Based 18+ Age Check', desc: 'Confirm adult eligibility with minimal data retention.' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMethod(opt.id)}
                  className={`rounded-2xl border p-4 text-left cursor-pointer ${
                    method === opt.id
                      ? 'border-[#FF647C] bg-[#FF647C]/10'
                      : 'border-[#381B45]/15 dark:border-white/15'
                  }`}
                >
                  <p className="text-sm font-semibold">{opt.title}</p>
                  <p className="mt-1 text-xs text-[#6B5478] dark:text-[#B59EC2]">{opt.desc}</p>
                </button>
              ))}
            </div>

            <div>
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">
                Optional Reviewer Note
              </label>
              <Input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Completed live photo pose matching primary profile photo"
                className="mt-1"
              />
            </div>

            <Button type="submit" variant="primary" size="lg" disabled={submitting} className="w-full">
              {submitting ? 'Submitting...' : 'Submit for Moderation Review'}
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
};

export const ReportBlockScreen: React.FC = () => {
  const { reportTarget, setReportTarget, apiFetch, setScreen, toast } = useAnbu();
  const [category, setCategory] = useState<'harassment' | 'scam' | 'impersonation' | 'underage' | 'inappropriate'>(
    'harassment'
  );
  const [details, setDetails] = useState('');
  const [alsoBlock, setAlsoBlock] = useState(true);
  const [blockedList, setBlockedList] = useState<Array<{ blockedId: number; displayName: string; city: string; reason: string | null }>>([]);
  const [submitting, setSubmitting] = useState(false);

  const loadBlocks = useCallback(async () => {
    try {
      const res = await apiFetch<{ blocks: typeof blockedList }>('/api/safety/blocks');
      setBlockedList(res.blocks || []);
    } catch {
      // ignore
    }
  }, [apiFetch]);

  useEffect(() => {
    loadBlocks();
  }, [loadBlocks]);

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget) {
      toast('Open Report from any profile or chat header to select the member.', 'info');
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch('/api/safety/report', {
        method: 'POST',
        body: JSON.stringify({
          reportedUserId: reportTarget.userId,
          category,
          details,
          alsoBlock,
        }),
      });
      toast('Report submitted to our human safety queue. Thank you for protecting ANBU.', 'success');
      setDetails('');
      setReportTarget(null);
      await loadBlocks();
    } catch (error: unknown) {
      toast(error instanceof Error ? error.message : 'Unable to submit report.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnblock = async (targetId: number) => {
    try {
      await apiFetch(`/api/safety/block/${targetId}`, { method: 'DELETE' });
      toast('Member unblocked.', 'info');
      await loadBlocks();
    } catch {
      toast('Could not unblock.', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-8">
      <Button variant="ghost" onClick={() => setScreen('profile_settings')}>
        ← Back
      </Button>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="space-y-4">
          <h1 className="font-display text-xl font-semibold text-[#381B45] dark:text-[#FFF9F7]">
            Report & Block (Always Free)
          </h1>
          {reportTarget ? (
            <p className="text-xs text-[#FF647C]">
              Reporting member: <strong>{reportTarget.name}</strong>
            </p>
          ) : (
            <p className="text-xs text-[#6B5478] dark:text-[#B59EC2]">
              Tap the Flag icon on any Discover card or Chat window to report a specific account immediately.
            </p>
          )}

          <form onSubmit={handleReport} className="space-y-4">
            <div>
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Reason</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as typeof category)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#381B45]/15 bg-[#FFF9F7] px-3 text-sm dark:border-white/15 dark:bg-[#14091B]"
              >
                <option value="harassment">Harassment or Abusive Language</option>
                <option value="scam">Financial Scam / Catfishing</option>
                <option value="impersonation">Fake Profile / Impersonation</option>
                <option value="underage">Suspected Underage Account (&lt;18)</option>
                <option value="inappropriate">Inappropriate Content</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">What happened?</label>
              <Textarea
                rows={3}
                required
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Share clear details so our moderation team can act quickly..."
                className="mt-1"
              />
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={alsoBlock}
                onChange={(e) => setAlsoBlock(e.target.checked)}
                className="h-4 w-4 accent-[#FF647C]"
              />
              <span>Also block this person immediately across Discover and Messages</span>
            </label>
            <Button type="submit" variant="danger" disabled={submitting || !reportTarget} className="w-full">
              {submitting ? 'Submitting Report...' : 'Submit Safety Report'}
            </Button>
          </form>
        </Card>

        <div className="space-y-6">
          <Card className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#381B45] dark:text-[#E9B96E]">
              <PhoneCall className="h-4 w-4 text-[#FF647C]" />
              <span>Emergency Safety Guidance (India)</span>
            </div>
            <ul className="space-y-2 text-xs text-[#4A3654] dark:text-[#D5C3DE]">
              <li>• <strong>112</strong> — National Emergency Helpline (Police / Ambulance)</li>
              <li>• <strong>181</strong> — Women Helpline (24×7 Tamil Nadu & India)</li>
              <li>• <strong>1930</strong> — National Cyber Crime & Financial Fraud Helpline</li>
              <li>• Always meet first in bright, public daytime cafés and tell a trusted friend where you are going.</li>
              <li>• Never share OTPs, bank details, or private identity documents with any match.</li>
            </ul>
          </Card>

          <Card className="space-y-3">
            <h2 className="font-display text-base font-semibold text-[#381B45] dark:text-[#FFF9F7]">
              Blocked Accounts ({blockedList.length})
            </h2>
            {blockedList.length === 0 ? (
              <p className="text-xs text-[#6B5478]">You have not blocked anyone.</p>
            ) : (
              <div className="space-y-2">
                {blockedList.map((b) => (
                  <div
                    key={b.blockedId}
                    className="flex items-center justify-between rounded-xl border border-[#381B45]/10 px-3 py-2 text-xs dark:border-white/10"
                  >
                    <div>
                      <p className="font-semibold">{b.displayName}</p>
                      <p className="text-[#6B5478]">{b.city} · {b.reason || 'Blocked'}</p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => handleUnblock(b.blockedId)}>
                      Unblock
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};

export const HelpSupportScreen: React.FC = () => {
  const { apiFetch, setScreen, toast, tr } = useAnbu();
  type SupportCategory = 'general' | 'feedback' | 'query' | 'bug' | 'billing' | 'safety' | 'privacy_dpdp' | 'appeal';
  const [category, setCategory] = useState<SupportCategory>('general');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [tickets, setTickets] = useState<
    Array<{ id: number; subject: string; message?: string; status: string; category: string; createdAt: string }>
  >([]);
  const [lastSubmittedId, setLastSubmittedId] = useState<number | null>(null);
  const [sending, setSending] = useState(false);

  const SUPPORT_MODES: Array<{ id: SupportCategory; label: string; placeholderSubject: string; placeholderMsg: string }> = [
    {
      id: 'general',
      label: 'Customer Support',
      placeholderSubject: 'e.g., Need help with my ANBU account',
      placeholderMsg: 'Tell our Customer Support team how we can help you today...',
    },
    {
      id: 'feedback',
      label: 'Write Feedback',
      placeholderSubject: 'e.g., Suggestion to improve ANBU',
      placeholderMsg: 'Share your honest feedback, ideas, or features you would love to see...',
    },
    {
      id: 'query',
      label: 'Ask a Query',
      placeholderSubject: 'e.g., Question about matching or features',
      placeholderMsg: 'Write your question or query and our team will reply clearly...',
    },
    {
      id: 'billing',
      label: 'Payment & UPI Help',
      placeholderSubject: 'e.g., UPI / Razorpay plan activation check',
      placeholderMsg: 'Share your payment date, plan name, or transaction reference...',
    },
    {
      id: 'bug',
      label: 'Report a Bug',
      placeholderSubject: 'e.g., Issue on mobile screen',
      placeholderMsg: 'Describe what happened so our engineers can fix it quickly...',
    },
    {
      id: 'safety',
      label: 'Safety & Privacy',
      placeholderSubject: 'e.g., Privacy or DPDP request',
      placeholderMsg: 'Share any safety concern or data privacy request...',
    },
  ];

  const activeMode = SUPPORT_MODES.find((m) => m.id === category) || SUPPORT_MODES[0];

  const loadTickets = useCallback(async () => {
    try {
      const res = await apiFetch<{ tickets: typeof tickets }>('/api/support/tickets');
      setTickets(res.tickets || []);
    } catch {
      // ignore
    }
  }, [apiFetch]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setLastSubmittedId(null);
    try {
      const res = await apiFetch<{ ticket: { id: number } }>('/api/support/tickets', {
        method: 'POST',
        body: JSON.stringify({ category, subject, message }),
      });
      setSubject('');
      setMessage('');
      setLastSubmittedId(res.ticket?.id || null);
      toast('Message received! Our Customer Support team will respond shortly.', 'success');
      await loadTickets();
    } catch (error: unknown) {
      toast(error instanceof Error ? error.message : 'Unable to send your message right now.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" onClick={() => setScreen('profile_settings')}>
          ← Back to Profile & Settings
        </Button>
        <Button variant="outline" size="sm" onClick={() => setScreen('ai_chat')}>
          <Sparkles className="h-3.5 w-3.5 text-[#FF647C]" />
          <span>Instant Answers via ANBU AI Dost</span>
        </Button>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-[#FF647C]">
          ANBU Customer Care · Help · Feedback & Queries
        </p>
        <h1 className="mt-1 font-display text-2xl font-semibold text-[#381B45] dark:text-[#FFF9F7] sm:text-3xl">
          {tr('help_title')} & Customer Support
        </h1>
        <p className="mt-1 text-sm text-[#5E476B] dark:text-[#C5B2D1]">
          Send us a message, write feedback, or submit any query directly to the ANBU team.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Send Us a Message / Write Feedback / Queries Form */}
        <Card className="space-y-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#381B45] dark:text-[#FFF9F7]">
              Send Us a Message · Feedback · Queries
            </h2>
            <p className="mt-0.5 text-xs text-[#6B5478] dark:text-[#B59EC2]">
              Choose what you want to write about and submit directly to ANBU Support.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {SUPPORT_MODES.map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setCategory(mode.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  category === mode.id
                    ? 'bg-[#381B45] text-white dark:bg-[#FF647C]'
                    : 'border border-[#381B45]/15 bg-[#FFF9F7] text-[#4A3654] hover:border-[#FF647C] dark:border-white/15 dark:bg-[#14091B] dark:text-[#D5C3DE]'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          {lastSubmittedId && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900 dark:bg-emerald-950/35 dark:text-emerald-200">
              <strong>Thank you!</strong> Your message has been logged as Ticket <strong>#ANBU-{lastSubmittedId}</strong>.
            </div>
          )}

          <form onSubmit={handleCreateTicket} className="space-y-4">
            <div>
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SupportCategory)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#381B45]/15 bg-[#FFF9F7] px-3 text-sm dark:border-white/15 dark:bg-[#14091B]"
              >
                <option value="general">Customer Support / General Help</option>
                <option value="feedback">Write App Feedback & Suggestions</option>
                <option value="query">Ask a Query</option>
                <option value="billing">Subscription, UPI QR & Razorpay Payment Help</option>
                <option value="bug">Report a Technical Issue / Bug</option>
                <option value="safety">Safety & Community Concern</option>
                <option value="privacy_dpdp">DPDP Privacy Request</option>
                <option value="appeal">Account Suspension Appeal</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Subject</label>
              <Input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
                placeholder={activeMode.placeholderSubject}
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">
                Your Message / Feedback / Query
              </label>
              <Textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                placeholder={activeMode.placeholderMsg}
                className="mt-1"
              />
            </div>
            <Button type="submit" variant="primary" disabled={sending} className="w-full">
              {sending ? 'Sending Message...' : `Send ${activeMode.label}`}
            </Button>
          </form>
        </Card>

        <div className="space-y-5">
          {/* Quick Help & FAQs */}
          <Card className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#381B45] dark:text-[#E9B96E]">
              <HelpCircle className="h-4 w-4 text-[#FF647C]" />
              <span>Quick Help Guide</span>
            </div>
            <div className="space-y-2.5 text-xs leading-relaxed text-[#4A3654] dark:text-[#D5C3DE]">
              <div className="rounded-xl bg-[#381B45]/4 p-3 dark:bg-white/6">
                <p className="font-semibold text-[#23102B] dark:text-[#FFF9F7]">How do I change my app language?</p>
                <p className="mt-0.5">
                  Go to <strong>Profile & Settings → App Interface Language</strong> to change your app language anytime across all 22 Indian languages and English.
                </p>
              </div>
              <div className="rounded-xl bg-[#381B45]/4 p-3 dark:bg-white/6">
                <p className="font-semibold text-[#23102B] dark:text-[#FFF9F7]">Payment done but plan still pending?</p>
                <p className="mt-0.5">
                  Open <strong>Membership & Billing</strong> and tap <strong>Verify / Check Payment Status</strong>, or send your UPI reference here under Payment & UPI Help.
                </p>
              </div>
              <div className="rounded-xl bg-[#381B45]/4 p-3 dark:bg-white/6">
                <p className="font-semibold text-[#23102B] dark:text-[#FFF9F7]">Privacy & Safety Promise</p>
                <p className="mt-0.5">
                  Your private messages are never used to train AI models. Report & Block tools are always 100% free.
                </p>
              </div>
            </div>
          </Card>

          {/* Submitted Messages, Feedback & Queries */}
          <Card className="space-y-3">
            <h2 className="font-display text-base font-semibold text-[#381B45] dark:text-[#FFF9F7]">
              Your Sent Messages, Feedback & Queries ({tickets.length})
            </h2>
            {tickets.length === 0 ? (
              <p className="text-xs text-[#6B5478] dark:text-[#B59EC2]">
                You haven’t sent a message or feedback yet. Use the form to reach ANBU Support anytime.
              </p>
            ) : (
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {tickets.map((tk) => (
                  <div key={tk.id} className="rounded-xl border border-[#381B45]/10 p-3 text-xs dark:border-white/10">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#23102B] dark:text-[#FFF9F7]">
                        #ANBU-{tk.id} · {tk.subject}
                      </span>
                      <span className="rounded-lg bg-[#FF647C]/12 px-2 py-0.5 text-[10px] font-semibold capitalize text-[#FF647C]">
                        {tk.status}
                      </span>
                    </div>
                    {tk.message && (
                      <p className="mt-1 line-clamp-2 text-[11px] text-[#4A3654] dark:text-[#D5C3DE]">{tk.message}</p>
                    )}
                    <p className="mt-1 text-[10px] capitalize text-[#6B5478] dark:text-[#B59EC2]">
                      {tk.category.replace('_', ' ')} · {new Date(tk.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};
