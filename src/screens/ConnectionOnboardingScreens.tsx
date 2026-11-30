import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Check,
  Globe2,
  Heart,
  HeartHandshake,
  Lock,
  MessageCircle,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAnbu } from '../context/AnbuContext.tsx';
import {
  CONNECTION_PURPOSES,
  GENDER_IDENTITIES,
  GENDER_PREFERENCES,
  INDIAN_LANGUAGES,
  INDIAN_STATES,
  TAMIL_CITIES,
} from '../lib/constants.ts';
import { Button, Card, Input, ToggleSwitch } from '../components/ui/Primitives.tsx';

const PURPOSE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  friendship: Users,
  dating: Heart,
  serious: HeartHandshake,
  partner: Sparkles,
  casual: MessageCircle,
  social: Globe2,
};

export const ConnectionPurposeScreen: React.FC = () => {
  const { me, saveConnectionPreferences, setScreen, darkMode, toast, t } = useAnbu();
  const prefersReducedMotion = useReducedMotion();

  const initialPurposes =
    me?.profile?.connectionPurposes && me.profile.connectionPurposes.length > 0
      ? me.profile.connectionPurposes
      : ['friendship', 'dating', 'serious'];

  const [selected, setSelected] = useState<string[]>(initialPurposes);
  const [saving, setSaving] = useState(false);

  const togglePurpose = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const handleContinue = async () => {
    const finalSelection = selected.length > 0 ? selected : ['friendship', 'dating'];
    setSaving(true);
    try {
      await saveConnectionPreferences({ connectionPurposes: finalSelection });
      toast('Connection purpose saved.', 'success');
      setScreen('gender_identity');
    } catch (error: unknown) {
      toast(error instanceof Error ? error.message : 'Unable to save connection purpose.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 py-4 pb-10">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#FF647C]">
            {t('Onboarding · Step 1 of 3', 'வழிகாட்டி · படி 1 / 3')}
          </p>
          <h1 className="mt-1 font-display text-2xl font-semibold text-[#381B45] dark:text-[#FFF9F7] sm:text-3xl">
            What kind of connection are you looking for?
          </h1>
          <p className="tamil-text mt-1 text-sm text-[#5E476B] dark:text-[#C5B2D1]">
            Choose the connection that feels right for you. · உங்களுக்குப் பொருத்தமான உறவு வகையைத் தேர்ந்தெடுக்கவும்.
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setScreen('gender_identity')}>
          Skip
        </Button>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2">
        {CONNECTION_PURPOSES.map((item, idx) => {
          const active = selected.includes(item.id);
          const isFriendship = item.category === 'friendship';
          const Icon = PURPOSE_ICONS[item.id] || Heart;

          const targetBg = active
            ? isFriendship
              ? darkMode
                ? 'rgba(233, 185, 110, 0.18)'
                : 'rgba(233, 185, 110, 0.16)'
              : darkMode
              ? 'rgba(255, 100, 124, 0.18)'
              : 'rgba(255, 100, 124, 0.12)'
            : darkMode
            ? '#1F1029'
            : '#FFFFFF';

          const targetBorder = active
            ? isFriendship
              ? '#E9B96E'
              : '#FF647C'
            : darkMode
            ? 'rgba(255, 255, 255, 0.10)'
            : 'rgba(56, 27, 69, 0.12)';

          return (
            <motion.button
              key={item.id}
              type="button"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{
                opacity: 1,
                y: 0,
                scale: active && !prefersReducedMotion ? 1.015 : 1,
                backgroundColor: targetBg,
                borderColor: targetBorder,
              }}
              whileHover={prefersReducedMotion ? undefined : { scale: active ? 1.02 : 1.01 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
              transition={{
                opacity: { duration: 0.2, delay: idx * 0.03 },
                y: { duration: 0.2, delay: idx * 0.03 },
                scale: { type: 'spring', stiffness: 360, damping: 26 },
                backgroundColor: { duration: 0.22, ease: [0.16, 1, 0.3, 1] },
                borderColor: { duration: 0.2 },
              }}
              onClick={() => togglePurpose(item.id)}
              aria-pressed={active}
              className={`group flex flex-col justify-between rounded-3xl border p-5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF647C] ${
                active ? 'shadow-sm' : ''
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <motion.div
                    animate={
                      prefersReducedMotion
                        ? undefined
                        : {
                            scale: active ? 1.06 : 1,
                            backgroundColor: active
                              ? isFriendship
                                ? '#E9B96E'
                                : '#FF647C'
                              : darkMode
                              ? 'rgba(255, 255, 255, 0.09)'
                              : 'rgba(56, 27, 69, 0.08)',
                          }
                    }
                    transition={{ duration: 0.2 }}
                    className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
                      active
                        ? isFriendship
                          ? 'text-[#24102E]'
                          : 'text-white'
                        : 'text-[#381B45] dark:text-[#E9B96E]'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </motion.div>
                  <motion.div
                    animate={prefersReducedMotion ? undefined : { scale: active ? 1 : 0.9 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 25 }}
                    className={`flex h-6 w-6 items-center justify-center rounded-full border transition-colors ${
                      active
                        ? 'border-[#381B45] bg-[#381B45] text-white dark:border-[#E9B96E] dark:bg-[#E9B96E] dark:text-[#24102E]'
                        : 'border-[#381B45]/20 dark:border-white/20'
                    }`}
                  >
                    {active && <Check className="h-3.5 w-3.5" />}
                  </motion.div>
                </div>

                <h2 className="mt-4 font-display text-base font-semibold text-[#381B45] dark:text-[#FFF9F7]">
                  {item.titleEn}{' '}
                  <span className="tamil-text text-xs font-medium text-[#6B5478] dark:text-[#E9B96E]">
                    · {item.titleTa}
                  </span>
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5E476B] dark:text-[#C5B2D1]">{item.descEn}</p>
                <p className="tamil-text mt-1 text-[11px] text-[#7E678A] dark:text-[#B59EC2]">{item.descTa}</p>
              </div>
            </motion.button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <p className="text-xs tabular-nums text-[#6B5478] dark:text-[#B59EC2]">
          {selected.length} selected · You can select multiple purposes and change them anytime in Settings.
        </p>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => setScreen('gender_identity')}>
            Skip for Now
          </Button>
          <Button variant="primary" size="lg" disabled={saving} onClick={handleContinue}>
            <span>{saving ? 'Saving...' : 'Continue'}</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export const GenderIdentityOnboardingScreen: React.FC = () => {
  const { me, saveConnectionPreferences, setScreen, darkMode, toast, t } = useAnbu();
  const prefersReducedMotion = useReducedMotion();

  const [genderIdentity, setGenderIdentity] = useState(me?.profile?.genderIdentity || 'Prefer not to say');
  const [genderSelfDescription, setGenderSelfDescription] = useState(me?.profile?.genderSelfDescription || '');
  const [showGenderIdentity, setShowGenderIdentity] = useState(Boolean(me?.profile?.showGenderIdentity));
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveConnectionPreferences({
        genderIdentity,
        genderSelfDescription:
          genderIdentity === 'Prefer to self-describe' ? genderSelfDescription.trim() || null : null,
        showGenderIdentity,
      });
      toast('Gender identity saved to your profile.', 'success');
      setScreen('gender_preference');
    } catch (error: unknown) {
      toast(error instanceof Error ? error.message : 'Unable to save gender identity.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 py-4 pb-10">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#FF647C]">
            {t('Onboarding · Step 2 of 3', 'வழிகாட்டி · படி 2 / 3')}
          </p>
          <h1 className="mt-1 font-display text-2xl font-semibold text-[#381B45] dark:text-[#FFF9F7] sm:text-3xl">
            How do you identify? · உங்கள் பாலின அடையாளம்
          </h1>
          <p className="mt-1 text-sm text-[#5E476B] dark:text-[#C5B2D1]">
            ANBU respects how you describe yourself and uses this strictly for mutual matching—never inferred from names or photos.
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setScreen('connection_purpose')}>
          ← Back
        </Button>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <Card className="space-y-5">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-[#381B45] dark:text-[#FFF9F7]">
            <UserCheck className="h-4 w-4 text-[#FF647C]" />
            <span>Select Your Gender Identity</span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {GENDER_IDENTITIES.map((opt) => {
              const active = genderIdentity === opt.value;
              const targetBg = active
                ? darkMode
                  ? 'rgba(233, 185, 110, 0.18)'
                  : '#381B45'
                : darkMode
                ? '#14091B'
                : '#FFF9F7';
              const targetBorder = active
                ? darkMode
                  ? '#E9B96E'
                  : '#381B45'
                : darkMode
                ? 'rgba(255, 255, 255, 0.15)'
                : 'rgba(56, 27, 69, 0.15)';

              return (
                <motion.button
                  key={opt.value}
                  type="button"
                  animate={{
                    scale: active && !prefersReducedMotion ? 1.015 : 1,
                    backgroundColor: targetBg,
                    borderColor: targetBorder,
                  }}
                  whileHover={prefersReducedMotion ? undefined : { scale: 1.01 }}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
                  transition={{
                    scale: { type: 'spring', stiffness: 360, damping: 26 },
                    backgroundColor: { duration: 0.2 },
                    borderColor: { duration: 0.2 },
                  }}
                  onClick={() => setGenderIdentity(opt.value)}
                  aria-pressed={active}
                  className={`flex min-h-[56px] items-center justify-between rounded-2xl border px-4 py-3 text-left text-xs cursor-pointer ${
                    active ? 'text-white dark:text-[#FFF9F7]' : 'text-[#23102B] dark:text-[#F8EFFB]'
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold">{opt.en}</p>
                    <p className="tamil-text mt-0.5 text-[11px] opacity-80">{opt.ta}</p>
                  </div>
                  <div
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                      active
                        ? 'border-white/40 bg-[#FF647C] text-white dark:border-[#E9B96E] dark:bg-[#E9B96E] dark:text-[#24102E]'
                        : 'border-[#381B45]/20 dark:border-white/20'
                    }`}
                  >
                    {active && <Check className="h-3.5 w-3.5" />}
                  </div>
                </motion.button>
              );
            })}
          </div>

          {genderIdentity === 'Prefer to self-describe' && (
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
            >
              <label htmlFor="self-describe-gender" className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">
                Optional self-description
              </label>
              <Input
                id="self-describe-gender"
                value={genderSelfDescription}
                onChange={(e) => setGenderSelfDescription(e.target.value)}
                maxLength={60}
                placeholder="How you describe your gender identity (optional)"
                className="mt-1.5"
              />
            </motion.div>
          )}

          <div className="border-t border-[#381B45]/10 pt-3 dark:border-white/10">
            <ToggleSwitch
              checked={showGenderIdentity}
              onChange={setShowGenderIdentity}
              label="Display my gender identity on my public profile"
              description="Off by default — your gender identity stays private even while used for mutual preference matching."
            />
          </div>

          <div className="flex items-start gap-2.5 rounded-2xl bg-[#381B45]/5 p-3.5 text-xs text-[#4A3654] dark:bg-white/6 dark:text-[#D5C3DE]">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#FF647C]" />
            <p>
              Saved securely to your ANBU profile. You can update your identity or privacy visibility anytime in Profile Settings.
            </p>
          </div>
        </Card>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button type="button" variant="outline" onClick={() => setScreen('gender_preference')}>
            Skip for Now
          </Button>
          <Button type="submit" variant="primary" size="lg" disabled={saving}>
            <span>{saving ? 'Saving Identity...' : 'Save & Continue'}</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </div>
  );
};

export const GenderPreferenceOnboardingScreen: React.FC = () => {
  const { me, saveConnectionPreferences, setScreen, darkMode, toast, t } = useAnbu();
  const prefersReducedMotion = useReducedMotion();

  const [preferredGender, setPreferredGender] = useState<string>(
    me?.preferences?.preferredGenders?.[0] || me?.profile?.datingPreferences?.[0] || 'Everyone'
  );
  const [minAge, setMinAge] = useState(me?.preferences?.minAge ?? 21);
  const [maxAge, setMaxAge] = useState(me?.preferences?.maxAge ?? 36);
  const [preferredLanguage, setPreferredLanguage] = useState(
    me?.preferences?.preferredLanguages?.[0] || me?.profile?.preferredLanguage || 'Tamil'
  );
  const [state, setState] = useState(me?.preferences?.preferredStates?.[0] || me?.profile?.state || 'Tamil Nadu');
  const [city, setCity] = useState(me?.profile?.city || 'Chennai');
  const [crossStateMatching, setCrossStateMatching] = useState(me?.preferences?.crossStateMatching ?? true);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (minAge < 18 || maxAge < minAge) {
      toast('Age range must be 18+ and minimum age cannot exceed maximum age.', 'error');
      return;
    }

    setSaving(true);
    try {
      await saveConnectionPreferences({
        preferredGenders: [preferredGender],
        minAge: Math.max(18, minAge),
        maxAge: Math.max(minAge, maxAge),
        preferredLanguage,
        preferredLanguages: Array.from(new Set([preferredLanguage, 'English'])),
        state,
        city,
        preferredStates: [state],
        crossStateMatching,
      });

      toast('Connection preferences saved across sessions.', 'success');
      setScreen('discover');
    } catch (error: unknown) {
      toast(error instanceof Error ? error.message : 'Unable to save preferences.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 py-4 pb-10">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#FF647C]">
            {t('Onboarding · Step 3 of 3', 'வழிகாட்டி · படி 3 / 3')}
          </p>
          <h1 className="mt-1 font-display text-2xl font-semibold text-[#381B45] dark:text-[#FFF9F7] sm:text-3xl">
            Who would you like to connect with?
          </h1>
          <p className="tamil-text mt-1 text-sm text-[#5E476B] dark:text-[#C5B2D1]">
            யாரோடு இணைய விரும்புகிறீர்கள்? Profiles always respect mutual gender, age, language, and regional preferences.
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setScreen('gender_identity')}>
          ← Back
        </Button>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Preferred Gender */}
        <Card className="space-y-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#381B45] dark:text-[#FFF9F7]">
              01. Preferred Gender
            </h2>
            <p className="mt-0.5 text-xs text-[#6B5478] dark:text-[#B59EC2]">
              Change this anytime in Settings. ANBU never infers gender from names or photos.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {GENDER_PREFERENCES.map((opt) => {
              const active = preferredGender === opt.value;
              return (
                <motion.button
                  key={opt.value}
                  type="button"
                  animate={{
                    scale: active && !prefersReducedMotion ? 1.02 : 1,
                    backgroundColor: active ? '#FF647C' : darkMode ? '#14091B' : '#FFF9F7',
                    borderColor: active
                      ? '#FF647C'
                      : darkMode
                      ? 'rgba(255, 255, 255, 0.15)'
                      : 'rgba(56, 27, 69, 0.15)',
                  }}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                  transition={{ duration: 0.18 }}
                  onClick={() => setPreferredGender(opt.value)}
                  aria-pressed={active}
                  className={`flex min-h-[64px] flex-col items-center justify-center rounded-2xl border p-3 text-center cursor-pointer ${
                    active ? 'text-white shadow-sm' : 'text-[#381B45] dark:text-[#F8EFFB]'
                  }`}
                >
                  <span className="text-sm font-semibold">{opt.en}</span>
                  <span className="tamil-text mt-0.5 text-[11px] opacity-85">{opt.ta}</span>
                </motion.button>
              );
            })}
          </div>
        </Card>

        {/* Age Range, Language & Location */}
        <Card className="space-y-5">
          <h2 className="font-display text-lg font-semibold text-[#381B45] dark:text-[#FFF9F7]">
            02. Age Range (18+), Preferred Language &amp; Location
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Minimum Age (18+)</label>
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
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Preferred Language</label>
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#381B45]/15 bg-[#FFF9F7] px-3 text-sm dark:border-white/15 dark:bg-[#14091B]"
              >
                {INDIAN_LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Preferred Indian State</label>
              <select
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#381B45]/15 bg-[#FFF9F7] px-3 text-sm dark:border-white/15 dark:bg-[#14091B]"
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">City (Approximate Location)</label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#381B45]/15 bg-[#FFF9F7] px-3 text-sm dark:border-white/15 dark:bg-[#14091B]"
              >
                {TAMIL_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <ToggleSwitch
            checked={crossStateMatching}
            onChange={setCrossStateMatching}
            label="Allow cross-state connections across India"
            description="When enabled, ANBU recommends compatible profiles from other Indian states alongside your preferred state."
          />

          <div className="flex items-start gap-2.5 rounded-2xl bg-[#381B45]/5 p-3.5 text-xs text-[#4A3654] dark:bg-white/6 dark:text-[#D5C3DE]">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#FF647C]" />
            <p>
              Your preferences persist across sessions and are protected by private server-side access checks. Profiles appear only when both people meet each other&apos;s mutual age, gender, purpose, and regional preferences.
            </p>
          </div>
        </Card>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button type="button" variant="outline" onClick={() => setScreen('profile_create')}>
            Complete Full Profile First
          </Button>
          <Button type="submit" variant="secondary" size="lg" disabled={saving}>
            <span>{saving ? 'Saving Preferences...' : 'Discover My Matches ❤️'}</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </div>
  );
};
