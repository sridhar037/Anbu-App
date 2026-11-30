export interface AnbuWeights {
  relationshipIntentions: number; // Default 25
  sharedValuesLifestyle: number; // Default 20
  interestsHobbies: number; // Default 15
  communicationStyle: number; // Default 15
  locationDistance: number; // Default 10
  languagePreferences: number; // Default 10
  mutualInteraction: number; // Default 5
}

export const DEFAULT_ANBU_WEIGHTS: AnbuWeights = {
  relationshipIntentions: 25,
  sharedValuesLifestyle: 20,
  interestsHobbies: 15,
  communicationStyle: 15,
  locationDistance: 10,
  languagePreferences: 10,
  mutualInteraction: 5,
};

export interface MatchCandidateData {
  userId: number;
  displayName: string;
  age: number;
  genderIdentity: string;
  datingPreferences: string[];
  preferredGenders?: string[];
  connectionPurposes?: string[];
  minAge?: number;
  maxAge?: number;
  city: string;
  state?: string;
  preferredStates?: string[];
  crossStateMatching?: boolean;
  approxRegion: string;
  approxDistanceKm: number;
  preferredLanguage?: string;
  motherTongue?: string;
  languagesSpoken?: string[];
  preferredLanguages?: string[];
  nativeLanguageOnly?: boolean;
  sameLanguagePriority?: boolean;
  internationalMatching?: boolean;
  tamilProficiency: string;
  relationshipIntention: string;
  lifestyle: {
    diet?: string;
    smoking?: string;
    drinking?: string;
    fitness?: string;
    familyValues?: string;
  };
  communicationStyle: string;
  interests: string[];
  personalityAnswers: Record<string, string>;
  hasMutualLikeSignal?: boolean;
  completenessScore: number;
  pauseMode?: boolean;
  invisibleMode?: boolean;
}

export interface MutualEligibilityResult {
  eligible: boolean;
  reasons: string[];
  sharedPurposes: string[];
  connectionCategory: 'friendship' | 'romantic' | 'both';
}

export interface CompatibilityResult {
  overallScore: number;
  confidence: 'High' | 'Medium' | 'Emerging';
  confidencePercent: number;
  breakdown: {
    relationshipIntentions: number;
    sharedValuesLifestyle: number;
    interestsHobbies: number;
    communicationStyle: number;
    locationDistance: number;
    languagePreferences: number;
    mutualInteraction: number;
    sharedNativeLanguage?: number;
    preferredLanguageCompatibility?: number;
  };
  sharedInterests: string[];
  sharedPurposes: string[];
  languageConnection: string | null;
  isNativeLanguageMatch: boolean;
  isPreferredLanguageMatch: boolean;
  connectionCategory: 'friendship' | 'romantic' | 'both';
  goalAlignment: string;
  explanations: string[];
  disclaimer: string;
}

const FRIENDSHIP_PURPOSES = new Set(['friendship', 'casual', 'social']);
const ROMANTIC_PURPOSES = new Set(['dating', 'serious', 'partner']);

// Natural cultural/geographic sister-state affinity (used only when preferredStates includes it or cross-state is enabled)
const NEIGHBOR_STATES: Record<string, string[]> = {
  'andhra pradesh': ['telangana'],
  telangana: ['andhra pradesh'],
  'tamil nadu': ['puducherry'],
  puducherry: ['tamil nadu'],
};

export function classifyConnectionCategory(purposes: string[]): 'friendship' | 'romantic' | 'both' {
  const normalized = (purposes || []).map((p) => p.toLowerCase());
  const hasFriend = normalized.some((p) => FRIENDSHIP_PURPOSES.has(p));
  const hasRomantic = normalized.some((p) => ROMANTIC_PURPOSES.has(p));
  if (hasFriend && hasRomantic) return 'both';
  if (hasFriend && !hasRomantic) return 'friendship';
  return 'romantic';
}

export function normalizeGenderChoice(raw: string): 'men' | 'women' | 'everyone' | 'other' {
  const v = (raw || '').trim().toLowerCase();
  if (v === 'men' || v === 'man' || v === 'male') return 'men';
  if (v === 'women' || v === 'woman' || v === 'female') return 'women';
  if (v === 'everyone' || v === 'all' || v === 'any') return 'everyone';
  return 'other';
}

