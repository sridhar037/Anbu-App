import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Coffee,
  Globe,
  Heart,
  Languages,
  Lock,
  Mail,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAnbu } from '../context/AnbuContext.tsx';
import { ASSET_IMAGES, AppLang } from '../lib/constants.ts';
import {
  formatLanguageWithScript,
  INDIAN_LANGUAGE_CATALOG,
  UI_INTERFACE_LANGUAGES,
} from '../lib/indianLanguages.ts';
import { Button, Card, Input, SafeImage, ToggleSwitch } from '../components/ui/Primitives.tsx';
import { PWAInstallButton } from '../components/PWAInstallButton.tsx';
import { AnbuLogo } from '../components/AnbuLogo.tsx';

export const SplashScreen: React.FC = () => {
  const { setScreen, firebaseUser, authLoading } = useAnbu();

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!authLoading && !firebaseUser) {
        setScreen('language');
      }
    }, 2200);
    return () => clearTimeout(timer);
  }, [authLoading, firebaseUser, setScreen]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-[#240047] via-[#4B007D] to-[#240047] px-6 text-center text-[#FFF9F7]">
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col items-center"
      >
        <AnbuLogo variant="splash" />
        <p className="tamil-text mt-4 max-w-md text-base text-[#F5E6F7]/90">
          உன் மனசுக்குப் பிடித்த ஒருவரை கண்டுபிடி ❤️
        </p>
        <p className="mt-1 text-xs tracking-wide text-[#E9B96E]/90">
          ANBU India · All 22 Scheduled Languages · Respect &amp; Privacy First
        </p>

        <Button
          variant="gold"
          size="lg"
          onClick={() => setScreen('language')}
          className="mt-9"
        >
          <span>Begin Journey · தொடங்கு</span>
          <ArrowRight className="h-4 w-4" />
        </Button>
      </motion.div>
    </div>
  );
};

