import React, { useState } from 'react';
import { Check, Heart, Languages, Lock, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useAnbu } from '../context/AnbuContext.tsx';
import {
  CONNECTION_PURPOSES,
  GENDER_PREFERENCES,
  INDIAN_STATES,
  INTEREST_CATALOG,
  RELATIONSHIP_INTENTIONS,
  TAMIL_CITIES,
} from '../lib/constants.ts';
import { formatLanguageWithScript, INDIAN_LANGUAGE_CATALOG } from '../lib/indianLanguages.ts';
import { Button, Card, Input, ToggleSwitch } from '../components/ui/Primitives.tsx';

export const SearchPreferencesScreen: React.FC = () => {
  const { me, saveConnectionPreferences, setScreen, toast, tr } = useAnbu();
  const pref = me?.preferences;
  const prof = me?.profile;

  const [connectionPurposes, setConnectionPurposes] = useState<string[]>(
    pref?.connectionPurposes && pref.connectionPurposes.length > 0
      ? pref.connectionPurposes
      : prof?.connectionPurposes || ['friendship', 'dating', 'serious']
  );
  const [preferredGender, setPreferredGender] = useState<string>(
    pref?.preferredGenders?.[0] || prof?.datingPreferences?.[0] || 'Everyone'
  );
  const [minAge, setMinAge] = useState<number>(pref?.minAge ?? 21);
  const [maxAge, setMaxAge] = useState<number>(pref?.maxAge ?? 36);
  const [motherTongue, setMotherTongue] = useState<string>(
    prof?.motherTongue || prof?.preferredLanguage || 'Tamil'
  );
  const [languagesSpoken, setLanguagesSpoken] = useState<string[]>(
    prof?.languagesSpoken && prof.languagesSpoken.length > 0
      ? prof.languagesSpoken
      : [prof?.motherTongue || prof?.preferredLanguage || 'Tamil', 'English']
  );
  const [preferredLanguages, setPreferredLanguages] = useState<string[]>(
    pref?.preferredLanguages && pref.preferredLanguages.length > 0
      ? pref.preferredLanguages
      : [prof?.motherTongue || prof?.preferredLanguage || 'Tamil']
  );
  const [nativeLanguageOnly, setNativeLanguageOnly] = useState<boolean>(
    Boolean(pref?.nativeLanguageOnly)
  );
  const [sameLanguagePriority, setSameLanguagePriority] = useState<boolean>(
    pref?.sameLanguagePriority ?? true
  );
  const [internationalMatching, setInternationalMatching] = useState<boolean>(
    Boolean(pref?.internationalMatching)
  );
  const [preferredState, setPreferredState] = useState<string>(
    pref?.preferredStates?.[0] || prof?.state || 'Tamil Nadu'
  );
  const [preferredCity, setPreferredCity] = useState<string>(pref?.preferredCities?.[0] || 'All');
  const [maxDistanceKm, setMaxDistanceKm] = useState<number>(pref?.maxDistanceKm ?? 250);
  const [preferredInterests, setPreferredInterests] = useState<string[]>(pref?.preferredInterests || []);
  const [preferredIntention, setPreferredIntention] = useState<string>(pref?.preferredIntentions?.[0] || 'All');
  const [lifestyleFilter, setLifestyleFilter] = useState<string>(pref?.lifestyleFilter || 'Any');
  const [crossStateMatching, setCrossStateMatching] = useState<boolean>(pref?.crossStateMatching ?? true);
  const [onlineOnly, setOnlineOnly] = useState<boolean>(Boolean(pref?.onlineOnly));
  const [verifiedOnly, setVerifiedOnly] = useState<boolean>(Boolean(pref?.verifiedOnly));
  const [pauseMode, setPauseMode] = useState<boolean>(Boolean(prof?.pauseMode));
  const [invisibleMode, setInvisibleMode] = useState<boolean>(Boolean(prof?.invisibleMode));
  const [showAllLangs, setShowAllLangs] = useState(false);
  const [saving, setSaving] = useState(false);

  const toggleItem = (list: string[], val: string, setter: (next: string[]) => void) => {
    setter(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);
  };

  const handleReset = () => {
    setConnectionPurposes(['friendship', 'dating', 'serious', 'partner', 'casual', 'social']);
    setPreferredGender('Everyone');
    setMinAge(18);
    setMaxAge(45);
    setMotherTongue(prof?.motherTongue || 'Tamil');
    setLanguagesSpoken([prof?.motherTongue || 'Tamil', 'English']);
    setPreferredLanguages([prof?.motherTongue || 'Tamil']);
    setNativeLanguageOnly(false);
    setSameLanguagePriority(true);
    setInternationalMatching(false);
    setPreferredState('All');
    setPreferredCity('All');
    setMaxDistanceKm(500);
    setPreferredInterests([]);
    setPreferredIntention('All');
    setLifestyleFilter('Any');
    setCrossStateMatching(true);
    setOnlineOnly(false);
    setVerifiedOnly(false);
    toast('Filters reset. Click Apply Filters to update Discover.', 'info');
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (connectionPurposes.length === 0) {
      toast('Select at least one connection purpose.', 'error');
      return;
    }
    if (minAge < 18 || maxAge < minAge) {
      toast('Age range must be 18+ and minimum age cannot exceed maximum age.', 'error');
      return;
    }

    setSaving(true);
    try {
      const genderArray = [preferredGender];
      const statesArray = preferredState === 'All' ? [] : [preferredState];
      const citiesArray = preferredCity === 'All' ? [] : [preferredCity];
      const intentionsArray = preferredIntention === 'All' ? [] : [preferredIntention];
      const finalSpoken = languagesSpoken.includes(motherTongue)
        ? languagesSpoken
        : [motherTongue, ...languagesSpoken];
      const finalPreferred = preferredLanguages.length > 0 ? preferredLanguages : [motherTongue];

      await saveConnectionPreferences({
        connectionPurposes,
        preferredGenders: genderArray,
        minAge: Math.max(18, minAge),
        maxAge: Math.max(minAge, maxAge),
        maxDistanceKm,
        state: preferredState === 'All' ? prof?.state || 'Tamil Nadu' : preferredState,
        city: preferredCity === 'All' ? prof?.city || 'Chennai' : preferredCity,
        motherTongue,
        languagesSpoken: finalSpoken,
        preferredLanguage: motherTongue,
        preferredStates: statesArray,
        crossStateMatching,
        preferredCities: citiesArray,
        preferredIntentions: intentionsArray,
        preferredLanguages: finalPreferred,
        nativeLanguageOnly,
        sameLanguagePriority,
        internationalMatching,
        preferredInterests,
        lifestyleFilter: lifestyleFilter === 'Any' ? null : lifestyleFilter,
        onlineOnly,
        verifiedOnly,
        recentlyActiveOnly: Boolean(pref?.recentlyActiveOnly),
        pauseMode,
        invisibleMode,
      });

      toast('ANBU Native Connect & Search Preferences saved.', 'success');
      setScreen('discover');
    } catch (error: unknown) {
      toast(error instanceof Error ? error.message : 'Unable to save search preferences.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const visibleLangs = showAllLangs
    ? INDIAN_LANGUAGE_CATALOG
    : INDIAN_LANGUAGE_CATALOG.filter((l) => l.popular);

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-[#FF647C]">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>ANBU Native Connect &amp; {tr('discover_preferences')}</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-semibold text-[#381B45] dark:text-[#FFF9F7] sm:text-3xl">
            Advanced Language, Regional &amp; Connection Preferences
          </h1>
          <p className="mt-1 text-xs text-[#6B5478] dark:text-[#B59EC2]">
            Changes immediately update your Discover results while strictly enforcing mutual matching on both sides.
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setScreen('discover')}>
          ← Back to Discover
        </Button>
      </div>

      <form onSubmit={handleApply} className="space-y-6">
        {/* 1. Connection Purpose */}
        <Card className="space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#381B45] dark:text-[#FFF9F7]">
            01. Connection Purpose · உறவு நோக்கம்
          </h2>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {CONNECTION_PURPOSES.map((item) => {
              const active = connectionPurposes.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleItem(connectionPurposes, item.id, setConnectionPurposes)}
                  aria-pressed={active}
                  className={`flex items-start justify-between gap-2 rounded-2xl border p-3.5 text-left text-xs transition-all cursor-pointer ${
                    active
                      ? item.category === 'friendship'
                        ? 'border-[#E9B96E] bg-[#E9B96E]/15 text-[#23102B] dark:text-[#FFF9F7]'
                        : 'border-[#FF647C] bg-[#FF647C]/12 text-[#23102B] dark:text-[#FFF9F7]'
                      : 'border-[#381B45]/12 bg-[#FFF9F7] text-[#4A3654] dark:border-white/12 dark:bg-[#14091B] dark:text-[#D5C3DE]'
                  }`}
                >
                  <div>
                    <p className="font-semibold">{item.titleEn}</p>
                    <p className="tamil-text mt-0.5 text-[11px] opacity-80">{item.titleTa}</p>
                  </div>
                  {active && <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#FF647C]" />}
                </button>
              );
            })}
          </div>
        </Card>

        {/* 2. ANBU Native Connect — Languages, Gender, Age & Region */}
        <Card className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-[#381B45] dark:text-[#FFF9F7]">
              02. ANBU Native Connect ❤️ — Languages, Gender, Age (18+) &amp; Region
            </h2>
            <Button type="button" variant="outline" size="sm" onClick={() => setScreen('language')}>
              <Languages className="h-3.5 w-3.5 text-[#FF647C]" />
              <span>Full 32-Language Picker</span>
            </Button>
          </div>

          {/* Mother Tongue */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">
                Mother Tongue (Primary Native Language)
              </label>
              <select
                value={motherTongue}
                onChange={(e) => {
                  const val = e.target.value;
                  setMotherTongue(val);
                  if (!languagesSpoken.includes(val)) setLanguagesSpoken([val, ...languagesSpoken]);
                  if (!preferredLanguages.includes(val)) setPreferredLanguages([val, ...preferredLanguages]);
                }}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#381B45]/15 bg-[#FFF9F7] px-3 text-sm dark:border-white/15 dark:bg-[#14091B]"
              >
                {INDIAN_LANGUAGE_CATALOG.map((l) => (
                  <option key={`sp-mt-${l.code}`} value={l.englishName}>
                    {l.nativeName} · {l.englishName}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col justify-end rounded-xl border border-[#381B45]/10 bg-[#381B45]/[0.03] px-3.5 py-2.5 dark:border-white/10 dark:bg-white/5">
              <p className="text-[11px] font-semibold text-[#FF647C] flex items-center gap-1">
                <Heart className="h-3 w-3 fill-current" />
                <span>Selected Native Language</span>
              </p>
              <p className="mt-0.5 text-sm font-semibold text-[#381B45] dark:text-[#FFF9F7]">
                {formatLanguageWithScript(motherTongue)}
              </p>
            </div>
          </div>

          {/* Languages You Speak (Multi-select) */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">
              Languages You Speak ({languagesSpoken.length} selected)
            </p>
            <div className="flex flex-wrap gap-2">
              {visibleLangs.map((item) => {
                const active = languagesSpoken.includes(item.englishName);
                return (
                  <button
                    key={`sp-spoken-${item.code}`}
                    type="button"
                    onClick={() => toggleItem(languagesSpoken, item.englishName, setLanguagesSpoken)}
                    className={`min-h-[38px] rounded-xl px-3 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#381B45] text-white dark:bg-[#E9B96E] dark:text-[#14091B]'
                        : 'border border-[#381B45]/15 text-[#4A3654] dark:border-white/15 dark:text-[#D5C3DE]'
                    }`}
                  >
                    {item.nativeName} · {item.englishName}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Preferred Matching Languages (Multi-select) */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">
              Preferred Matching Languages ({preferredLanguages.length} selected)
            </p>
            <div className="flex flex-wrap gap-2">
              {visibleLangs.map((item) => {
                const active = preferredLanguages.includes(item.englishName);
                return (
                  <button
                    key={`sp-pref-${item.code}`}
                    type="button"
                    onClick={() => toggleItem(preferredLanguages, item.englishName, setPreferredLanguages)}
                    className={`min-h-[38px] rounded-xl px-3 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#FF647C] text-white'
                        : 'border border-[#381B45]/15 text-[#4A3654] dark:border-white/15 dark:text-[#D5C3DE]'
                    }`}
                  >
                    {item.nativeName} · {item.englishName}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setShowAllLangs((v) => !v)}
              className="text-xs font-semibold text-[#381B45] underline dark:text-[#E9B96E] cursor-pointer"
            >
              {showAllLangs
                ? 'Show popular languages only'
                : `Show all ${INDIAN_LANGUAGE_CATALOG.length} scheduled & regional languages`}
            </button>
          </div>

          <div className="divide-y divide-[#381B45]/10 border-y border-[#381B45]/10 py-1 dark:divide-white/10 dark:border-white/10">
            <ToggleSwitch
              checked={nativeLanguageOnly}
              onChange={setNativeLanguageOnly}
              label={tr('discover_native_only_toggle')}
              description="Strictly filter Discover to profiles with at least one matching preferred language."
            />
            <ToggleSwitch
              checked={sameLanguagePriority}
              onChange={setSameLanguagePriority}
              label="Same-Language Priority Ranking"
              description="Rank shared mother tongue and preferred language speakers first before other compatible profiles."
            />
            <ToggleSwitch
              checked={crossStateMatching}
              onChange={setCrossStateMatching}
              label="Cross-State Discovery"
              description="Include native-language speakers living in any Indian state (never forces language-to-state mapping)."
            />
            <ToggleSwitch
              checked={internationalMatching}
              onChange={setInternationalMatching}
              label="International Tamil & Indian Diaspora Discovery"
              description="Include compatible Indian language speakers living internationally."
            />
          </div>

          <div>
            <p className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Preferred Gender</p>
            <div className="mt-2 grid grid-cols-3 gap-2.5">
              {GENDER_PREFERENCES.map((opt) => {
                const active = preferredGender === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPreferredGender(opt.value)}
                    aria-pressed={active}
                    className={`min-h-[44px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'border-[#381B45] bg-[#381B45] text-white dark:border-[#FF647C] dark:bg-[#FF647C]'
                        : 'border-[#381B45]/15 bg-[#FFF9F7] text-[#381B45] dark:border-white/15 dark:bg-[#14091B] dark:text-[#F8EFFB]'
                    }`}
                  >
                    {opt.en} · <span className="tamil-text">{opt.ta}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Minimum Age (18+ only)</label>
              <Input
                type="number"
                min={18}
                max={90}
                value={minAge}
                onChange={(e) => setMinAge(Math.max(18, Number(e.target.value)))}
                className="mt-1 tabular-nums"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Maximum Age</label>
              <Input
                type="number"
                min={18}
                max={99}
                value={maxAge}
                onChange={(e) => setMaxAge(Math.max(18, Number(e.target.value)))}
                className="mt-1 tabular-nums"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Indian State</label>
              <select
                value={preferredState}
                onChange={(e) => setPreferredState(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#381B45]/15 bg-[#FFF9F7] px-3 text-sm dark:border-white/15 dark:bg-[#14091B]"
              >
                <option value="All">All States &amp; Union Territories</option>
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
                value={preferredCity}
                onChange={(e) => setPreferredCity(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#381B45]/15 bg-[#FFF9F7] px-3 text-sm dark:border-white/15 dark:bg-[#14091B]"
              >
                <option value="All">All Cities</option>
                {TAMIL_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">
                Distance Range: <strong className="tabular-nums">{maxDistanceKm} km</strong>
              </label>
              <input
                type="range"
                min={15}
                max={2000}
                step={25}
                value={maxDistanceKm}
                onChange={(e) => setMaxDistanceKm(Number(e.target.value))}
                className="mt-3 w-full accent-[#FF647C]"
              />
            </div>
          </div>
        </Card>

        {/* 3. Relationship Intention, Lifestyle, Interests & Quality Signals */}
        <Card className="space-y-5">
          <h2 className="font-display text-lg font-semibold text-[#381B45] dark:text-[#FFF9F7]">
            03. Relationship Intention, Lifestyle &amp; Shared Interests
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Relationship Intention</label>
              <select
                value={preferredIntention}
                onChange={(e) => setPreferredIntention(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#381B45]/15 bg-[#FFF9F7] px-3 text-sm dark:border-white/15 dark:bg-[#14091B]"
              >
                <option value="All">Any Relationship Intention</option>
                {RELATIONSHIP_INTENTIONS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.en} · {item.ta}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Lifestyle Compatibility</label>
              <select
                value={lifestyleFilter}
                onChange={(e) => setLifestyleFilter(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#381B45]/15 bg-[#FFF9F7] px-3 text-sm dark:border-white/15 dark:bg-[#14091B]"
              >
                <option value="Any">Any Lifestyle</option>
                <option value="Vegetarian">Vegetarian Diet</option>
                <option value="Non-Vegetarian">Non-Vegetarian Diet</option>
                <option value="Eggetarian">Eggetarian</option>
                <option value="Non-smoker">Non-smoker</option>
              </select>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">
              Interests Filter ({preferredInterests.length} selected)
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {INTEREST_CATALOG.map((item) => {
                const active = preferredInterests.includes(item.labelEn);
                return (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() => toggleItem(preferredInterests, item.labelEn, setPreferredInterests)}
                    className={`min-h-[36px] rounded-xl px-3 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#381B45] text-white dark:bg-[#FF647C]'
                        : 'border border-[#381B45]/15 text-[#4A3654] dark:border-white/15 dark:text-[#D5C3DE]'
                    }`}
                  >
                    {item.labelEn}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="divide-y divide-[#381B45]/10 dark:divide-white/10">
            <ToggleSwitch
              checked={onlineOnly}
              onChange={setOnlineOnly}
              label="Online Now (Optional)"
              description="Only show members currently active online (respects each member's online visibility setting)."
            />
            <ToggleSwitch
              checked={verifiedOnly}
              onChange={setVerifiedOnly}
              label="Verified Profiles Only"
              description="Filter for members who completed optional identity verification."
            />
          </div>
        </Card>

        {/* 4. Discovery Visibility Controls */}
        <Card className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-[#381B45] dark:text-[#FFF9F7]">
            04. Discovery Visibility &amp; Privacy
          </h2>
          <div className="divide-y divide-[#381B45]/10 dark:divide-white/10">
            <ToggleSwitch
              checked={pauseMode}
              onChange={setPauseMode}
              label="Pause Discovery"
              description="Temporarily pause showing your profile in Discover while keeping active chats."
            />
            <ToggleSwitch
              checked={invisibleMode}
              onChange={setInvisibleMode}
              label="Hide My Profile"
              description="Keep your profile completely hidden from discovery recommendations."
            />
          </div>
          <div className="flex items-start gap-2 pt-2 text-[11px] text-[#6B5478] dark:text-[#B59EC2]">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E9B96E]" />
            <span>Private preference records are protected by owner-only RLS and never exposed to other users.</span>
          </div>
        </Card>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button type="button" variant="outline" onClick={handleReset} disabled={saving}>
            <RotateCcw className="h-4 w-4" />
            <span>Reset</span>
          </Button>
          <Button type="submit" variant="primary" size="lg" disabled={saving}>
            {saving ? 'Applying Filters...' : 'Apply Filters'}
          </Button>
        </div>
      </form>
    </div>
  );
};