/**
 * Checks whether a user's preferred gender list accepts the target user's stated gender identity.
 * Never infers gender from names or photos.
 */
export function matchesGenderPreference(preferredGenders: string[] | undefined, targetGenderIdentity: string): boolean {
  if (!preferredGenders || preferredGenders.length === 0) return true;
  const normalizedPrefs = preferredGenders.map(normalizeGenderChoice);
  if (normalizedPrefs.includes('everyone')) return true;

  const targetNorm = normalizeGenderChoice(targetGenderIdentity);
  // Respect non-binary / self-described / prefer-not-to-say users:
  // they match with users open to Everyone, or if their exact label is listed.
  if (targetNorm === 'other') {
    const rawTarget = (targetGenderIdentity || '').trim().toLowerCase();
    return preferredGenders.some((p) => p.trim().toLowerCase() === rawTarget);
  }
  return normalizedPrefs.includes(targetNorm);
}

/**
 * Checks whether two users have compatible connection purposes.
 */
export function getCompatiblePurposes(purposesA: string[] | undefined, purposesB: string[] | undefined): string[] {
  const a = (purposesA && purposesA.length > 0 ? purposesA : ['friendship', 'dating', 'serious']).map((p) =>
    p.toLowerCase()
  );
  const b = (purposesB && purposesB.length > 0 ? purposesB : ['friendship', 'dating', 'serious']).map((p) =>
    p.toLowerCase()
  );
  const bSet = new Set(b);
  const directOverlap = a.filter((p) => bSet.has(p));
  if (directOverlap.length > 0) return Array.from(new Set(directOverlap));

  // Secondary compatible pairs (e.g., Serious Relationship <-> Life Partner, Dating <-> Serious Relationship, Friendship <-> Social)
  const compatiblePairs: Array<[string, string]> = [
    ['dating', 'serious'],
    ['serious', 'partner'],
    ['friendship', 'social'],
    ['friendship', 'casual'],
    ['casual', 'social'],
  ];
  const softMatches: string[] = [];
  for (const [x, y] of compatiblePairs) {
    if ((a.includes(x) && bSet.has(y)) || (a.includes(y) && bSet.has(x))) {
      softMatches.push(bSet.has(y) ? y : x);
    }
  }
  return Array.from(new Set(softMatches));
}

function stateAllowedForUser(
  viewerState: string | undefined,
  viewerPreferredStates: string[] | undefined,
  viewerCrossState: boolean | undefined,
  targetState: string | undefined
): boolean {
  if (viewerCrossState !== false) return true;
  if (!targetState) return true;
  const tState = targetState.trim().toLowerCase();
  const allowed = new Set<string>();
  if (viewerState) allowed.add(viewerState.trim().toLowerCase());
  for (const s of viewerPreferredStates || []) {
    if (s && s.toLowerCase() !== 'all') {
      allowed.add(s.trim().toLowerCase());
    }
  }
  if (allowed.size === 0) return true;
  if (allowed.has(tState)) return true;
  // Allow sibling-state pairs when the user's primary state is part of the pair (e.g., Andhra Pradesh <-> Telangana)
  for (const s of allowed) {
    if (NEIGHBOR_STATES[s]?.includes(tState)) return true;
  }
  return false;
}

/**
 * Smart Mutual Matching Gate:
 * Evaluates eligibility strictly in BOTH directions before ranking.
 * 1. Both users are 18+ and meet each other's age range.
 * 2. Both users meet each other's gender preferences.
 * 3. Both users have compatible connection purposes.
 * 4. Both profiles are active and discoverable (not paused or invisible).
 * 5. State / cross-state regional preferences are mutually respected.
 */