export const LanguageSelectionScreen: React.FC = () => {
  const {
    lang,
    setLang,
    languageDraft,
    saveLanguagePreferences,
    setScreen,
    firebaseUser,
    me,
    toast,
    tr,
  } = useAnbu();

  const [searchQuery, setSearchQuery] = useState('');
  const [motherTongue, setMotherTongue] = useState<string>(languageDraft.motherTongue || 'Tamil');
  const [languagesSpoken, setLanguagesSpoken] = useState<string[]>(
    languageDraft.languagesSpoken.length > 0 ? languageDraft.languagesSpoken : ['Tamil', 'English']
  );
  const [preferredMatching, setPreferredMatching] = useState<string[]>(
    languageDraft.preferredMatchingLanguages.length > 0
      ? languageDraft.preferredMatchingLanguages
      : [languageDraft.motherTongue || 'Tamil']
  );
  const [nativeLanguageOnly, setNativeLanguageOnly] = useState<boolean>(languageDraft.nativeLanguageOnly);
  const [sameLanguagePriority, setSameLanguagePriority] = useState<boolean>(languageDraft.sameLanguagePriority);
  const [crossStateMatching, setCrossStateMatching] = useState<boolean>(languageDraft.crossStateMatching);
  const [internationalMatching, setInternationalMatching] = useState<boolean>(languageDraft.internationalMatching);
  const [showAllSpoken, setShowAllSpoken] = useState(false);
  const [showAllPreferred, setShowAllPreferred] = useState(false);
  const [saving, setSaving] = useState(false);

  const isExistingUser = Boolean(firebaseUser && me?.user?.isAgeConfirmed);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return INDIAN_LANGUAGE_CATALOG;
    return INDIAN_LANGUAGE_CATALOG.filter(
      (item) =>
        item.englishName.toLowerCase().includes(q) ||
        item.nativeName.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const popularLanguages = useMemo(
    () => filteredCatalog.filter((item) => item.popular),
    [filteredCatalog]
  );

  const scheduledAndRegionalLanguages = useMemo(() => {
    if (searchQuery.trim()) return filteredCatalog;
    return filteredCatalog.filter((item) => !item.popular);
  }, [filteredCatalog, searchQuery]);

  const handleSelectMotherTongue = (englishName: string) => {
    const prevMother = motherTongue;
    setMotherTongue(englishName);
    setLanguagesSpoken((prev) =>
      prev.includes(englishName) ? prev : [englishName, ...prev]
    );
    setPreferredMatching((prev) => {
      if (prev.length === 0 || (prev.length === 1 && prev[0] === prevMother)) {
        return [englishName];
      }
      return prev.includes(englishName) ? prev : [englishName, ...prev];
    });
  };

  const toggleMulti = (
    list: string[],
    value: string,
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    minOne = false
  ) => {
    if (list.includes(value)) {
      if (minOne && list.length <= 1) {
        toast('Select at least one language.', 'info');
        return;
      }
      setter(list.filter((item) => item !== value));
    } else {
      setter([...list, value]);
    }
  };

  const handleInterfaceLangChange = async (nextUiLang: AppLang) => {
    setLang(nextUiLang);
    if (firebaseUser) {
      try {
        await saveLanguagePreferences({ interfaceLanguage: nextUiLang });
      } catch {
        // non-blocking
      }
    }
  };

  const handleContinue = async () => {
    if (!motherTongue) {
      toast('Please select your Mother Tongue to continue.', 'error');
      return;
    }
    const finalSpoken = languagesSpoken.includes(motherTongue)
      ? languagesSpoken
      : [motherTongue, ...languagesSpoken];
    const finalPreferred = preferredMatching.length > 0 ? preferredMatching : [motherTongue];

    setSaving(true);
    try {
      await saveLanguagePreferences({
        interfaceLanguage: lang,
        motherTongue,
        languagesSpoken: finalSpoken,
        preferredMatchingLanguages: finalPreferred,
        nativeLanguageOnly,
        sameLanguagePriority,
        crossStateMatching,
        internationalMatching,
      });

      toast(
        isExistingUser
          ? `ANBU Native Connect updated for ${formatLanguageWithScript(motherTongue)}.`
          : `Language set to ${formatLanguageWithScript(motherTongue)}.`,
        'success'
      );
      setScreen(isExistingUser ? 'discover' : 'welcome');
    } catch (error: unknown) {
      toast(error instanceof Error ? error.message : 'Unable to save language preferences.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const spokenVisibleList =
    searchQuery.trim() || showAllSpoken ? filteredCatalog : INDIAN_LANGUAGE_CATALOG.filter((l) => l.popular);
  const preferredVisibleList =
    searchQuery.trim() || showAllPreferred ? filteredCatalog : INDIAN_LANGUAGE_CATALOG.filter((l) => l.popular);

  return (
    <div className="min-h-screen bg-[#FFF9F7] px-4 py-6 text-[#23102B] dark:bg-[#14091B] dark:text-[#F8EFFB] sm:px-6 sm:py-10">
      <div className="mx-auto max-w-4xl space-y-6 pb-24">
        {/* Top Bar: Step & Independent App Interface Language Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#381B45]/10 pb-4 dark:border-white/10">
          <div className="flex items-center gap-2 text-xs font-medium text-[#6B5478] dark:text-[#B59EC2]">
            <Globe className="h-4 w-4 text-[#FF647C]" />
            <span>
              {isExistingUser ? 'ANBU NATIVE CONNECT ❤️' : 'Step 1 of 3 · ANBU India Languages'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Languages className="h-4 w-4 text-[#381B45] dark:text-[#E9B96E]" />
            <label htmlFor="ui-interface-lang" className="text-xs font-medium text-[#5E476B] dark:text-[#C5B2D1]">
              {tr('lang_interface_label')}:
            </label>
            <select
              id="ui-interface-lang"
              value={lang}
              onChange={(e) => handleInterfaceLangChange(e.target.value as AppLang)}
              className="min-h-[40px] rounded-xl border border-[#381B45]/20 bg-white px-3 text-xs font-medium text-[#381B45] focus:border-[#FF647C] focus:outline-none dark:border-white/15 dark:bg-[#1F1029] dark:text-[#FFF9F7]"
            >
              {UI_INTERFACE_LANGUAGES.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.nativeName} ({item.englishName})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Heading & Subtitle */}
        <div className="space-y-2">
          <h1 className="font-display text-3xl font-semibold leading-tight text-[#381B45] dark:text-[#FFF9F7] sm:text-4xl">
            {tr('lang_heading')}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#5E476B] dark:text-[#C5B2D1]">
            {tr('lang_subtitle')}
          </p>
          <p className="text-xs text-[#6B5478] dark:text-[#B59EC2]">
            22 Scheduled Indian Languages + English &amp; Regional Languages · Changing the app interface language above
            never changes your mother tongue or matchmaking preferences.
          </p>
        </div>

        {/* Search Field */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B5478]" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tr('lang_search_placeholder')}
            aria-label="Search Indian languages"
            className="pl-11"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-[#FF647C] hover:underline cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>

        {/* Section A: Mother Tongue (Single Select, Mandatory) */}
        <Card className="space-y-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#FF647C]">
                Section A · Mandatory
              </p>
              <h2 className="mt-0.5 font-display text-xl font-semibold text-[#381B45] dark:text-[#FFF9F7]">
                {tr('lang_mother_tongue')}
              </h2>
              <p className="mt-1 text-xs text-[#5E476B] dark:text-[#C5B2D1]">
                Select your primary native language. You can update this anytime later in Settings.
              </p>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-[#6B5478] dark:text-[#B59EC2]">Selected</p>
              <p className="text-sm font-semibold text-[#381B45] dark:text-[#E9B96E]">
                {formatLanguageWithScript(motherTongue)}
              </p>
            </div>
          </div>

          {popularLanguages.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[#4A3654] dark:text-[#D5C3DE]">{tr('lang_popular')}</p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                {popularLanguages.map((item) => {
                  const active = motherTongue === item.englishName;
                  return (
                    <button
                      key={`mt-pop-${item.code}`}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleSelectMotherTongue(item.englishName)}
                      className={`flex min-h-[58px] items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[#381B45] bg-[#381B45] text-[#FFF9F7] shadow-sm dark:border-[#FF647C] dark:bg-[#FF647C]'
                          : 'border-[#381B45]/14 bg-[#FFF9F7] text-[#23102B] hover:border-[#381B45]/40 dark:border-white/12 dark:bg-[#14091B] dark:text-[#F8EFFB]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{item.nativeName}</p>
                        <p className={`truncate text-[11px] ${active ? 'text-white/85' : 'text-[#6B5478] dark:text-[#B59EC2]'}`}>
                          {item.englishName}
                        </p>
                      </div>
                      {active && <Check className="h-4 w-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {scheduledAndRegionalLanguages.length > 0 && (
            <div className="space-y-2.5 border-t border-[#381B45]/10 pt-4 dark:border-white/10">
              <p className="text-xs font-semibold text-[#4A3654] dark:text-[#D5C3DE]">
                {searchQuery.trim() ? `Matching Languages (${scheduledAndRegionalLanguages.length})` : tr('lang_all')}
              </p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                {scheduledAndRegionalLanguages.map((item) => {
                  const active = motherTongue === item.englishName;
                  return (
                    <button
                      key={`mt-all-${item.code}`}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleSelectMotherTongue(item.englishName)}
                      className={`flex min-h-[54px] items-center justify-between gap-2 rounded-2xl border px-3 py-2 text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[#381B45] bg-[#381B45] text-[#FFF9F7] shadow-sm dark:border-[#FF647C] dark:bg-[#FF647C]'
                          : 'border-[#381B45]/12 bg-white text-[#23102B] hover:border-[#381B45]/35 dark:border-white/10 dark:bg-[#1F1029] dark:text-[#F8EFFB]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{item.nativeName}</p>
                        <p className={`truncate text-[11px] ${active ? 'text-white/85' : 'text-[#6B5478] dark:text-[#B59EC2]'}`}>
                          {item.englishName}
                          {item.scheduled ? '' : ' · Regional'}
                        </p>
                      </div>
                      {active && <Check className="h-4 w-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {filteredCatalog.length === 0 && (
            <p className="py-4 text-center text-xs text-[#6B5478]">
              No languages matched “{searchQuery}”. Try Tamil, Malayalam, Telugu, Kannada, Hindi, Bengali, or Bhojpuri.
            </p>
          )}
        </Card>

        {/* Section B: Languages You Speak (Multi-Select) */}
        <Card className="space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#381B45] dark:text-[#E9B96E]">
                Section B · Multi-Select
              </p>
              <h2 className="mt-0.5 font-display text-xl font-semibold text-[#381B45] dark:text-[#FFF9F7]">
                {tr('lang_spoken')}
              </h2>
              <p className="mt-1 text-xs text-[#5E476B] dark:text-[#C5B2D1]">
                Choose all Indian languages and English that you comfortably speak. Shown publicly on your profile.
              </p>
            </div>
            <p className="text-xs font-semibold text-[#FF647C] tabular-nums">
              {languagesSpoken.length} selected
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            {spokenVisibleList.map((item) => {
              const active = languagesSpoken.includes(item.englishName);
              return (
                <button
                  key={`spoken-${item.code}`}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleMulti(languagesSpoken, item.englishName, setLanguagesSpoken, true)}
                  className={`flex min-h-[48px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-[#381B45] bg-[#381B45]/10 text-[#381B45] dark:border-[#E9B96E] dark:bg-[#E9B96E]/15 dark:text-[#FFF9F7]'
                      : 'border-[#381B45]/12 bg-white text-[#4A3654] hover:border-[#381B45]/30 dark:border-white/10 dark:bg-[#14091B] dark:text-[#D5C3DE]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold">{item.nativeName}</p>
                    <p className="truncate text-[11px] opacity-75">{item.englishName}</p>
                  </div>
                  {active && <Check className="h-3.5 w-3.5 shrink-0 text-[#FF647C]" />}
                </button>
              );
            })}
          </div>

          {!searchQuery.trim() && (
            <button
              type="button"
              onClick={() => setShowAllSpoken((prev) => !prev)}
              className="text-xs font-semibold text-[#381B45] underline dark:text-[#E9B96E] cursor-pointer"
            >
              {showAllSpoken
                ? 'Show popular languages only'
                : `Show all ${INDIAN_LANGUAGE_CATALOG.length} scheduled & regional Indian languages`}
            </button>
          )}
        </Card>

        {/* Section C: Preferred Matching Language — ANBU NATIVE CONNECT */}
        <Card className="space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#FF647C]">
                <Heart className="h-3.5 w-3.5 fill-current" />
                <span>Section C · ANBU NATIVE CONNECT</span>
              </div>
              <h2 className="mt-0.5 font-display text-xl font-semibold text-[#381B45] dark:text-[#FFF9F7]">
                {tr('lang_preferred')}
              </h2>
              <p className="mt-1 text-xs text-[#5E476B] dark:text-[#C5B2D1]">
                Select one or more languages for matchmaking priority. Language preference never assumes your state —
                Tamil speakers in Bengaluru, Telugu speakers in Chennai, or Hindi speakers in Mumbai all match naturally.
              </p>
            </div>
            <p className="text-xs font-semibold text-[#FF647C] tabular-nums">
              {preferredMatching.length} preferred
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            {preferredVisibleList.map((item) => {
              const active = preferredMatching.includes(item.englishName);
              return (
                <button
                  key={`pref-${item.code}`}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleMulti(preferredMatching, item.englishName, setPreferredMatching, true)}
                  className={`flex min-h-[48px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-[#FF647C] bg-[#FF647C]/12 text-[#23102B] dark:border-[#FF647C] dark:bg-[#FF647C]/20 dark:text-[#FFF9F7]'
                      : 'border-[#381B45]/12 bg-white text-[#4A3654] hover:border-[#381B45]/30 dark:border-white/10 dark:bg-[#14091B] dark:text-[#D5C3DE]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold">{item.nativeName}</p>
                    <p className="truncate text-[11px] opacity-75">{item.englishName}</p>
                  </div>
                  {active && <Check className="h-3.5 w-3.5 shrink-0 text-[#FF647C]" />}
                </button>
              );
            })}
          </div>

          {!searchQuery.trim() && (
            <button
              type="button"
              onClick={() => setShowAllPreferred((prev) => !prev)}
              className="text-xs font-semibold text-[#381B45] underline dark:text-[#E9B96E] cursor-pointer"
            >
              {showAllPreferred
                ? 'Show popular languages only'
                : `Show all ${INDIAN_LANGUAGE_CATALOG.length} scheduled & regional Indian languages`}
            </button>
          )}

          <div className="divide-y divide-[#381B45]/10 border-t border-[#381B45]/10 pt-2 dark:divide-white/10 dark:border-white/10">
            <ToggleSwitch
              checked={nativeLanguageOnly}
              onChange={setNativeLanguageOnly}
              label={tr('discover_native_only_toggle')}
              description="When ON, Discover strictly shows members who speak at least one of your preferred matching languages. When OFF, native speakers are ranked first."
            />
            <ToggleSwitch
              checked={sameLanguagePriority}
              onChange={setSameLanguagePriority}
              label="Prioritize shared mother tongue & preferred language first"
              description="Ranks compatible native-language speakers at the top of ANBU Native Connect."
            />
            <ToggleSwitch
              checked={crossStateMatching}
              onChange={setCrossStateMatching}
              label="Cross-state speaker discovery"
              description="Discover people who speak your language living across any Indian state."
            />
            <ToggleSwitch
              checked={internationalMatching}
              onChange={setInternationalMatching}
              label="International Indian diaspora discovery"
              description="Include compatible Tamil and Indian language speakers living abroad."
            />
          </div>

          <p className="text-[11px] text-[#6B5478] dark:text-[#B59EC2]">
            Your private matching language filters are stored separately from your public profile and never shared
            without your consent. ANBU never infers language from name, caste, religion, appearance, or location.
          </p>
        </Card>

        {/* Bottom Navigation Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <Button
            variant="ghost"
            onClick={() => setScreen(isExistingUser ? 'profile_settings' : 'splash')}
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{tr('btn_back')}</span>
          </Button>
          <Button variant="primary" size="lg" disabled={saving} onClick={handleContinue}>
            <span>{saving ? 'Saving...' : isExistingUser ? tr('btn_save') : tr('btn_continue')}</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export const WelcomeOnboardingScreen: React.FC = () => {
  const { setScreen, t, tr, languageDraft } = useAnbu();

  const pillars = [
    {
      icon: Sparkles,
      title: t('ANBU Native Connect & AI™', 'அன்பு தாய்மொழி இணைப்பு & AI™'),
      desc: 'Explainable compatibility across your mother tongue, preferred languages, connection purpose, and lifestyle—never inferring language from name, caste, religion, or state.',
    },
    {
      icon: Coffee,
      title: t('Coffee Connect & Manasu Match', 'காபி சந்திப்பு & மனசு Match'),
      desc: 'Answer 10 heartfelt prompts, share 20-second voice intros with consent, and plan safe café or virtual coffee dates.',
    },
    {
      icon: ShieldCheck,
      title: t('Privacy-First & DPDP Aligned', 'பாதுகாப்பு & தனியுரிமை'),
      desc: 'Strictly 18+, zero exposure of exact GPS or contact details, and free safety & reporting tools for every member.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#FFF9F7] text-[#23102B] dark:bg-[#14091B] dark:text-[#F8EFFB]">
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-5">
        <AnbuLogo variant="header" showTagline={false} />
        <div className="flex items-center gap-3">
          <PWAInstallButton compact />
          <Button variant="primary" size="sm" onClick={() => setScreen('auth')}>
            {tr('btn_sign_in')}
          </Button>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl items-stretch gap-10 px-6 pb-16 pt-4 lg:grid-cols-12 lg:py-10">
        <div className="flex flex-col justify-center lg:col-span-6">
          <p className="tamil-text text-sm font-medium text-[#FF647C]">
            ANBU NATIVE CONNECT ❤️ · {formatLanguageWithScript(languageDraft.motherTongue)}
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold leading-tight text-[#381B45] dark:text-[#FFF9F7] sm:text-5xl">
            {tr('welcome_headline')}
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-[#5E476B] dark:text-[#C5B2D1]">
            {tr('welcome_sub')}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Button variant="secondary" size="lg" onClick={() => setScreen('auth')}>
              <span>{tr('btn_create_profile')}</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="lg" onClick={() => setScreen('language')}>
              <Globe className="h-4 w-4 text-[#FF647C]" />
              <span>{formatLanguageWithScript(languageDraft.motherTongue)}</span>
            </Button>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6B5478] dark:text-[#B59EC2]">
            <span>Strictly 18+</span>
            <span aria-hidden="true">·</span>
            <span>All 22 Scheduled Indian Languages</span>
            <span aria-hidden="true">·</span>
            <span>Safety tools always free</span>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="relative h-72 overflow-hidden rounded-3xl shadow-xl sm:h-96 lg:h-full lg:min-h-[460px]">
            <SafeImage
              src={ASSET_IMAGES.welcomeHero}
              alt="Brass filter coffee tumblers on a sunlit courtyard table"
              className="h-full w-full"
              fallbackLabel="ANBU Courtyard"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#24102E]/85 via-[#24102E]/25 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 text-[#FFF9F7]">
              <p className="tamil-text text-lg font-medium">
                “ஒரு கப் ஃபில்டர் காபியில் தொடங்கும் அழகான உரையாடல்.”
              </p>
              <p className="mt-1 text-xs text-[#E9B96E]">
                Chennai · Hyderabad · Kochi · Bengaluru · Mumbai · Delhi · Kolkata · Global Diaspora
              </p>
            </div>
          </div>
        </div>
      </main>

      <section className="mx-auto max-w-7xl border-t border-[#381B45]/10 px-6 py-12 dark:border-white/10">
        <div className="grid gap-6 md:grid-cols-3">
          {pillars.map((p) => {
            const Icon = p.icon;
            return (
              <Card key={p.title}>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#381B45]/8 text-[#381B45] dark:bg-[#FF647C]/15 dark:text-[#FF647C]">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 font-display text-lg font-semibold text-[#381B45] dark:text-[#FFF9F7]">
                  {p.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#5E476B] dark:text-[#C5B2D1]">{p.desc}</p>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
};

export const AuthScreen: React.FC = () => {
  const {
    signInWithGoogle,
    signInWithEmail,
    sendPhoneOtp,
    clearRecaptchaVerifier,
    clearPhoneOtpError,
    otpSending,
    phoneOtpError,
    setScreen,
  } = useAnbu();
  const [tab, setTab] = useState<'google' | 'phone' | 'email'>('google');
  const [phone, setPhone] = useState('+91 ');
  const [recaptchaMode, setRecaptchaMode] = useState<'invisible' | 'normal'>('invisible');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [emailMode, setEmailMode] = useState<'signin' | 'signup'>('signin');
  const [busy, setBusy] = useState(false);

  // Clean up reCAPTCHA verifier whenever tab changes away from phone or screen unmounts
  useEffect(() => {
    if (tab !== 'phone') {
      clearRecaptchaVerifier('anbu-recaptcha-container');
    }
    return () => {
      clearRecaptchaVerifier('anbu-recaptcha-container');
    };
  }, [tab, clearRecaptchaVerifier]);

  // If recaptcha mode changes, destroy stale widget before next render
  useEffect(() => {
    clearRecaptchaVerifier('anbu-recaptcha-container');
  }, [recaptchaMode, clearRecaptchaVerifier]);

  const handleGoogle = async () => {
    if (busy || otpSending) return;
    setBusy(true);
    try {
      await signInWithGoogle();
    } finally {
      setBusy(false);
    }
  };

  const handlePhoneProceed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || otpSending) return;
    setBusy(true);
    try {
      await sendPhoneOtp(phone, 'anbu-recaptcha-container', recaptchaMode);
    } catch {
      // Error state and toast are set inside AnbuContext (never swallowed silently)
    } finally {
      setBusy(false);
    }
  };

  const isPhoneSubmitting = busy || otpSending;

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FFF9F7] px-5 py-10 dark:bg-[#14091B]">
      <Card className="w-full max-w-md p-7">
        <button
          type="button"
          onClick={() => setScreen('welcome')}
          className="text-xs font-medium text-[#6B5478] hover:text-[#381B45] dark:text-[#B59EC2] cursor-pointer"
        >
          ← Back to Welcome
        </button>

        <h1 className="mt-4 font-display text-2xl font-semibold text-[#381B45] dark:text-[#FFF9F7]">
          Sign in to ANBU <span className="tamil-text text-[#FF647C]">அன்பு</span>
        </h1>
        <p className="mt-1 text-sm text-[#5E476B] dark:text-[#C5B2D1]">
          Secure authentication backed by Firebase Auth and PostgreSQL. Strictly 18+.
        </p>

        <div className="mt-6 grid grid-cols-3 gap-1 rounded-xl bg-[#381B45]/6 p-1 dark:bg-white/8">
          {(
            [
              { id: 'google', label: 'Google' },
              { id: 'phone', label: 'Phone OTP' },
              { id: 'email', label: 'Email' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                clearPhoneOtpError();
              }}
              className={`min-h-[40px] rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                tab === item.id
                  ? 'bg-white text-[#381B45] shadow-sm dark:bg-[#381B45] dark:text-white'
                  : 'text-[#6B5478] dark:text-[#C5B2D1]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === 'google' && (
          <div className="mt-6 space-y-4">
            <Button
              variant="primary"
              size="lg"
              disabled={busy}
              onClick={handleGoogle}
              className="w-full"
            >
              <Lock className="h-4 w-4" />
              <span>{busy ? 'Signing in...' : 'Continue with Google Sign-In'}</span>
            </Button>
            <p className="text-center text-xs text-[#6B5478] dark:text-[#B59EC2]">
              Recommended instant sign-in. Verified server-side using Firebase Admin ID tokens.
            </p>
          </div>
        )}

        {tab === 'phone' && (
          <form onSubmit={handlePhoneProceed} className="mt-6 space-y-4">
            <div>
              <label htmlFor="anbu-phone-input" className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">
                Mobile Number (E.164 · India +91 or International)
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <Phone className="h-4 w-4 shrink-0 text-[#6B5478]" />
                <Input
                  id="anbu-phone-input"
                  type="tel"
                  autoComplete="tel"
                  inputMode="tel"
                  disabled={isPhoneSubmitting}
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (phoneOtpError) clearPhoneOtpError();
                  }}
                  placeholder="+91 98765 43210"
                />
              </div>
              <p className="mt-1 text-[11px] text-[#6B5478] dark:text-[#B59EC2]">
                Include country code (e.g. <code>+91 98765 43210</code>). Leading 0 is automatically formatted.
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#381B45]/10 bg-[#381B45]/4 px-3 py-2 text-[11px] dark:border-white/10 dark:bg-white/5">
              <span className="font-medium text-[#4A3654] dark:text-[#D5C3DE]">reCAPTCHA Mode</span>
              <div className="flex gap-1">
                <button
                  type="button"
                  disabled={isPhoneSubmitting}
                  onClick={() => setRecaptchaMode('invisible')}
                  className={`rounded-lg px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                    recaptchaMode === 'invisible'
                      ? 'bg-[#381B45] text-white dark:bg-[#FF647C]'
                      : 'text-[#6B5478] hover:text-[#381B45] dark:text-[#B59EC2]'
                  }`}
                >
                  Invisible
                </button>
                <button
                  type="button"
                  disabled={isPhoneSubmitting}
                  onClick={() => setRecaptchaMode('normal')}
                  className={`rounded-lg px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                    recaptchaMode === 'normal'
                      ? 'bg-[#381B45] text-white dark:bg-[#FF647C]'
                      : 'text-[#6B5478] hover:text-[#381B45] dark:text-[#B59EC2]'
                  }`}
                >
                  Visible Checkbox
                </button>
              </div>
            </div>

            <div
              id="anbu-recaptcha-container"
              className={recaptchaMode === 'normal' ? 'flex min-h-[78px] justify-center overflow-x-auto py-1' : ''}
            />

            {phoneOtpError && (
              <div
                role="alert"
                className="space-y-1.5 rounded-2xl border border-rose-500/35 bg-rose-50 p-3.5 text-xs text-rose-900 dark:border-rose-400/30 dark:bg-rose-950/40 dark:text-rose-100"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold">{phoneOtpError.title}</p>
                  <code className="rounded bg-rose-600/15 px-1.5 py-0.5 text-[10px] font-semibold">
                    {phoneOtpError.code}
                  </code>
                </div>
                <p className="leading-relaxed">{phoneOtpError.message}</p>
                <p className="text-[11px] opacity-90">{phoneOtpError.actionHint}</p>
                {(phoneOtpError.code === 'auth/recaptcha-timeout' ||
                  phoneOtpError.code === 'auth/captcha-check-failed') &&
                  recaptchaMode === 'invisible' && (
                    <button
                      type="button"
                      onClick={() => {
                        clearPhoneOtpError();
                        setRecaptchaMode('normal');
                      }}
                      className="mt-1 inline-block font-semibold text-rose-700 underline dark:text-rose-300 cursor-pointer"
                    >
                      Switch to Visible reCAPTCHA Checkbox →
                    </button>
                  )}
              </div>
            )}

            <div className="rounded-xl bg-[#381B45]/6 p-3 text-xs text-[#4A3654] dark:bg-white/8 dark:text-[#D5C3DE]">
              Secured by <strong>Firebase Phone Authentication</strong>. Real SMS delivery requires Phone Sign-In &amp;
              Authorized Domain enabled in Firebase Console (Blaze plan for live India SMS, or test phone numbers).
            </div>

            <Button type="submit" variant="secondary" size="lg" disabled={isPhoneSubmitting} className="w-full">
              {isPhoneSubmitting ? 'Verifying reCAPTCHA & Requesting SMS...' : 'Send 6-Digit OTP'}
            </Button>
          </form>
        )}

        {tab === 'email' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              try {
                await signInWithEmail(emailInput, passwordInput, emailMode);
              } catch {
                // error toast displayed in context
              } finally {
                setBusy(false);
              }
            }}
            className="mt-6 space-y-4"
          >
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#381B45]/6 p-1 dark:bg-white/8">
              <button
                type="button"
                onClick={() => setEmailMode('signin')}
                className={`min-h-[36px] rounded-lg text-xs font-medium cursor-pointer ${
                  emailMode === 'signin'
                    ? 'bg-white text-[#381B45] shadow-sm dark:bg-[#381B45] dark:text-white'
                    : 'text-[#6B5478] dark:text-[#C5B2D1]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setEmailMode('signup')}
                className={`min-h-[36px] rounded-lg text-xs font-medium cursor-pointer ${
                  emailMode === 'signup'
                    ? 'bg-white text-[#381B45] shadow-sm dark:bg-[#381B45] dark:text-white'
                    : 'text-[#6B5478] dark:text-[#C5B2D1]'
                }`}
              >
                Create Account
              </button>
            </div>
            <div>
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">
                Email Address
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <Mail className="h-4 w-4 text-[#6B5478]" />
                <Input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">
                Password (min 6 characters)
              </label>
              <Input
                type="password"
                required
                minLength={6}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5"
              />
            </div>
            <Button type="submit" variant="secondary" size="lg" disabled={busy} className="w-full">
              {busy
                ? 'Authenticating...'
                : emailMode === 'signup'
                ? 'Create Account with Email'
                : 'Sign In with Email'}
            </Button>
            <Button type="button" variant="outline" size="lg" disabled={busy} onClick={handleGoogle} className="w-full">
              Or Continue Instantly with Google
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
};

export const OtpVerificationScreen: React.FC = () => {
  const {
    setScreen,
    signInWithGoogle,
    verifyPhoneOtp,
    resendPhoneOtp,
    resetPhoneOtpFlow,
    clearRecaptchaVerifier,
    clearPhoneOtpError,
    maskedPendingPhone,
    hasPendingOtp,
    otpSending,
    otpSentAt,
    phoneOtpError,
    toast,
  } = useAnbu();

  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [verifying, setVerifying] = useState(false);
  const [cooldownSec, setCooldownSec] = useState(30);
  const inputRefs = React.useRef<Array<HTMLInputElement | null>>([]);

  // Redirect guard: never remain on OTP screen without a valid Firebase ConfirmationResult
  useEffect(() => {
    if (!hasPendingOtp) {
      setScreen('auth');
    }
  }, [hasPendingOtp, setScreen]);

  // 30-second resend countdown tied to otpSentAt
  useEffect(() => {
    const computeRemaining = () => {
      if (!otpSentAt) return 0;
      const elapsed = Math.floor((Date.now() - otpSentAt) / 1000);
      return Math.max(0, 30 - elapsed);
    };
    setCooldownSec(computeRemaining());
    const timer = setInterval(() => {
      setCooldownSec(computeRemaining());
    }, 1000);
    return () => clearInterval(timer);
  }, [otpSentAt]);

  useEffect(() => {
    return () => {
      clearRecaptchaVerifier('anbu-otp-resend-recaptcha');
    };
  }, [clearRecaptchaVerifier]);

  const updateDigit = (index: number, val: string) => {
    const cleaned = val.replace(/\D/g, '');
    if (phoneOtpError) clearPhoneOtpError();

    // Handle full 6-digit SMS autofill / paste
    if (cleaned.length > 1) {
      const next = ['', '', '', '', '', ''];
      for (let i = 0; i < 6; i += 1) {
        next[i] = cleaned[i] || '';
      }
      setDigits(next);
      const focusIdx = Math.min(5, cleaned.length - 1);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = cleaned;
    setDigits(next);
    if (cleaned && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (verifying || otpSending) return;
    const code = digits.join('');
    if (code.length < 6) {
      toast('Please enter the 6-digit OTP code.', 'error');
      return;
    }
    setVerifying(true);
    try {
      await verifyPhoneOtp(code);
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    if (cooldownSec > 0 || otpSending || verifying) return;
    try {
      const ok = await resendPhoneOtp('anbu-otp-resend-recaptcha', 'invisible');
      if (ok) {
        setDigits(['', '', '', '', '', '']);
        inputRefs.current[0]?.focus();
      }
    } catch {
      // Error displayed inline via phoneOtpError
    }
  };

  const handleChangePhone = () => {
    resetPhoneOtpFlow();
    setScreen('auth');
  };

  if (!hasPendingOtp) {
    return null;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FFF9F7] px-5 py-10 dark:bg-[#14091B]">
      <Card className="w-full max-w-md p-7">
        <button
          type="button"
          onClick={handleChangePhone}
          className="text-xs font-medium text-[#6B5478] hover:text-[#381B45] dark:text-[#B59EC2] cursor-pointer"
        >
          ← Change Phone Number
        </button>

        <h1 className="mt-4 font-display text-2xl font-semibold text-[#381B45] dark:text-[#FFF9F7]">
          OTP Verification · சரிபார்ப்பு
        </h1>
        <p className="mt-1 text-sm text-[#5E476B] dark:text-[#C5B2D1]">
          Verification code requested. Enter the 6-digit SMS code sent to{' '}
          <strong className="tabular-nums text-[#381B45] dark:text-[#E9B96E]">
            {maskedPendingPhone || 'your phone'}
          </strong>
          .
        </p>

        {phoneOtpError && (
          <div
            role="alert"
            className="mt-4 space-y-1 rounded-2xl border border-rose-500/35 bg-rose-50 p-3.5 text-xs text-rose-900 dark:border-rose-400/30 dark:bg-rose-950/40 dark:text-rose-100"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold">{phoneOtpError.title}</p>
              <code className="rounded bg-rose-600/15 px-1.5 py-0.5 text-[10px] font-semibold">
                {phoneOtpError.code}
              </code>
            </div>
            <p>{phoneOtpError.message}</p>
            <p className="text-[11px] opacity-90">{phoneOtpError.actionHint}</p>
          </div>
        )}

        <form onSubmit={handleVerify} className="mt-6">
          <div className="grid grid-cols-6 gap-2">
            {digits.map((d, idx) => (
              <input
                key={idx}
                ref={(el) => {
                  inputRefs.current[idx] = el;
                }}
                type="text"
                inputMode="numeric"
                autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                maxLength={6}
                aria-label={`OTP digit ${idx + 1}`}
                disabled={verifying || otpSending}
                value={d}
                onChange={(e) => updateDigit(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                className="h-12 w-full rounded-xl border border-[#381B45]/20 bg-[#FFF9F7] text-center text-lg font-semibold tabular-nums text-[#381B45] focus:border-[#FF647C] focus:outline-none dark:border-white/20 dark:bg-[#14091B] dark:text-white"
              />
            ))}
          </div>

          <Button
            type="submit"
            variant="secondary"
            size="lg"
            disabled={verifying || otpSending}
            className="mt-6 w-full"
          >
            {verifying ? 'Verifying 6-Digit OTP...' : 'Verify OTP'}
          </Button>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
            <button
              type="button"
              disabled={cooldownSec > 0 || otpSending || verifying}
              onClick={handleResend}
              className={`font-semibold transition-colors ${
                cooldownSec > 0 || otpSending
                  ? 'cursor-not-allowed text-[#6B5478]/60 dark:text-[#B59EC2]/50'
                  : 'cursor-pointer text-[#FF647C] hover:underline'
              }`}
            >
              {otpSending
                ? 'Requesting new SMS...'
                : cooldownSec > 0
                ? `Resend OTP in ${cooldownSec}s`
                : 'Resend OTP'}
            </button>

            <button
              type="button"
              onClick={handleChangePhone}
              className="font-medium text-[#381B45] hover:underline dark:text-[#E9B96E] cursor-pointer"
            >
              Change phone number
            </button>
          </div>

          <div id="anbu-otp-resend-recaptcha" className="mt-2" />

          <Button type="button" variant="outline" size="lg" onClick={signInWithGoogle} className="mt-4 w-full">
            Use Live Google Sign-In Instead
          </Button>
        </form>
      </Card>
    </div>
  );
};

export const AgeConfirmationScreen: React.FC = () => {
  const { apiFetch, refreshMe, saveLanguagePreferences, languageDraft, setScreen, toast, lang } = useAnbu();
  const [dob, setDob] = useState('1998-06-15');
  const [accept18, setAccept18] = useState(true);
  const [acceptDpdp, setAcceptDpdp] = useState(true);
  const [saving, setSaving] = useState(false);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/api/me/age-confirm', {
        method: 'POST',
        body: JSON.stringify({
          dateOfBirth: dob,
          acceptTerms18Plus: accept18,
          acceptDpdp: acceptDpdp,
          languagePref: lang,
        }),
      });
      await saveLanguagePreferences({
        ...languageDraft,
        interfaceLanguage: lang,
      });
      await refreshMe();
      toast('Age & privacy consent confirmed. Tell us what kind of connection you are looking for!', 'success');
      setScreen('connection_purpose');
    } catch (error: unknown) {
      toast(error instanceof Error ? error.message : 'Unable to confirm age.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FFF9F7] px-5 py-10 dark:bg-[#14091B]">
      <Card className="w-full max-w-lg p-7">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FF647C]/15 text-[#FF647C]">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-semibold text-[#381B45] dark:text-[#FFF9F7]">
          Confirm You Are 18+ · வயது உறுதிப்படுத்தல்
        </h1>
        <p className="mt-1 text-sm text-[#5E476B] dark:text-[#C5B2D1]">
          ANBU is strictly for adults aged 18 and above. Your exact birth date stays private—only your age is displayed.
        </p>

        <form onSubmit={handleConfirm} className="mt-6 space-y-5">
          <div>
            <label htmlFor="dob" className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">
              Date of Birth (Mandatory)
            </label>
            <Input
              id="dob"
              type="date"
              required
              max={new Date(Date.now() - 18 * 365.25 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]}
              value={dob}
              onChange={(e) => setDob(e.target.value)}
              className="mt-1.5"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#381B45]/10 p-4 dark:border-white/10">
            <input
              type="checkbox"
              checked={accept18}
              onChange={(e) => setAccept18(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#FF647C]"
            />
            <span className="text-xs leading-relaxed text-[#4A3654] dark:text-[#D5C3DE]">
              I confirm I am at least <strong>18 years old</strong> and agree to ANBU’s Community Safety Guidelines
              (zero tolerance for harassment, scams, or impersonation).
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#381B45]/10 p-4 dark:border-white/10">
            <input
              type="checkbox"
              checked={acceptDpdp}
              onChange={(e) => setAcceptDpdp(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#FF647C]"
            />
            <span className="text-xs leading-relaxed text-[#4A3654] dark:text-[#D5C3DE]">
              I consent to minimal personal data processing in line with India’s{' '}
              <strong>Digital Personal Data Protection (DPDP)</strong> framework. I can export or delete my account
              anytime in Privacy & Safety.
            </span>
          </label>

          <Button type="submit" variant="primary" size="lg" disabled={saving || !accept18 || !acceptDpdp} className="w-full">
            {saving ? 'Confirming...' : 'Confirm 18+ & Continue'}
          </Button>
        </form>
      </Card>
    </div>
  );
};
