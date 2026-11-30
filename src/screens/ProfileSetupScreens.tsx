import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Eye,
  EyeOff,
  Mic,
  Sparkles,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAnbu } from '../context/AnbuContext.tsx';
import {
  ASSET_IMAGES,
  COMMUNICATION_STYLES,
  FESTIVAL_PROMPTS,
  GENDER_IDENTITIES,
  GENDER_PREFERENCES,
  getDistrictsForState,
  INDIAN_STATES,
  INTEREST_CATALOG,
  MANASU_MATCH_QUESTIONS,
  RELATIONSHIP_INTENTIONS,
  TAMIL_CITIES,
  TAMIL_PROFICIENCY_LEVELS,
} from '../lib/constants.ts';
import {
  Button,
  Card,
  CompatibilityRing,
  Input,
  SafeImage,
  Textarea,
  ToggleSwitch,
} from '../components/ui/Primitives.tsx';

export const ProfileCreationScreen: React.FC = () => {
  const { me, apiFetch, refreshMe, setScreen, toast } = useAnbu();
  const p = me?.profile;

  const [displayName, setDisplayName] = useState(p?.displayName || '');
  const [genderIdentity, setGenderIdentity] = useState(p?.genderIdentity || 'Prefer not to say');
  const [genderSelfDescription, setGenderSelfDescription] = useState(p?.genderSelfDescription || '');
  const [datingPrefs, setDatingPrefs] = useState<string[]>(p?.datingPreferences || ['Everyone']);
  const [stateName, setStateName] = useState(p?.state || 'Tamil Nadu');
  const [city, setCity] = useState(p?.city || 'Chennai');
  const [tamilProficiency, setTamilProficiency] = useState(p?.tamilProficiency || TAMIL_PROFICIENCY_LEVELS[0]);
  const [nativeDistrict, setNativeDistrict] = useState(p?.nativeDistrict || '');
  const stateDistricts = getDistrictsForState(stateName);
  const [education, setEducation] = useState(p?.education || '');
  const [profession, setProfession] = useState(p?.profession || '');
  const [intention, setIntention] = useState(p?.relationshipIntention || RELATIONSHIP_INTENTIONS[0].value);
  const [communicationStyle, setCommunicationStyle] = useState(p?.communicationStyle || COMMUNICATION_STYLES[0]);
  const [diet, setDiet] = useState(p?.lifestyle?.diet || 'Vegetarian');
  const [familyValues, setFamilyValues] = useState(p?.lifestyle?.familyValues || 'Warm & Modern');
  const [bio, setBio] = useState(p?.bio || '');
  const [festivalPrompt, setFestivalPrompt] = useState(p?.festivalPrompt || '');
  const [playlistUrl, setPlaylistUrl] = useState(p?.playlistUrl || '');
  const [voiceTranscript, setVoiceTranscript] = useState(p?.voiceTranscript || '');
  const [voiceIntroUrl, setVoiceIntroUrl] = useState<string | null>(p?.voiceIntroUrl || null);
  const [voiceConsent, setVoiceConsent] = useState(Boolean(p?.voiceConsent));
  const [hiddenFields, setHiddenFields] = useState<string[]>(p?.hiddenFields || []);
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(me?.interests?.map((i) => i.slug) || []);

  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const [aiBioLoading, setAiBioLoading] = useState(false);
  const [bioOptions, setBioOptions] = useState<Array<{ label: string; bio: string }>>([]);
  const [voiceTopics, setVoiceTopics] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!recording) return;
    const id = setInterval(() => {
      setRecordSeconds((s) => {
        if (s >= 19) {
          mediaRecRef.current?.stop();
          setRecording(false);
          return 20;
        }
        return s + 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [recording]);

  const toggleRecording = async () => {
    if (recording) {
      mediaRecRef.current?.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === 'string') {
            setVoiceIntroUrl(reader.result);
            toast('20s voice introduction recorded. Add your approved transcript below.', 'success');
          }
        };
        reader.readAsDataURL(blob);
      };
      mediaRecRef.current = rec;
      setRecordSeconds(0);
      rec.start();
      setRecording(true);
    } catch {
      toast('Microphone permission denied or unavailable on this device.', 'error');
    }
  };

  const toggleHidden = (field: string) => {
    setHiddenFields((prev) => (prev.includes(field) ? prev.filter((f) => f !== field) : [...prev, field]));
  };

  const toggleInterest = (slug: string) => {
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : prev.length < 8 ? [...prev, slug] : prev
    );
  };

  const handleAiBio = async (tone: 'warm' | 'witty' | 'poetic_tamil') => {
    setAiBioLoading(true);
    try {
      const res = await apiFetch<{ suggestions: Array<{ label: string; bio: string }> }>('/api/ai/bio-assist', {
        method: 'POST',
        body: JSON.stringify({ tone }),
      });
      setBioOptions(res.suggestions || []);
    } catch (error: unknown) {
      toast(error instanceof Error ? error.message : 'AI bio assistant unavailable.', 'error');
    } finally {
      setAiBioLoading(false);
    }
  };

  const handleVoiceTopics = async () => {
    if (voiceTranscript.trim().length < 10) {
      toast('Write your approved voice transcript first (at least 10 characters).', 'info');
      return;
    }
    try {
      const res = await apiFetch<{ topics: string[] }>('/api/ai/voice-topics', {
        method: 'POST',
        body: JSON.stringify({ transcript: voiceTranscript }),
      });
      setVoiceTopics(res.topics || []);
    } catch (error: unknown) {
      toast(error instanceof Error ? error.message : 'Could not generate voice topics.', 'error');
    }
  };

  const handleSave = async (e: React.FormEvent, goNext?: boolean) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/api/me/profile', {
        method: 'PUT',
        body: JSON.stringify({
          displayName,
          genderIdentity,
          genderSelfDescription:
            genderIdentity === 'Prefer to self-describe' ? genderSelfDescription.trim() || null : null,
          datingPreferences: datingPrefs,
          state: stateName,
          city,
          tamilProficiency,
          nativeDistrict: nativeDistrict || null,
          education: education || null,
          profession: profession || null,
          relationshipIntention: intention,
          communicationStyle,
          lifestyle: { diet, familyValues },
          bio,
          festivalPrompt: festivalPrompt || null,
          playlistUrl: playlistUrl.trim() || null,
          voiceIntroUrl,
          voiceTranscript: voiceTranscript.trim() || null,
          voiceConsent,
          hiddenFields,
        }),
      });
      await apiFetch('/api/me/interests', {
        method: 'PUT',
        body: JSON.stringify({ slugs: selectedSlugs }),
      });
      await refreshMe();
      toast('Profile saved cleanly to PostgreSQL.', 'success');
      if (goNext) setScreen('photo_upload');
    } catch (error: unknown) {
      toast(error instanceof Error ? error.message : 'Failed to save profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#381B45] dark:text-[#FFF9F7] sm:text-3xl">
            Build Your Profile · சுயவிவரம்
          </h1>
          <p className="mt-1 text-sm text-[#5E476B] dark:text-[#C5B2D1]">
            Share what matters to you. Optional cultural and career fields can be hidden anytime.
          </p>
        </div>
        <CompatibilityRing score={me?.profile?.completenessScore || 25} label="Profile strength" />
      </div>

      <form onSubmit={(e) => handleSave(e, true)} className="space-y-6">
        <Card className="space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#381B45] dark:text-[#FFF9F7]">
            01. Identity & Tamil Roots
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Display Name</label>
              <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} required className="mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Indian State / UT</label>
              <select
                value={stateName}
                onChange={(e) => {
                  const nextState = e.target.value;
                  setStateName(nextState);
                  const nextDistricts = getDistrictsForState(nextState);
                  if (nextDistricts.length > 0 && !nextDistricts.includes(nativeDistrict)) {
                    setNativeDistrict(nextDistricts[0]);
                  }
                }}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#381B45]/15 bg-[#FFF9F7] px-3 text-sm dark:border-white/15 dark:bg-[#14091B]"
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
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
            <div>
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Gender Identity</label>
              <select
                value={genderIdentity}
                onChange={(e) => setGenderIdentity(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#381B45]/15 bg-[#FFF9F7] px-3 text-sm dark:border-white/15 dark:bg-[#14091B]"
              >
                {GENDER_IDENTITIES.map((g) => (
                  <option key={g.value} value={g.value}>
                    {g.en} · {g.ta}
                  </option>
                ))}
              </select>
              {genderIdentity === 'Prefer to self-describe' && (
                <Input
                  value={genderSelfDescription}
                  onChange={(e) => setGenderSelfDescription(e.target.value)}
                  placeholder="How do you describe your gender?"
                  className="mt-2"
                />
              )}
            </div>
            <div>
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Interested In</label>
              <div className="mt-1 flex flex-wrap gap-2">
                {GENDER_PREFERENCES.map((opt) => {
                  const legacyMatch =
                    (opt.value === 'Women' && datingPrefs.includes('Woman')) ||
                    (opt.value === 'Men' && datingPrefs.includes('Man'));
                  const active = datingPrefs.includes(opt.value) || legacyMatch;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        setDatingPrefs((prev) => {
                          const normalized = prev.map((x) =>
                            x === 'Woman' ? 'Women' : x === 'Man' ? 'Men' : x
                          );
                          if (opt.value === 'Everyone') {
                            return normalized.includes('Everyone') ? [] : ['Everyone'];
                          }
                          const withoutEveryone = normalized.filter((x) => x !== 'Everyone');
                          return withoutEveryone.includes(opt.value)
                            ? withoutEveryone.filter((x) => x !== opt.value)
                            : [...withoutEveryone, opt.value];
                        })
                      }
                      className={`min-h-[40px] rounded-xl px-3.5 text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#381B45] text-white dark:bg-[#FF647C]'
                          : 'border border-[#381B45]/15 text-[#4A3654] dark:border-white/15 dark:text-[#D5C3DE]'
                      }`}
                    >
                      {opt.en}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Tamil Proficiency</label>
              <select
                value={tamilProficiency}
                onChange={(e) => setTamilProficiency(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#381B45]/15 bg-[#FFF9F7] px-3 text-sm dark:border-white/15 dark:bg-[#14091B]"
              >
                {TAMIL_PROFICIENCY_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">
                  Native District (Optional)
                </label>
                <button
                  type="button"
                  onClick={() => toggleHidden('nativeDistrict')}
                  className="inline-flex items-center gap-1 text-[11px] text-[#6B5478] hover:text-[#381B45] dark:text-[#B59EC2] cursor-pointer"
                >
                  {hiddenFields.includes('nativeDistrict') ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {hiddenFields.includes('nativeDistrict') ? 'Hidden' : 'Visible'}
                </button>
              </div>
              {stateDistricts.length > 0 ? (
                <select
                  value={stateDistricts.includes(nativeDistrict) ? nativeDistrict : ''}
                  onChange={(e) => setNativeDistrict(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#381B45]/15 bg-[#FFF9F7] px-3 text-sm dark:border-white/15 dark:bg-[#14091B]"
                >
                  <option value="">Select district in {stateName}</option>
                  {stateDistricts.map((dist) => (
                    <option key={dist} value={dist}>
                      {dist}
                    </option>
                  ))}
                </select>
              ) : (
                <Input
                  value={nativeDistrict}
                  onChange={(e) => setNativeDistrict(e.target.value)}
                  placeholder="e.g., Thanjavur, Madurai, Ernakulam, Guntur"
                  className="mt-1"
                />
              )}
            </div>
          </div>
        </Card>

        <Card className="space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#381B45] dark:text-[#FFF9F7]">
            02. Career, Intentions & Lifestyle
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Profession</label>
                <button
                  type="button"
                  onClick={() => toggleHidden('profession')}
                  className="inline-flex items-center gap-1 text-[11px] text-[#6B5478] cursor-pointer"
                >
                  {hiddenFields.includes('profession') ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {hiddenFields.includes('profession') ? 'Hidden' : 'Visible'}
                </button>
              </div>
              <Input value={profession} onChange={(e) => setProfession(e.target.value)} placeholder="e.g., Architect, Software Engineer" className="mt-1" />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Education</label>
                <button
                  type="button"
                  onClick={() => toggleHidden('education')}
                  className="inline-flex items-center gap-1 text-[11px] text-[#6B5478] cursor-pointer"
                >
                  {hiddenFields.includes('education') ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {hiddenFields.includes('education') ? 'Hidden' : 'Visible'}
                </button>
              </div>
              <Input value={education} onChange={(e) => setEducation(e.target.value)} placeholder="e.g., Anna University" className="mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Relationship Intention</label>
              <select
                value={intention}
                onChange={(e) => setIntention(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#381B45]/15 bg-[#FFF9F7] px-3 text-sm dark:border-white/15 dark:bg-[#14091B]"
              >
                {RELATIONSHIP_INTENTIONS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.en} · {item.ta}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Communication Style</label>
              <select
                value={communicationStyle}
                onChange={(e) => setCommunicationStyle(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#381B45]/15 bg-[#FFF9F7] px-3 text-sm dark:border-white/15 dark:bg-[#14091B]"
              >
                {COMMUNICATION_STYLES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Diet Preference</label>
              <Input value={diet} onChange={(e) => setDiet(e.target.value)} placeholder="Vegetarian / Non-Veg / Eggetarian" className="mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Family & Living Outlook</label>
              <Input value={familyValues} onChange={(e) => setFamilyValues(e.target.value)} placeholder="Close-knit & Modern" className="mt-1" />
            </div>
          </div>
        </Card>

        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-[#381B45] dark:text-[#FFF9F7]">
              03. Bio, Tamil Culture Connect & Interests
            </h2>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="sm" disabled={aiBioLoading} onClick={() => handleAiBio('warm')}>
                <Sparkles className="h-3.5 w-3.5 text-[#FF647C]" />
                <span>{aiBioLoading ? 'Writing...' : 'AI Bio Assist (Warm)'}</span>
              </Button>
              <Button type="button" variant="outline" size="sm" disabled={aiBioLoading} onClick={() => handleAiBio('poetic_tamil')}>
                <span>Tamil Poetic Bio</span>
              </Button>
            </div>
          </div>

          {bioOptions.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-3">
              {bioOptions.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setBio(opt.bio);
                    setBioOptions([]);
                  }}
                  className="rounded-2xl border border-[#FF647C]/30 bg-[#FF647C]/5 p-3 text-left text-xs hover:bg-[#FF647C]/10 cursor-pointer"
                >
                  <p className="font-semibold text-[#381B45] dark:text-[#E9B96E]">{opt.label}</p>
                  <p className="mt-1 text-[#4A3654] dark:text-[#E8DCF0]">{opt.bio}</p>
                </button>
              ))}
            </div>
          )}

          <Textarea
            rows={4}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell someone what a good Sunday feels like, your favorite Tamil movie or coffee spot..."
          />

          <div>
            <p className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">
              Select up to 8 Tamil Culture & Lifestyle Interests ({selectedSlugs.length}/8)
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {INTEREST_CATALOG.map((item) => {
                const active = selectedSlugs.includes(item.slug);
                return (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() => toggleInterest(item.slug)}
                    className={`min-h-[38px] rounded-xl px-3 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#381B45] text-white dark:bg-[#FF647C]'
                        : 'border border-[#381B45]/15 bg-[#FFF9F7] text-[#4A3654] dark:border-white/15 dark:bg-[#14091B] dark:text-[#D5C3DE]'
                    }`}
                  >
                    {item.labelEn} · <span className="tamil-text">{item.labelTa}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">
                Optional Festival Prompt ({FESTIVAL_PROMPTS[0].ta})
              </label>
              <Input
                value={festivalPrompt}
                onChange={(e) => setFestivalPrompt(e.target.value)}
                placeholder="Share a Pongal, Margazhi, or Deepavali favorite..."
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">
                Shared Music Playlist Link (Optional)
              </label>
              <Input
                value={playlistUrl}
                onChange={(e) => setPlaylistUrl(e.target.value)}
                placeholder="https://open.spotify.com/playlist/..."
                className="mt-1"
              />
            </div>
          </div>
        </Card>

        <Card className="space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#381B45] dark:text-[#FFF9F7]">
            04. Voice Vibe Introduction (20s Max · Consent Controlled)
          </h2>
          <p className="text-xs text-[#6B5478] dark:text-[#B59EC2]">
            Voice intros are shown only when you explicitly turn on consent. AI topics are generated strictly from your
            approved text transcript—never from voice tone or biometric analysis.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant={recording ? 'danger' : 'secondary'}
              onClick={toggleRecording}
            >
              {recording ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              <span>{recording ? `Stop Recording (${recordSeconds}s / 20s)` : 'Record 20s Voice Intro'}</span>
            </Button>
            {voiceIntroUrl && (
              <audio controls src={voiceIntroUrl} className="h-10 max-w-xs" />
            )}
          </div>

          <div>
            <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">
              Your Approved Voice Transcript (Optional)
            </label>
            <Textarea
              rows={2}
              value={voiceTranscript}
              onChange={(e) => setVoiceTranscript(e.target.value)}
              placeholder="e.g., Vanakkam! I love morning filter coffee, Madurai street food, and Ilaiyaraaja songs..."
              className="mt-1"
            />
            <div className="mt-2 flex items-center gap-3">
              <Button type="button" variant="outline" size="sm" onClick={handleVoiceTopics}>
                <Sparkles className="h-3.5 w-3.5 text-[#FF647C]" />
                <span>Suggest Topics from Approved Transcript</span>
              </Button>
            </div>
            {voiceTopics.length > 0 && (
              <ul className="mt-3 space-y-1 text-xs text-[#381B45] dark:text-[#E9B96E]">
                {voiceTopics.map((topic, idx) => (
                  <li key={idx}>• {topic}</li>
                ))}
              </ul>
            )}
          </div>

          <ToggleSwitch
            checked={voiceConsent}
            onChange={setVoiceConsent}
            label="Show my Voice Vibe intro on my profile"
            description="Only visible to signed-in adults who pass your discovery filters."
          />
        </Card>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button type="button" variant="outline" onClick={(e) => handleSave(e, false)} disabled={saving}>
            Save Draft
          </Button>
          <Button type="submit" variant="primary" size="lg" disabled={saving}>
            {saving ? 'Saving...' : 'Save & Continue to Photos →'}
          </Button>
        </div>
      </form>
    </div>
  );
};

export const PhotoUploadScreen: React.FC = () => {
  const { me, apiFetch, refreshMe, setScreen, toast } = useAnbu();
  const [uploading, setUploading] = useState(false);

  const photos = me?.photos || [];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      toast('Please choose an image under 4MB.', 'error');
      return;
    }

    setUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const img = new Image();
        img.src = reader.result as string;
        await new Promise((resolve) => {
          img.onload = resolve;
        });
        const canvas = document.createElement('canvas');
        const maxDim = 900;
        const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
        canvas.width = Math.round(img.width * ratio);
        canvas.height = Math.round(img.height * ratio);
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.82);

        await apiFetch('/api/me/photos', {
          method: 'POST',
          body: JSON.stringify({ url: compressed }),
        });
        await refreshMe();
        toast('Photo uploaded & passed automated quality check.', 'success');
      } catch (error: unknown) {
        toast(error instanceof Error ? error.message : 'Upload failed.', 'error');
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const addEditorialSample = async (url: string) => {
    setUploading(true);
    try {
      await apiFetch('/api/me/photos', {
        method: 'POST',
        body: JSON.stringify({ url, caption: 'Sample Courtyard Photo' }),
      });
      await refreshMe();
      toast('Photo added to your gallery.', 'success');
    } catch (error: unknown) {
      toast(error instanceof Error ? error.message : 'Could not add photo.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const removePhoto = async (id: number) => {
    try {
      await apiFetch(`/api/me/photos/${id}`, { method: 'DELETE' });
      await refreshMe();
      toast('Photo removed.', 'info');
    } catch {
      toast('Could not delete photo.', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-8">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#381B45] dark:text-[#FFF9F7] sm:text-3xl">
          Profile Photos · புகைப்படங்கள் (3–6 Recommended)
        </h1>
        <p className="mt-1 text-sm text-[#5E476B] dark:text-[#C5B2D1]">
          Add 3 to 6 authentic, clear photos. All uploads go through moderation checks for community safety.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => {
          const item = photos[index];
          return (
            <div
              key={index}
              className="relative aspect-[3/4] overflow-hidden rounded-3xl border border-[#381B45]/12 bg-white dark:border-white/12 dark:bg-[#1F1029]"
            >
              {item ? (
                <>
                  <SafeImage src={item.url} alt={`Profile photo ${index + 1}`} className="h-full w-full" />
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/75 to-transparent p-3 text-white">
                    <span className="text-[11px] font-medium">
                      {index === 0 ? 'Primary' : `Photo ${index + 1}`} · {item.moderationStatus}
                    </span>
                    <button
                      type="button"
                      onClick={() => removePhoto(item.id)}
                      aria-label="Delete photo"
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-black/40 hover:bg-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </>
              ) : (
                <label className="flex h-full cursor-pointer flex-col items-center justify-center p-4 text-center text-[#6B5478] hover:bg-[#381B45]/5 dark:text-[#B59EC2]">
                  <Upload className="h-6 w-6 text-[#FF647C]" />
                  <span className="mt-2 text-xs font-medium">
                    {uploading ? 'Uploading...' : `Add Photo ${index + 1}`}
                  </span>
                  <span className="mt-0.5 text-[11px] opacity-75">JPEG / PNG / WebP</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          );
        })}
      </div>

      {photos.length < 3 && (
        <Card className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Camera className="h-5 w-5 text-[#E9B96E]" />
            <p className="text-xs text-[#4A3654] dark:text-[#D5C3DE]">
              Testing ANBU right now? You can quickly attach our Chennai filter-coffee courtyard cover while preparing
              your personal photos.
            </p>
          </div>
          <Button variant="outline" size="sm" disabled={uploading} onClick={() => addEditorialSample(ASSET_IMAGES.welcomeHero)}>
            Add Courtyard Sample Photo
          </Button>
        </Card>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" onClick={() => setScreen('profile_create')}>
          ← Back to Profile Info
        </Button>
        <Button variant="primary" size="lg" onClick={() => setScreen('preferences')}>
          Continue to Preferences →
        </Button>
      </div>
    </div>
  );
};

export const RelationshipPreferencesScreen: React.FC = () => {
  const { me, saveConnectionPreferences, setScreen, toast } = useAnbu();
  const pref = me?.preferences;

  const [minAge, setMinAge] = useState(pref?.minAge || 21);
  const [maxAge, setMaxAge] = useState(pref?.maxAge || 36);
  const [maxDistanceKm, setMaxDistanceKm] = useState(pref?.maxDistanceKm || 100);
  const [preferredCities, setPreferredCities] = useState<string[]>(pref?.preferredCities || ['Chennai', 'Coimbatore']);
  const [preferredIntentions, setPreferredIntentions] = useState<string[]>(
    pref?.preferredIntentions || ['Meaningful Relationship', 'Marriage-Minded']
  );
  const [verifiedOnly, setVerifiedOnly] = useState(Boolean(pref?.verifiedOnly));
  const [recentlyActiveOnly, setRecentlyActiveOnly] = useState(Boolean(pref?.recentlyActiveOnly));
  const [saving, setSaving] = useState(false);

  const toggleArr = (arr: string[], val: string, setter: (v: string[]) => void) => {
    setter(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveConnectionPreferences({
        minAge: Math.max(18, minAge),
        maxAge: Math.max(Math.max(18, minAge) + 1, maxAge),
        maxDistanceKm,
        preferredCities,
        preferredIntentions,
        verifiedOnly,
        recentlyActiveOnly,
      });
      toast('Discovery preferences saved.', 'success');
      setScreen('personality_quiz');
    } catch (error: unknown) {
      toast(error instanceof Error ? error.message : 'Unable to save preferences.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-8">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#381B45] dark:text-[#FFF9F7] sm:text-3xl">
          Relationship Preferences · விருப்பங்கள்
        </h1>
        <p className="mt-1 text-sm text-[#5E476B] dark:text-[#C5B2D1]">
          Hard filters strictly enforce age 18+, mutual dating preferences, and blocks. Exact GPS is never shared.
        </p>
      </div>

      <Card className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">
              Minimum Age: <strong className="tabular-nums">{minAge}</strong>
            </label>
            <input
              type="range"
              min={18}
              max={60}
              value={minAge}
              onChange={(e) => setMinAge(Number(e.target.value))}
              className="mt-2 w-full accent-[#FF647C]"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">
              Maximum Age: <strong className="tabular-nums">{maxAge}</strong>
            </label>
            <input
              type="range"
              min={19}
              max={70}
              value={maxAge}
              onChange={(e) => setMaxAge(Number(e.target.value))}
              className="mt-2 w-full accent-[#FF647C]"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">
            Approximate Distance Range: <strong className="tabular-nums">{maxDistanceKm} km</strong>
          </label>
          <input
            type="range"
            min={10}
            max={1000}
            step={10}
            value={maxDistanceKm}
            onChange={(e) => setMaxDistanceKm(Number(e.target.value))}
            className="mt-2 w-full accent-[#381B45] dark:accent-[#E9B96E]"
          />
        </div>

        <div>
          <p className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Preferred Tamil Nadu & Global Cities</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {TAMIL_CITIES.map((c) => {
              const active = preferredCities.includes(c);
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => toggleArr(preferredCities, c, setPreferredCities)}
                  className={`min-h-[38px] rounded-xl px-3 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#381B45] text-white dark:bg-[#FF647C]'
                      : 'border border-[#381B45]/15 text-[#4A3654] dark:border-white/15 dark:text-[#D5C3DE]'
                  }`}
                >
                  {c}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Relationship Intentions</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {RELATIONSHIP_INTENTIONS.map((item) => {
              const active = preferredIntentions.includes(item.value);
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => toggleArr(preferredIntentions, item.value, setPreferredIntentions)}
                  className={`min-h-[38px] rounded-xl px-3 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#381B45] text-white dark:bg-[#FF647C]'
                      : 'border border-[#381B45]/15 text-[#4A3654] dark:border-white/15 dark:text-[#D5C3DE]'
                  }`}
                >
                  {item.en}
                </button>
              );
            })}
          </div>
        </div>

        <div className="divide-y divide-[#381B45]/10 dark:divide-white/10">
          <ToggleSwitch
            checked={verifiedOnly}
            onChange={setVerifiedOnly}
            label="Verified Profiles Only"
            description="Only display profiles with an optional verified badge (note: verification is a signal, not a safety guarantee)."
          />
          <ToggleSwitch
            checked={recentlyActiveOnly}
            onChange={setRecentlyActiveOnly}
            label="Recently Active Profiles"
            description="Prioritize members active in the past 7 days."
          />
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" onClick={() => setScreen('photo_upload')}>
          ← Back to Photos
        </Button>
        <Button variant="primary" size="lg" disabled={saving} onClick={handleSave}>
          {saving ? 'Saving...' : 'Continue to மனசு Match Quiz →'}
        </Button>
      </div>
    </div>
  );
};

export const PersonalityQuizScreen: React.FC = () => {
  const { me, apiFetch, refreshMe, setScreen, toast } = useAnbu();
  const initialMap = Object.fromEntries(
    (me?.personalityAnswers || []).map((a) => [a.questionKey, { value: a.answerValue, label: a.answerLabel }])
  );
  const [answers, setAnswers] = useState<Record<string, { value: string; label: string }>>(initialMap);
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);

  const current = MANASU_MATCH_QUESTIONS[step];
  const answeredCount = Object.keys(answers).length;

  const chooseOption = (value: string, label: string) => {
    setAnswers((prev) => ({ ...prev, [current.key]: { value, label } }));
    if (step < MANASU_MATCH_QUESTIONS.length - 1) {
      setTimeout(() => setStep((s) => s + 1), 160);
    }
  };

  const handleComplete = async () => {
    const payload = Object.entries(answers).map(([questionKey, val]) => ({
      questionKey,
      answerValue: val.value,
      answerLabel: val.label,
    }));
    if (payload.length < 3) {
      toast('Answer at least 3 questions to power your Manasu Match summary.', 'info');
      return;
    }
    setSaving(true);
    try {
      await apiFetch('/api/me/personality', {
        method: 'PUT',
        body: JSON.stringify({ answers: payload }),
      });
      await refreshMe();
      toast('மனசு Match saved! AnbuMatch AI™ scores updated.', 'success');
      setScreen('discover');
    } catch (error: unknown) {
      toast(error instanceof Error ? error.message : 'Unable to save answers.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-8">
      <div>
        <p className="text-xs font-medium text-[#FF647C]">
          மனசு Match · Heart Connection ({answeredCount}/{MANASU_MATCH_QUESTIONS.length} answered)
        </p>
        <h1 className="mt-1 font-display text-2xl font-semibold text-[#381B45] dark:text-[#FFF9F7] sm:text-3xl">
          10 Honest Prompts for Deeper Compatibility
        </h1>
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#381B45]/10 dark:bg-white/10">
          <div
            className="h-full rounded-full bg-[#FF647C] transition-all duration-300"
            style={{ width: `${((step + 1) / MANASU_MATCH_QUESTIONS.length) * 100}%` }}
          />
        </div>
      </div>

      <Card className="p-6 sm:p-8">
        <p className="text-xs font-medium tabular-nums text-[#6B5478] dark:text-[#B59EC2]">
          Question {step + 1} of {MANASU_MATCH_QUESTIONS.length}
        </p>
        <h2 className="tamil-text mt-2 font-display text-xl font-semibold text-[#381B45] dark:text-[#FFF9F7] sm:text-2xl">
          {current.ta}
        </h2>
        <p className="mt-1 text-sm text-[#5E476B] dark:text-[#C5B2D1]">{current.en}</p>

        <div className="mt-6 space-y-3">
          {current.options.map((opt) => {
            const active = answers[current.key]?.value === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => chooseOption(opt.value, opt.en)}
                className={`flex w-full items-start justify-between gap-4 rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-[#FF647C] bg-[#FF647C]/10'
                    : 'border-[#381B45]/12 bg-[#FFF9F7] hover:border-[#381B45]/30 dark:border-white/10 dark:bg-[#14091B]'
                }`}
              >
                <div>
                  <p className="tamil-text text-sm font-medium text-[#23102B] dark:text-[#FFF9F7]">{opt.ta}</p>
                  <p className="mt-0.5 text-xs text-[#6B5478] dark:text-[#B59EC2]">{opt.en}</p>
                </div>
                {active && <Check className="mt-1 h-5 w-5 shrink-0 text-[#FF647C]" />}
              </button>
            );
          })}
        </div>

        <div className="mt-8 flex items-center justify-between gap-3">
          <Button variant="ghost" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
            ← Previous
          </Button>
          {step < MANASU_MATCH_QUESTIONS.length - 1 ? (
            <Button variant="outline" onClick={() => setStep((s) => s + 1)}>
              Next Question →
            </Button>
          ) : (
            <Button variant="secondary" size="lg" disabled={saving} onClick={handleComplete}>
              {saving ? 'Saving மனசு Match...' : 'Finish & Discover Matches'}
            </Button>
          )}
        </div>
      </Card>

      {answeredCount >= 3 && (
        <div className="flex justify-end">
          <Button variant="primary" disabled={saving} onClick={handleComplete}>
            Save {answeredCount} Answers & Go to Discover
          </Button>
        </div>
      )}
    </div>
  );
};