export function evaluateMutualEligibility(
  me: MatchCandidateData,
  candidate: MatchCandidateData
): MutualEligibilityResult {
  const reasons: string[] = [];

  if (me.age < 18 || candidate.age < 18) {
    reasons.push('18+ age requirement not met');
  }
  if (me.pauseMode || me.invisibleMode || candidate.pauseMode || candidate.invisibleMode) {
    reasons.push('Profile is paused or hidden');
  }

  // 1. Mutual Age Range
  const myMinAge = Math.max(18, me.minAge ?? 18);
  const myMaxAge = Math.max(myMinAge, me.maxAge ?? 99);
  const candMinAge = Math.max(18, candidate.minAge ?? 18);
  const candMaxAge = Math.max(candMinAge, candidate.maxAge ?? 99);

  if (candidate.age < myMinAge || candidate.age > myMaxAge) {
    reasons.push('Candidate outside your preferred age range');
  }
  if (me.age < candMinAge || me.age > candMaxAge) {
    reasons.push('Outside candidate preferred age range');
  }

  // 2. Mutual Gender Preference
  const myGenderPrefs =
    me.preferredGenders && me.preferredGenders.length > 0 ? me.preferredGenders : me.datingPreferences;
  const candGenderPrefs =
    candidate.preferredGenders && candidate.preferredGenders.length > 0
      ? candidate.preferredGenders
      : candidate.datingPreferences;

  if (!matchesGenderPreference(myGenderPrefs, candidate.genderIdentity)) {
    reasons.push('Candidate does not match your preferred gender');
  }
  if (!matchesGenderPreference(candGenderPrefs, me.genderIdentity)) {
    reasons.push('Candidate prefers a different gender');
  }

  // 3. Compatible Connection Purposes
  const sharedPurposes = getCompatiblePurposes(me.connectionPurposes, candidate.connectionPurposes);
  if (sharedPurposes.length === 0) {
    reasons.push('Connection purposes do not overlap');
  }

  // 4. Regional / Cross-state Preference Respect (both directions)
  // NOTE: Never force language-to-state mapping; only honor explicit crossStateMatching toggle.
  if (!stateAllowedForUser(me.state, me.preferredStates, me.crossStateMatching, candidate.state)) {
    reasons.push('Outside your preferred Indian state');
  }
  if (!stateAllowedForUser(candidate.state, candidate.preferredStates, candidate.crossStateMatching, me.state)) {
    reasons.push('Candidate prefers same-state matches');
  }

  // 5. Explicit Native-Language-Only Filter (strictly using user-selected languages, never inferred)
  if (me.nativeLanguageOnly) {
    const viewerPreferred = (
      me.preferredLanguages && me.preferredLanguages.length > 0
        ? me.preferredLanguages
        : [me.motherTongue || me.preferredLanguage || 'Tamil']
    )
      .map((l) => l.trim().toLowerCase())
      .filter(Boolean);

    const candSpoken = new Set(
      [
        candidate.motherTongue || candidate.preferredLanguage || '',
        ...(candidate.languagesSpoken || []),
      ]
        .map((l) => l.trim().toLowerCase())
        .filter(Boolean)
    );

    const hasExplicitMatch = viewerPreferred.some((lang) => candSpoken.has(lang));
    if (!hasExplicitMatch) {
      reasons.push('Candidate does not speak your selected preferred matching language');
    }
  }

  const connectionCategory = classifyConnectionCategory(
    sharedPurposes.length > 0 ? sharedPurposes : candidate.connectionPurposes || []
  );

  return {
    eligible: reasons.length === 0,
    reasons,
    sharedPurposes,
    connectionCategory,
  };
}

/**
 * AnbuMatch AI™ transparent, explainable compatibility scoring engine.
 * - Uses configurable weights (default 25/20/15/15/10/10/5).
 * - Strictly never infers caste, religion, gender, or protected traits from names, photos, or behavior.
 * - Cultural preferences remain strictly optional and user-provided.
 */
