import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Coffee,
  Filter,
  Flag,
  Globe,
  Heart,
  Info,
  Languages,
  Mic,
  Music,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { useAnbu } from '../context/AnbuContext.tsx';
import {
  CONNECTION_PURPOSES,
  INDIAN_STATES,
  RELATIONSHIP_INTENTIONS,
  TAMIL_CITIES,
} from '../lib/constants.ts';
import { formatLanguageWithScript, INDIAN_LANGUAGE_CATALOG } from '../lib/indianLanguages.ts';
import type { DiscoverCandidate } from '../types/anbu.ts';
import {
  Button,
  Card,
  CompatibilityRing,
  SafeImage,
  SheetModal,
  Textarea,
  ToggleSwitch,
} from '../components/ui/Primitives.tsx';

interface DiscoverResponse {
  dailySoulMatches: DiscoverCandidate[];
  profiles: DiscoverCandidate[];
  secondChance: Array<{ passId: number; userId: number; displayName: string; city: string; passedAt: string }>;
}

export const DiscoverScreen: React.FC = () => {
  const {
    me,
    apiFetch,
    setScreen,
    setSelectedCandidate,
    setReportTarget,
    saveLanguagePreferences,
    demoMode,
    setDemoMode,
    toast,
    tr,
  } = useAnbu();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<DiscoverResponse>({ dailySoulMatches: [], profiles: [], secondChance: [] });
  const [activeIndex, setActiveIndex] = useState(0);

  // Filters
  const [purposeFilter, setPurposeFilter] = useState<'everyone' | 'friendship' | 'dating' | 'partner'>('everyone');
  const [filterOpen, setFilterOpen] = useState(false);
  const [stateFilter, setStateFilter] = useState('All');
  const [cityFilter, setCityFilter] = useState('All');
  const [motherTongueFilter, setMotherTongueFilter] = useState('All');
  const [preferredLangFilter, setPreferredLangFilter] = useState('All');
  const [nativeOnlyFilter, setNativeOnlyFilter] = useState<boolean>(
    Boolean(me?.preferences?.nativeLanguageOnly)
  );
  const [sameLangPriority, setSameLangPriority] = useState<boolean>(
    me?.preferences?.sameLanguagePriority ?? true
  );
  const [crossStateFilter, setCrossStateFilter] = useState<boolean>(
    me?.preferences?.crossStateMatching ?? true
  );
  const [internationalFilter, setInternationalFilter] = useState<boolean>(
    Boolean(me?.preferences?.internationalMatching)
  );
  const [intentionFilter, setIntentionFilter] = useState('All');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [maxDistance, setMaxDistance] = useState(500);

  // Sync user's persisted language preference flags when `me` loads
  useEffect(() => {
    if (me?.preferences) {
      setNativeOnlyFilter(Boolean(me.preferences.nativeLanguageOnly));
      setSameLangPriority(me.preferences.sameLanguagePriority ?? true);
      setCrossStateFilter(me.preferences.crossStateMatching ?? true);
      setInternationalFilter(Boolean(me.preferences.internationalMatching));
    }
  }, [
    me?.preferences?.nativeLanguageOnly,
    me?.preferences?.sameLanguagePriority,
    me?.preferences?.crossStateMatching,
    me?.preferences?.internationalMatching,
  ]);

  // Secret Spark modal
  const [sparkModalOpen, setSparkModalOpen] = useState(false);
  const [sparkNote, setSparkNote] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  const loadDiscover = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        purpose: purposeFilter,
        state: stateFilter,
        city: cityFilter,
        motherTongue: motherTongueFilter,
        language: preferredLangFilter,
        nativeLanguageOnly: String(nativeOnlyFilter),
        sameLanguagePriority: String(sameLangPriority),
        intention: intentionFilter,
        verifiedOnly: String(verifiedOnly),
        maxDistance: String(maxDistance),
        includeDemo: String(demoMode),
      });
      const res = await apiFetch<DiscoverResponse>(`/api/discover?${params.toString()}`);
      setData(res);
      setActiveIndex(0);
    } catch (error: unknown) {
      toast(error instanceof Error ? error.message : 'Unable to load discovery profiles.', 'error');
    } finally {
      setLoading(false);
    }
  }, [
    apiFetch,
    purposeFilter,
    stateFilter,
    cityFilter,
    motherTongueFilter,
    preferredLangFilter,
    nativeOnlyFilter,
    sameLangPriority,
    intentionFilter,
    verifiedOnly,
    maxDistance,
    demoMode,
    toast,
  ]);

  useEffect(() => {
    loadDiscover();
  }, [loadDiscover]);

  const handleToggleNativeOnly = async (nextVal: boolean) => {
    setNativeOnlyFilter(nextVal);
    try {
      await saveLanguagePreferences({ nativeLanguageOnly: nextVal });
      toast(
        nextVal
          ? 'Showing only profiles who speak your preferred matching language.'
          : 'Ranking preferred-language speakers first, with broader compatible profiles included.',
        'info'
      );
    } catch {
      // query still runs immediately via state update
    }
  };

  const handleApplyFilterSheet = async () => {
    setFilterOpen(false);
    try {
      await saveLanguagePreferences({
        nativeLanguageOnly: nativeOnlyFilter,
        sameLanguagePriority: sameLangPriority,
        crossStateMatching: crossStateFilter,
        internationalMatching: internationalFilter,
      });
    } catch {
      // non-blocking
    }
    await loadDiscover();
  };

  const current = data.profiles[activeIndex] || null;
  const userMotherTongue = me?.profile?.motherTongue || me?.profile?.preferredLanguage || 'Tamil';
  const userPreferredLangs =
    me?.preferences?.preferredLanguages && me.preferences.preferredLanguages.length > 0
      ? me.preferences.preferredLanguages
      : [userMotherTongue];

  const handleLike = async (type: 'like' | 'super_spark' | 'secret_spark', note?: string) => {
    if (!current) return;
    setActionBusy(true);
    try {
      const res = await apiFetch<{ isMatch: boolean }>('/api/discover/like', {
        method: 'POST',
        body: JSON.stringify({
          targetUserId: current.userId,
          likeType: type,
          appreciationNote: note,
        }),
      });
      if (res.isMatch) {
        toast(`It’s a Mutual Anbu Match with ${current.displayName}!`, 'success');
      } else if (type === 'secret_spark') {
        toast('Secret Spark sent! Your name stays private until mutual interest.', 'success');
      } else {
        toast(`Interest sent to ${current.displayName}.`, 'info');
      }
      setSparkModalOpen(false);
      setSparkNote('');
      await loadDiscover();
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Could not send interest.';
      toast(msg, 'error');
      if (msg.toLowerCase().includes('upgrade') || msg.toLowerCase().includes('anbu plus')) {
        setScreen('premium_pricing');
      }
    } finally {
      setActionBusy(false);
    }
  };

  const handlePass = async () => {
    if (!current) return;
    setActionBusy(true);
    try {
      await apiFetch('/api/discover/pass', {
        method: 'POST',
        body: JSON.stringify({ targetUserId: current.userId }),
      });
      await loadDiscover();
    } catch {
      toast('Unable to skip right now.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handleRewind = async () => {
    setActionBusy(true);
    try {
      await apiFetch('/api/discover/rewind', { method: 'POST', body: JSON.stringify({}) });
      toast('Second Chance restored your last skipped profile.', 'success');
      await loadDiscover();
    } catch (error: unknown) {
      toast(error instanceof Error ? error.message : 'No skipped profile to restore.', 'info');
    } finally {
      setActionBusy(false);
    }
  };

  const resetAllFilters = () => {
    setPurposeFilter('everyone');
    setStateFilter('All');
    setCityFilter('All');
    setMotherTongueFilter('All');
    setPreferredLangFilter('All');
    setIntentionFilter('All');
    setVerifiedOnly(false);
    setNativeOnlyFilter(false);
    setSameLangPriority(true);
    setMaxDistance(500);
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#381B45] dark:text-[#FFF9F7] sm:text-3xl">
            {tr('discover_title')}
          </h1>
          <p className="mt-0.5 text-xs text-[#6B5478] dark:text-[#B59EC2]">
            ANBU Native Connect · Explicit language &amp; compatibility matching · Never infers language, caste, or religion
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setDemoMode(!demoMode)}
            className={`min-h-[40px] rounded-xl border px-3 text-xs font-medium transition-colors cursor-pointer ${
              demoMode
                ? 'border-[#E9B96E] bg-[#E9B96E]/20 text-[#381B45] dark:text-[#E9B96E]'
                : 'border-[#381B45]/15 text-[#6B5478] dark:border-white/15 dark:text-[#B59EC2]'
            }`}
          >
            {demoMode ? 'Demo Profiles: ON' : 'Demo Profiles: OFF'}
          </button>

          {data.secondChance.length > 0 && (
            <Button variant="outline" size="sm" disabled={actionBusy} onClick={handleRewind}>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Second Chance ({data.secondChance.length})</span>
            </Button>
          )}

          <Button variant="outline" size="sm" onClick={() => setScreen('search_preferences')}>
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>{tr('discover_preferences')}</span>
          </Button>

          <Button variant="outline" size="sm" onClick={() => setFilterOpen(true)}>
            <Filter className="h-3.5 w-3.5" />
            <span>{tr('discover_filters')}</span>
          </Button>
        </div>
      </div>

      {/* ANBU NATIVE CONNECT ❤️ Bar */}
      <Card className="flex flex-col gap-3 border-[#FF647C]/25 bg-gradient-to-r from-[#381B45]/[0.04] via-[#FF647C]/[0.05] to-[#E9B96E]/[0.08] p-4 dark:border-[#FF647C]/30 dark:from-white/5 dark:to-[#FF647C]/10 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#FF647C]">
              <Heart className="h-3.5 w-3.5 fill-current" />
              <span>{tr('discover_native_connect')}</span>
            </span>
            <span className="text-xs text-[#6B5478] dark:text-[#B59EC2]">·</span>
            <span className="text-xs font-semibold text-[#381B45] dark:text-[#FFF9F7]">
              {tr('profile_mother_tongue')}: {formatLanguageWithScript(userMotherTongue)}
            </span>
          </div>
          <p className="text-xs text-[#5E476B] dark:text-[#C5B2D1]">
            Prioritizing speakers of <strong>{userPreferredLangs.join(', ')}</strong> across India
            {internationalFilter ? ' & global diaspora' : ''}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-[#381B45] dark:text-[#F8EFFB]">
            <input
              type="checkbox"
              checked={nativeOnlyFilter}
              onChange={(e) => handleToggleNativeOnly(e.target.checked)}
              className="h-4 w-4 accent-[#FF647C]"
            />
            <span>{tr('discover_native_only_toggle')}</span>
          </label>
          <Button variant="outline" size="sm" onClick={() => setScreen('language')}>
            <Languages className="h-3.5 w-3.5 text-[#FF647C]" />
            <span>Change Languages</span>
          </Button>
        </div>
      </Card>

      {/* Top Purpose Filter Bar */}
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Connection purpose filter">
        {(
          [
            { id: 'friendship', label: 'Friendship' },
            { id: 'dating', label: 'Dating' },
            { id: 'partner', label: 'Life Partner' },
            { id: 'everyone', label: 'Everyone' },
          ] as const
        ).map((item) => {
          const active = purposeFilter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setPurposeFilter(item.id)}
              className={`min-h-[40px] rounded-xl px-4 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#381B45] text-[#FFF9F7] shadow-sm dark:bg-[#FF2D8D] dark:text-white'
                  : 'border border-[#381B45]/15 bg-white text-[#4A3654] hover:border-[#381B45]/35 dark:border-white/15 dark:bg-[#1F1029] dark:text-[#D5C3DE]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Daily Soul Match (Curated Top 3) */}
      {!loading && data.dailySoulMatches.length > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#381B45] dark:text-[#E9B96E]">
              Daily Soul Matches · Native Language Priority
            </h2>
            <button
              type="button"
              onClick={() => setScreen('personality_quiz')}
              className="text-xs font-medium text-[#FF647C] hover:underline cursor-pointer"
            >
              Refine மனசு Match →
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {data.dailySoulMatches.map((cand, idx) => (
              <button
                key={cand.userId}
                type="button"
                onClick={() => {
                  setSelectedCandidate(cand);
                  setScreen('compatibility_detail');
                }}
                className="flex items-center gap-3.5 rounded-2xl border border-[#381B45]/10 bg-white p-3 text-left transition-all hover:border-[#FF647C]/50 dark:border-white/10 dark:bg-[#1F1029] cursor-pointer"
              >
                <SafeImage
                  src={cand.photos[0]}
                  alt={cand.displayName}
                  className="h-16 w-16 shrink-0 rounded-2xl"
                  fallbackLabel={cand.displayName.slice(0, 2)}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-[#23102B] dark:text-[#FFF9F7]">
                      {cand.displayName}, {cand.age}
                    </p>
                    <span className="font-display text-sm font-bold tabular-nums text-[#FF647C]">
                      {cand.compatibility.overallScore}%
                    </span>
                  </div>
                  <p className="truncate text-xs text-[#6B5478] dark:text-[#B59EC2]">
                    {cand.city}
                    {cand.state ? `, ${cand.state}` : ''} · {formatLanguageWithScript(cand.motherTongue || cand.preferredLanguage)}
                  </p>
                  <p className="mt-1 truncate text-[11px] text-[#4A3654] dark:text-[#D5C3DE]">
                    {cand.compatibility.explanations[0] || `Curated pick #${idx + 1}`}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Main Discover Profile Stage */}
      {loading ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="h-[480px] animate-pulse rounded-3xl bg-[#381B45]/10 dark:bg-white/10 lg:col-span-5" />
          <div className="h-[480px] animate-pulse rounded-3xl bg-[#381B45]/8 dark:bg-white/8 lg:col-span-7" />
        </div>
      ) : !current ? (
        <Card className="py-16 text-center">
          <Sparkles className="mx-auto h-10 w-10 text-[#E9B96E]" />
          <h2 className="mt-4 font-display text-xl font-semibold text-[#381B45] dark:text-[#FFF9F7]">
            {tr('discover_empty_title')}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#5E476B] dark:text-[#C5B2D1]">
            {nativeOnlyFilter
              ? 'Strict preferred-language-only mode is ON. Turn it off to see broader compatible profiles ranked after your preferred language, or adjust state and city filters.'
              : 'Adjust your language, state, or city filters, restore a skipped profile with Second Chance, or explore Cultural Moments.'}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button variant="outline" onClick={resetAllFilters}>
              Reset Filters
            </Button>
            {data.secondChance.length > 0 && (
              <Button variant="secondary" onClick={handleRewind}>
                Use Second Chance
              </Button>
            )}
            <Button variant="primary" onClick={() => setScreen('language')}>
              Edit Language Preferences
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid items-stretch gap-6 lg:grid-cols-12">
          {/* Portrait Column */}
          <div className="lg:col-span-5">
            <div className="relative h-[460px] overflow-hidden rounded-3xl shadow-lg lg:h-full lg:min-h-[540px]">
              <SafeImage
                src={current.photos[0]}
                alt={current.displayName}
                className="h-full w-full"
                fallbackLabel={current.displayName}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1A0B24]/90 via-[#1A0B24]/25 to-transparent" />

              {current.isDemo && (
                <div className="absolute left-4 top-4 rounded-lg bg-black/55 px-2.5 py-1 text-[11px] font-medium text-[#E9B96E] backdrop-blur-sm">
                  Sample Demo Profile
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setReportTarget({ userId: current.userId, name: current.displayName });
                  setScreen('report_block');
                }}
                aria-label="Report or block profile"
                className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm hover:bg-rose-600 cursor-pointer"
              >
                <Flag className="h-4 w-4" />
              </button>

              <div className="absolute inset-x-0 bottom-0 p-6 text-[#FFF9F7]">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-2xl font-semibold sm:text-3xl">
                        {current.displayName}, {current.age}
                      </h2>
                      {current.isVerified && (
                        <CheckCircle2 className="h-5 w-5 text-[#E9B96E]" aria-label="Verified profile badge" />
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#F5E6F7]/90">
                      {current.city}
                      {current.state && current.state !== current.city ? `, ${current.state}` : ''} ·{' '}
                      {current.approxDistanceLabel}
                      {current.profession ? ` · ${current.profession}` : ''}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCandidate(current);
                      setScreen('compatibility_detail');
                    }}
                    className="flex flex-col items-center rounded-2xl bg-white/15 px-3 py-2 text-center backdrop-blur-md hover:bg-white/25 cursor-pointer"
                  >
                    <span className="font-display text-xl font-bold tabular-nums text-[#E9B96E]">
                      {current.compatibility.overallScore}%
                    </span>
                    <span className="text-[10px] text-white/90">AnbuMatch</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Rich Compatibility, Native Language & Culture Story Column */}
          <Card className="flex flex-col justify-between p-6 lg:col-span-7">
            <div className="space-y-5">
              {/* Public Language Connection & Native Profile Summary */}
              <div className="rounded-2xl border border-[#381B45]/10 bg-[#381B45]/[0.03] p-4 dark:border-white/10 dark:bg-white/[0.04]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#381B45] dark:text-[#E9B96E]">
                    <Globe className="h-4 w-4 text-[#FF647C]" />
                    <span>
                      {tr('profile_mother_tongue')}:{' '}
                      <strong>{formatLanguageWithScript(current.motherTongue || current.preferredLanguage)}</strong>
                    </span>
                  </div>
                  {(current.languageConnection || current.compatibility.languageConnection) && (
                    <span className="text-xs font-semibold text-[#FF647C]">
                      {tr('profile_language_connection')}:{' '}
                      {current.languageConnection || current.compatibility.languageConnection}
                    </span>
                  )}
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5E476B] dark:text-[#C5B2D1]">
                  <span>
                    <strong className="text-[#381B45] dark:text-[#F8EFFB]">{tr('profile_speaks')}:</strong>{' '}
                    {(current.languagesSpoken && current.languagesSpoken.length > 0
                      ? current.languagesSpoken
                      : [current.motherTongue || current.preferredLanguage || 'Tamil', 'English']
                    ).join(', ')}
                  </span>
                  <span>
                    <strong className="text-[#381B45] dark:text-[#F8EFFB]">{tr('profile_looking_for')}:</strong>{' '}
                    {(current.connectionPurposes || [])
                      .map((pid) => CONNECTION_PURPOSES.find((p) => p.id === pid)?.titleEn || pid)
                      .join(', ') || current.relationshipIntention}
                  </span>
                </div>
              </div>

              {/* Quiet Unboxed Metadata */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B5478] dark:text-[#B59EC2]">
                <span className="font-semibold text-[#381B45] dark:text-[#E9B96E]">
                  {current.connectionCategory === 'friendship'
                    ? 'Friendship & Social Match'
                    : current.connectionCategory === 'romantic'
                    ? 'Romantic / Life Partner Match'
                    : 'Friendship & Romantic Compatible'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{current.relationshipIntention}</span>
                {current.nativeDistrict && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Roots: {current.nativeDistrict}</span>
                  </>
                )}
                {current.education && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{current.education}</span>
                  </>
                )}
              </div>

              <div>
                <p className="text-sm leading-relaxed text-[#23102B] dark:text-[#F8EFFB]">{current.bio}</p>
              </div>

              {/* Voice Vibe (shown only with explicit consent) */}
              {current.voiceConsent && current.voiceTranscript && (
                <div className="rounded-2xl bg-[#381B45]/5 p-4 dark:bg-white/6">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#381B45] dark:text-[#E9B96E]">
                    <Mic className="h-4 w-4 text-[#FF647C]" />
                    <span>Voice Vibe Introduction (Consent Approved)</span>
                  </div>
                  <p className="mt-1.5 text-xs italic leading-relaxed text-[#4A3654] dark:text-[#D5C3DE]">
                    “{current.voiceTranscript}”
                  </p>
                  {current.voiceIntroUrl && (
                    <audio controls src={current.voiceIntroUrl} className="mt-2 h-9 w-full max-w-xs" />
                  )}
                </div>
              )}

              {/* Shared Interests & Compatibility Explanation */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#381B45]/10 p-3.5 dark:border-white/10">
                  <p className="text-xs font-semibold text-[#381B45] dark:text-[#E9B96E]">
                    Interests &amp; Culture
                  </p>
                  <p className="mt-1.5 text-xs text-[#5E476B] dark:text-[#C5B2D1]">
                    {current.interests.map((i) => i.labelEn).join(' · ')}
                  </p>
                  {current.festivalPrompt && (
                    <p className="tamil-text mt-2 text-xs text-[#381B45] dark:text-[#F8EFFB]">
                      “{current.festivalPrompt}”
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-[#381B45]/10 p-3.5 dark:border-white/10">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-[#381B45] dark:text-[#E9B96E]">
                      Compatibility Explanation
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCandidate(current);
                        setScreen('compatibility_detail');
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#FF647C] hover:underline cursor-pointer"
                    >
                      <Info className="h-3 w-3" />
                      Full Breakdown
                    </button>
                  </div>
                  <ul className="mt-1.5 space-y-1 text-xs text-[#5E476B] dark:text-[#C5B2D1]">
                    {current.compatibility.explanations.slice(0, 3).map((ex, i) => (
                      <li key={i}>• {ex}</li>
                    ))}
                  </ul>
                  {current.playlistUrl && (
                    <a
                      href={current.playlistUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-[#381B45] underline dark:text-[#E9B96E]"
                    >
                      <Music className="h-3 w-3" />
                      Shared Playlist
                    </a>
                  )}
                </div>
              </div>
            </div>

            {/* Ergonomic Thumb-Zone Action Controls */}
            <div className="mt-6 border-t border-[#381B45]/10 pt-5 dark:border-white/10">
              <div className="grid grid-cols-4 gap-2.5">
                <Button variant="outline" disabled={actionBusy} onClick={handlePass} className="flex-col py-2.5">
                  <X className="h-5 w-5" />
                  <span className="text-[11px]">Skip</span>
                </Button>
                <Button
                  variant="outline"
                  disabled={actionBusy}
                  onClick={() => setSparkModalOpen(true)}
                  className="flex-col py-2.5"
                >
                  <Send className="h-4 w-4 text-[#E9B96E]" />
                  <span className="text-[11px]">Secret Spark</span>
                </Button>
                <Button
                  variant="gold"
                  disabled={actionBusy}
                  onClick={() => handleLike('super_spark')}
                  className="flex-col py-2.5"
                >
                  <Star className="h-4 w-4" />
                  <span className="text-[11px]">Super Spark</span>
                </Button>
                <Button
                  variant="secondary"
                  disabled={actionBusy}
                  onClick={() => handleLike('like')}
                  className="flex-col py-2.5"
                >
                  <Heart className="h-5 w-5 fill-current" />
                  <span className="text-[11px]">Connect</span>
                </Button>
              </div>
              <p className="mt-2.5 text-center text-[11px] text-[#7E678A] dark:text-[#9A84A8]">
                Profile {activeIndex + 1} of {data.profiles.length} · Verification badges indicate identity check, not a
                safety guarantee.
              </p>
            </div>
          </Card>
        </div>
      )}

      {/* Secret Spark Appreciation Note Sheet */}
      <SheetModal
        open={sparkModalOpen}
        onClose={() => setSparkModalOpen(false)}
        title={`Send Secret Spark to ${current?.displayName || ''}`}
      >
        <p className="text-xs leading-relaxed text-[#5E476B] dark:text-[#C5B2D1]">
          Send 1 private appreciation note per day. Your name and profile stay completely hidden unless they express
          mutual interest.
        </p>
        <Textarea
          rows={3}
          value={sparkNote}
          onChange={(e) => setSparkNote(e.target.value)}
          placeholder="e.g., Loved your language connection and filter coffee note — would love to talk!"
          className="mt-4"
        />
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setSparkModalOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="secondary"
            disabled={actionBusy || sparkNote.trim().length < 5}
            onClick={() => handleLike('secret_spark', sparkNote)}
          >
            Send Secret Spark
          </Button>
        </div>
      </SheetModal>

      {/* Dedicated Language & Regional Discovery Filter Drawer */}
      <SheetModal open={filterOpen} onClose={() => setFilterOpen(false)} title="Language & Regional Discovery Filters">
        <div className="max-h-[72vh] space-y-4 overflow-y-auto pr-1">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Mother Tongue</label>
              <select
                value={motherTongueFilter}
                onChange={(e) => setMotherTongueFilter(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#381B45]/15 bg-[#FFF9F7] px-3 text-sm dark:border-white/15 dark:bg-[#14091B]"
              >
                <option value="All">All Indian Languages</option>
                {INDIAN_LANGUAGE_CATALOG.map((l) => (
                  <option key={`flt-mt-${l.code}`} value={l.englishName}>
                    {l.nativeName} · {l.englishName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Speaks / Preferred Language</label>
              <select
                value={preferredLangFilter}
                onChange={(e) => setPreferredLangFilter(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#381B45]/15 bg-[#FFF9F7] px-3 text-sm dark:border-white/15 dark:bg-[#14091B]"
              >
                <option value="All">Any Spoken Language</option>
                {INDIAN_LANGUAGE_CATALOG.map((l) => (
                  <option key={`flt-pref-${l.code}`} value={l.englishName}>
                    {l.nativeName} · {l.englishName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Indian State</label>
              <select
                value={stateFilter}
                onChange={(e) => setStateFilter(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#381B45]/15 bg-[#FFF9F7] px-3 text-sm dark:border-white/15 dark:bg-[#14091B]"
              >
                <option value="All">All Indian States &amp; UTs</option>
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">City</label>
              <select
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#381B45]/15 bg-[#FFF9F7] px-3 text-sm dark:border-white/15 dark:bg-[#14091B]"
              >
                <option value="All">All Indian &amp; Diaspora Cities</option>
                {TAMIL_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Relationship Intention</label>
            <select
              value={intentionFilter}
              onChange={(e) => setIntentionFilter(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#381B45]/15 bg-[#FFF9F7] px-3 text-sm dark:border-white/15 dark:bg-[#14091B]"
            >
              <option value="All">All Intentions</option>
              {RELATIONSHIP_INTENTIONS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.en}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">
              Approximate Distance: <strong className="tabular-nums">{maxDistance} km</strong>
            </label>
            <input
              type="range"
              min={15}
              max={2000}
              step={25}
              value={maxDistance}
              onChange={(e) => setMaxDistance(Number(e.target.value))}
              className="mt-2 w-full accent-[#FF647C]"
            />
          </div>

          <div className="divide-y divide-[#381B45]/10 border-t border-[#381B45]/10 pt-2 dark:divide-white/10 dark:border-white/10">
            <ToggleSwitch
              checked={nativeOnlyFilter}
              onChange={setNativeOnlyFilter}
              label={tr('discover_native_only_toggle')}
              description="Strictly filter to profiles with at least one matching preferred language."
            />
            <ToggleSwitch
              checked={sameLangPriority}
              onChange={setSameLangPriority}
              label="Same-language priority"
              description="Rank shared mother tongue & preferred-language profiles first."
            />
            <ToggleSwitch
              checked={crossStateFilter}
              onChange={setCrossStateFilter}
              label="Cross-state discovery"
              description="Include native-language speakers living in other Indian states."
            />
            <ToggleSwitch
              checked={internationalFilter}
              onChange={setInternationalFilter}
              label="International Tamil & Indian diaspora discovery"
              description="Include compatible Indian language speakers abroad."
            />
            <ToggleSwitch
              checked={verifiedOnly}
              onChange={setVerifiedOnly}
              label="Show Verified Profiles Only"
              description="Filter for members who completed optional identity verification."
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={resetAllFilters}>
              Reset
            </Button>
            <Button variant="primary" onClick={handleApplyFilterSheet}>
              Apply Filters
            </Button>
          </div>
        </div>
      </SheetModal>
    </div>
  );
};

export const CompatibilityDetailsScreen: React.FC = () => {
  const { selectedCandidate, setScreen, apiFetch, setReportTarget, toast } = useAnbu();
  const [aiNarrative, setAiNarrative] = useState<{ summaryEn: string; summaryTa: string; coffeeIdea: string } | null>(
    null
  );
  const [loadingAi, setLoadingAi] = useState(false);

  if (!selectedCandidate) {
    return (
      <Card className="mx-auto max-w-xl py-12 text-center">
        <p className="text-sm text-[#5E476B] dark:text-[#C5B2D1]">
          Select any profile from Discover to inspect ANBU Native Connect compatibility details.
        </p>
        <Button variant="primary" onClick={() => setScreen('discover')} className="mt-4">
          Back to Discover
        </Button>
      </Card>
    );
  }

  const c = selectedCandidate;
  const factors = [
    { label: 'Mutual Connection Purpose', weight: 25, score: c.compatibility.breakdown.relationshipIntentions },
    {
      label: 'Shared Native Language',
      weight: 25,
      score: c.compatibility.breakdown.sharedNativeLanguage ?? c.compatibility.breakdown.languagePreferences,
    },
    {
      label: 'Preferred Language Compatibility',
      weight: 15,
      score: c.compatibility.breakdown.preferredLanguageCompatibility ?? c.compatibility.breakdown.languagePreferences,
    },
    { label: 'Shared Interests', weight: 10, score: c.compatibility.breakdown.interestsHobbies },
    { label: 'Lifestyle Compatibility', weight: 10, score: c.compatibility.breakdown.sharedValuesLifestyle },
    { label: 'Regional Preferences', weight: 10, score: c.compatibility.breakdown.locationDistance },
    { label: 'Communication Preferences', weight: 5, score: c.compatibility.breakdown.communicationStyle },
  ];

  const handleGenerateNarrative = async () => {
    setLoadingAi(true);
    try {
      const res = await apiFetch<{ insight: { summaryEn: string; summaryTa: string; coffeeIdea: string } }>(
        '/api/ai/compatibility',
        {
          method: 'POST',
          body: JSON.stringify({
            targetUserId: c.userId,
            score: c.compatibility.overallScore,
            sharedInterests: c.compatibility.sharedInterests,
          }),
        }
      );
      setAiNarrative(res.insight);
    } catch (error: unknown) {
      toast(error instanceof Error ? error.message : 'Unable to load Gemini compatibility summary.', 'error');
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-8">
      <div className="flex items-center justify-between gap-4">
        <Button variant="ghost" onClick={() => setScreen('discover')}>
          ← Back to Discover
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setReportTarget({ userId: c.userId, name: c.displayName });
            setScreen('report_block');
          }}
        >
          <Flag className="h-3.5 w-3.5" />
          <span>Report / Block</span>
        </Button>
      </div>

      <Card className="flex flex-wrap items-center justify-between gap-6 p-6">
        <div className="flex items-center gap-4">
          <SafeImage src={c.photos[0]} alt={c.displayName} className="h-20 w-20 rounded-2xl" />
          <div>
            <h1 className="font-display text-2xl font-semibold text-[#381B45] dark:text-[#FFF9F7]">
              {c.displayName}, {c.age}
            </h1>
            <p className="text-xs text-[#6B5478] dark:text-[#B59EC2]">
              {c.city}
              {c.state ? `, ${c.state}` : ''} · Mother Tongue: {formatLanguageWithScript(c.motherTongue || c.preferredLanguage)}
            </p>
            <p className="mt-0.5 text-xs text-[#6B5478] dark:text-[#B59EC2]">
              Speaks: {(c.languagesSpoken || [c.motherTongue || 'Tamil', 'English']).join(', ')} · Confidence:{' '}
              {c.compatibility.confidence} ({c.compatibility.confidencePercent}%)
            </p>
          </div>
        </div>
        <CompatibilityRing score={c.compatibility.overallScore} size={82} label="Native Connect" />
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#381B45] dark:text-[#FFF9F7]">
            ANBU Native Connect — Recommendation Weights (100%)
          </h2>
          <div className="space-y-3.5">
            {factors.map((f) => (
              <div key={f.label}>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#23102B] dark:text-[#F8EFFB]">
                    {f.label} <span className="text-[#7E678A]">({f.weight}% weight)</span>
                  </span>
                  <span className="font-semibold tabular-nums text-[#FF647C]">{f.score}%</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#381B45]/10 dark:bg-white/10">
                  <div className="h-full rounded-full bg-[#381B45] dark:bg-[#E9B96E]" style={{ width: `${f.score}%` }} />
                </div>
              </div>
            ))}
          </div>
          <p className="text-[11px] leading-relaxed text-[#6B5478] dark:text-[#B59EC2]">
            {c.compatibility.disclaimer}
          </p>
        </Card>

        <Card className="flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#381B45] dark:text-[#FFF9F7]">
              Explainable Summary &amp; Coffee Idea
            </h2>
            <ul className="space-y-2 text-sm text-[#4A3654] dark:text-[#D5C3DE]">
              {c.compatibility.explanations.map((ex, idx) => (
                <li key={idx}>• {ex}</li>
              ))}
            </ul>

            {aiNarrative ? (
              <div className="space-y-3 rounded-2xl bg-[#381B45]/5 p-4 dark:bg-white/6">
                <p className="text-sm text-[#23102B] dark:text-[#FFF9F7]">{aiNarrative.summaryEn}</p>
                <p className="tamil-text text-sm text-[#381B45] dark:text-[#E9B96E]">{aiNarrative.summaryTa}</p>
                <div className="flex items-center gap-2 pt-1 text-xs font-medium text-[#FF647C]">
                  <Coffee className="h-4 w-4" />
                  <span>First Coffee Connect idea: {aiNarrative.coffeeIdea}</span>
                </div>
              </div>
            ) : (
              <Button variant="outline" disabled={loadingAi} onClick={handleGenerateNarrative} className="w-full">
                <Sparkles className="h-4 w-4 text-[#FF647C]" />
                <span>{loadingAi ? 'Generating Gemini Insight...' : 'Generate Multilingual AI Summary'}</span>
              </Button>
            )}
          </div>

          <Button variant="secondary" size="lg" onClick={() => setScreen('discover')} className="w-full">
            Return &amp; Connect with {c.displayName}
          </Button>
        </Card>
      </div>
    </div>
  );
};