export function computeAnbuCompatibility(
  me: MatchCandidateData,
  candidate: MatchCandidateData,
  weights: AnbuWeights = DEFAULT_ANBU_WEIGHTS,
  maxPreferredDistanceKm = 250
): CompatibilityResult {
  const totalWeight =
    weights.relationshipIntentions +
    weights.sharedValuesLifestyle +
    weights.interestsHobbies +
    weights.communicationStyle +
    weights.locationDistance +
    weights.languagePreferences +
    weights.mutualInteraction || 100;

  const sharedPurposes = getCompatiblePurposes(me.connectionPurposes, candidate.connectionPurposes);
  const connectionCategory = classifyConnectionCategory(
    sharedPurposes.length > 0 ? sharedPurposes : candidate.connectionPurposes || []
  );

  // 1. Relationship intentions & Connection purpose alignment (0-100)
  let intentScore = 62;
  if (me.relationshipIntention === candidate.relationshipIntention) {
    intentScore = 96;
  } else if (sharedPurposes.length >= 2) {
    intentScore = 92;
  } else if (sharedPurposes.length === 1) {
    intentScore = 86;
  } else if (
    (me.relationshipIntention.includes('Marriage') && candidate.relationshipIntention.includes('Serious')) ||
    (me.relationshipIntention.includes('Serious') && candidate.relationshipIntention.includes('Marriage')) ||
    (me.relationshipIntention.includes('Meaningful') && candidate.relationshipIntention.includes('Marriage')) ||
    (me.relationshipIntention.includes('Marriage') && candidate.relationshipIntention.includes('Meaningful'))
  ) {
    intentScore = 84;
  }

  // 2. Shared values & lifestyle + Manasu Match answers (0-100)
  const lifestyleKeys: Array<keyof MatchCandidateData['lifestyle']> = [
    'diet',
    'smoking',
    'drinking',
    'fitness',
    'familyValues',
  ];
  let lifeMatches = 0;
  let lifeComparable = 0;
  for (const key of lifestyleKeys) {
    if (me.lifestyle[key] && candidate.lifestyle[key]) {
      lifeComparable++;
      if (me.lifestyle[key] === candidate.lifestyle[key]) {
        lifeMatches++;
      } else {
        lifeMatches += 0.45;
      }
    }
  }
  const quizKeys = Object.keys(me.personalityAnswers).filter((k) => candidate.personalityAnswers[k]);
  let quizMatches = 0;
  for (const k of quizKeys) {
    if (me.personalityAnswers[k] === candidate.personalityAnswers[k]) {
      quizMatches++;
    } else {
      quizMatches += 0.5;
    }
  }
  const lifeRatio = lifeComparable > 0 ? lifeMatches / lifeComparable : 0.72;
  const quizRatio = quizKeys.length > 0 ? quizMatches / quizKeys.length : 0.74;
  const valuesScore = Math.round((lifeRatio * 0.5 + quizRatio * 0.5) * 100);

  // 3. Interests & hobbies (0-100)
  const myInterestSet = new Set(me.interests.map((i) => i.toLowerCase()));
  const sharedInterests = candidate.interests.filter((i) => myInterestSet.has(i.toLowerCase()));
  const unionCount = new Set([
    ...me.interests.map((i) => i.toLowerCase()),
    ...candidate.interests.map((i) => i.toLowerCase()),
  ]).size;
  const interestsScore =
    unionCount > 0
      ? Math.min(98, Math.round(52 + (sharedInterests.length / Math.max(1, Math.min(me.interests.length || 3, 5))) * 46))
      : 68;

  // 4. Communication compatibility (0-100)
  const commScore =
    me.communicationStyle === candidate.communicationStyle
      ? 94
      : me.communicationStyle && candidate.communicationStyle
      ? 78
      : 70;

  // 5. Location, State & Distance preferences (0-100)
  let locationScore = 70;
  const myState = (me.state || me.approxRegion || '').toLowerCase();
  const candState = (candidate.state || candidate.approxRegion || '').toLowerCase();
  if (me.city.toLowerCase() === candidate.city.toLowerCase()) {
    locationScore = 96;
  } else if (myState && candState && myState === candState) {
    locationScore = 88;
  } else if (myState && candState && NEIGHBOR_STATES[myState]?.includes(candState)) {
    locationScore = 82;
  } else if (candidate.approxDistanceKm <= maxPreferredDistanceKm) {
    locationScore = Math.max(68, Math.round(90 - (candidate.approxDistanceKm / Math.max(20, maxPreferredDistanceKm)) * 22));
  } else if (me.crossStateMatching !== false) {
    locationScore = 74;
  } else {
    locationScore = 58;
  }

  // 6. ANBU NATIVE CONNECT ❤️ — Explicit Native & Preferred Language Compatibility (0-100)
  // Strictly uses user-selected motherTongue, languagesSpoken, and preferredLanguages.
  // Never infers language from name, caste, religion, appearance, or state.
  const myMotherTongue = (me.motherTongue || me.preferredLanguage || 'Tamil').trim();
  const candMotherTongue = (candidate.motherTongue || candidate.preferredLanguage || 'Tamil').trim();
  const myMotherLower = myMotherTongue.toLowerCase();
  const candMotherLower = candMotherTongue.toLowerCase();

  const mySpokenList = (
    me.languagesSpoken && me.languagesSpoken.length > 0
      ? me.languagesSpoken
      : [myMotherTongue, 'English']
  ).map((l) => l.trim());
  const candSpokenList = (
    candidate.languagesSpoken && candidate.languagesSpoken.length > 0
      ? candidate.languagesSpoken
      : [candMotherTongue, ...(candidate.preferredLanguages || [])]
  ).map((l) => l.trim());

  const myPreferredList = (
    me.preferredLanguages && me.preferredLanguages.length > 0
      ? me.preferredLanguages
      : [myMotherTongue]
  ).map((l) => l.trim());

  const candSpokenLower = new Set([candMotherLower, ...candSpokenList.map((l) => l.toLowerCase())]);
  const mySpokenLower = new Set([myMotherLower, ...mySpokenList.map((l) => l.toLowerCase())]);

  const isNativeLanguageMatch = Boolean(myMotherLower && candMotherLower && myMotherLower === candMotherLower);
  const matchedPreferredLang = myPreferredList.find((lang) => candSpokenLower.has(lang.toLowerCase())) || null;
  const isPreferredLanguageMatch = Boolean(matchedPreferredLang);
  const sharedSpokenLang =
    matchedPreferredLang ||
    (isNativeLanguageMatch
      ? myMotherTongue
      : mySpokenList.find((l) => candSpokenLower.has(l.toLowerCase())) || null);

  // Shared native language score (weight 25%)
  let sharedNativeLanguageScore = 48;
  if (isNativeLanguageMatch) {
    sharedNativeLanguageScore = 98;
  } else if (candSpokenLower.has(myMotherLower)) {
    sharedNativeLanguageScore = 88;
  } else if (mySpokenLower.has(candMotherLower)) {
    sharedNativeLanguageScore = 82;
  }

  // Preferred language compatibility score (weight 15%)
  let preferredLanguageScore = 50;
  if (matchedPreferredLang && matchedPreferredLang.toLowerCase() === candMotherLower) {
    preferredLanguageScore = 98;
  } else if (matchedPreferredLang) {
    preferredLanguageScore = 90;
  } else if (sharedSpokenLang) {
    preferredLanguageScore = 76;
  }

  // Combined language score for breakdown compatibility
  const languageScore = Math.round(sharedNativeLanguageScore * 0.625 + preferredLanguageScore * 0.375);

  // 7. Mutual interaction signals (0-100)
  const mutualScore = candidate.hasMutualLikeSignal ? 95 : 72;

  // ANBU Native Connect configurable recommendation weights:
  // Purpose 25% + Shared Native Language 25% + Preferred Language 15% +
  // Shared Interests 10% + Lifestyle 10% + Regional 10% + Communication 5% = 100%
  const nativeWeightedSum =
    intentScore * 25 +
    sharedNativeLanguageScore * 25 +
    preferredLanguageScore * 15 +
    interestsScore * 10 +
    valuesScore * 10 +
    locationScore * 10 +
    commScore * 5;

  const isCustomAdminWeights =
    weights.relationshipIntentions !== DEFAULT_ANBU_WEIGHTS.relationshipIntentions ||
    weights.sharedValuesLifestyle !== DEFAULT_ANBU_WEIGHTS.sharedValuesLifestyle ||
    weights.languagePreferences !== DEFAULT_ANBU_WEIGHTS.languagePreferences;

  const legacyWeightedSum =
    intentScore * weights.relationshipIntentions +
    valuesScore * weights.sharedValuesLifestyle +
    interestsScore * weights.interestsHobbies +
    commScore * weights.communicationStyle +
    locationScore * weights.locationDistance +
    languageScore * weights.languagePreferences +
    mutualScore * weights.mutualInteraction;

  const overallScore = Math.max(
    42,
    Math.min(
      99,
      Math.round(isCustomAdminWeights ? legacyWeightedSum / totalWeight : nativeWeightedSum / 100)
    )
  );

  // Match confidence based on available profile & quiz info
  const signalCount =
    (me.completenessScore >= 60 ? 1 : 0) +
    (candidate.completenessScore >= 60 ? 1 : 0) +
    (quizKeys.length >= 4 ? 2 : quizKeys.length > 0 ? 1 : 0) +
    (sharedInterests.length > 0 ? 1 : 0) +
    (isNativeLanguageMatch || isPreferredLanguageMatch ? 1 : 0);

  const confidencePercent = Math.min(96, 48 + signalCount * 8);
  const confidence: 'High' | 'Medium' | 'Emerging' =
    confidencePercent >= 80 ? 'High' : confidencePercent >= 65 ? 'Medium' : 'Emerging';

  const explanations: string[] = [];
  if (isNativeLanguageMatch) {
    explanations.push(`ANBU Native Connect: Shared mother tongue in ${candMotherTongue}`);
  } else if (matchedPreferredLang) {
    explanations.push(`Language Connection: Speaks your preferred language (${matchedPreferredLang})`);
  } else if (sharedSpokenLang) {
    explanations.push(`Common spoken language: ${sharedSpokenLang}`);
  }
  if (sharedPurposes.length > 0) {
    const formatted = sharedPurposes
      .map((p) =>
        p === 'partner'
          ? 'Life Partner'
          : p === 'serious'
          ? 'Serious Relationship'
          : p === 'casual'
          ? 'Casual Conversations'
          : p === 'social'
          ? 'Social Connections'
          : p.charAt(0).toUpperCase() + p.slice(1)
      )
      .slice(0, 2)
      .join(' & ');
    explanations.push(`Mutual connection goal: ${formatted}`);
  } else if (intentScore >= 84) {
    explanations.push(`Aligned relationship intention (${candidate.relationshipIntention})`);
  }
  if (sharedInterests.length > 0) {
    explanations.push(`Shared interests in ${sharedInterests.slice(0, 3).join(', ')}`);
  }
  if (me.city.toLowerCase() === candidate.city.toLowerCase()) {
    explanations.push(`Both currently based around ${candidate.city}, ${candidate.state || candidate.approxRegion}`);
  } else if (myState && candState && myState === candState) {
    explanations.push(`Same-state connection in ${candidate.state || candidate.approxRegion} (${candidate.city})`);
  } else {
    explanations.push(`Cross-region connection from ${candidate.city}, ${candidate.state || candidate.approxRegion}`);
  }

  return {
    overallScore,
    confidence,
    confidencePercent,
    breakdown: {
      relationshipIntentions: intentScore,
      sharedValuesLifestyle: valuesScore,
      interestsHobbies: interestsScore,
      communicationStyle: commScore,
      locationDistance: locationScore,
      languagePreferences: languageScore,
      mutualInteraction: mutualScore,
      sharedNativeLanguage: sharedNativeLanguageScore,
      preferredLanguageCompatibility: preferredLanguageScore,
    },
    sharedInterests,
    sharedPurposes,
    languageConnection: sharedSpokenLang,
    isNativeLanguageMatch,
    isPreferredLanguageMatch,
    connectionCategory,
    goalAlignment:
      intentScore >= 90
        ? 'Direct Match'
        : intentScore >= 80
        ? 'Closely Aligned'
        : 'Exploratory Fit',
    explanations,
    disclaimer:
      'ANBU Native Connect ranks recommendations using your explicitly selected languages and preferences (25% purpose, 25% native language, 15% preferred language, 10% interests, 10% lifestyle, 10% region, 5% communication). These are recommendation weights, not relationship-success probabilities.',
  };
}
