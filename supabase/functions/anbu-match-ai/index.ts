// ============================================================================
// Supabase Edge Function: anbu-match-ai
// Deploy with: supabase functions deploy anbu-match-ai
//
// Core AnbuMatch AI™ Server-Side Compatibility Engine:
// - Default configurable weights (stored in public.app_settings):
//     Relationship intentions:      25%
//     Shared values & lifestyle:    20%
//     Interests & hobbies:          15%
//     Communication compatibility:  15%
//     Location & distance:          10%
//     Language preferences:         10%
//     Mutual interaction signals:    5%
// - Enforces hard filters (18+, mutual dating preferences, blocks, pause/invisible).
// - Strictly never infers caste, religion, or protected traits from names/photos.
// ============================================================================

// @ts-nocheck — Deno Edge Runtime types (isolated from Node/Vite tsc compilation)
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

export interface AnbuWeights {
  relationshipIntentions: number;
  sharedValuesLifestyle: number;
  interestsHobbies: number;
  communicationStyle: number;
  locationDistance: number;
  languagePreferences: number;
  mutualInteraction: number;
}

const DEFAULT_WEIGHTS: AnbuWeights = {
  relationshipIntentions: 25,
  sharedValuesLifestyle: 20,
  interestsHobbies: 15,
  communicationStyle: 15,
  locationDistance: 10,
  languagePreferences: 10,
  mutualInteraction: 5,
};

interface CandidateProfile {
  userId: number;
  displayName: string;
  age: number;
  genderIdentity: string;
  datingPreferences: string[];
  city: string;
  approxRegion: string;
  approxDistanceKm: number;
  tamilProficiency: string;
  relationshipIntention: string;
  lifestyle: Record<string, string>;
  communicationStyle: string;
  interests: string[];
  personalityAnswers: Record<string, string>;
  hasMutualLikeSignal?: boolean;
  completenessScore: number;
}

function calcAge(dob: string | null): number {
  if (!dob) return 0;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return 0;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--;
  return age;
}

function passesMutualGenderFilter(me: CandidateProfile, cand: CandidateProfile): boolean {
  const myPrefs = me.datingPreferences || ['Everyone'];
  const candPrefs = cand.datingPreferences || ['Everyone'];
  const iLikeThem = myPrefs.length === 0 || myPrefs.includes('Everyone') || myPrefs.includes(cand.genderIdentity);
  const theyLikeMe = candPrefs.length === 0 || candPrefs.includes('Everyone') || candPrefs.includes(me.genderIdentity);
  return iLikeThem && theyLikeMe;
}

export function calculateAnbuMatchScore(
  me: CandidateProfile,
  candidate: CandidateProfile,
  weights: AnbuWeights = DEFAULT_WEIGHTS,
  maxDistanceKm = 100
) {
  const totalWeight =
    weights.relationshipIntentions +
    weights.sharedValuesLifestyle +
    weights.interestsHobbies +
    weights.communicationStyle +
    weights.locationDistance +
    weights.languagePreferences +
    weights.mutualInteraction || 100;

  // 1. Relationship intentions (25%)
  let intentScore = 62;
  if (me.relationshipIntention === candidate.relationshipIntention) {
    intentScore = 96;
  } else if (
    (me.relationshipIntention.includes('Marriage') && candidate.relationshipIntention.includes('Meaningful')) ||
    (me.relationshipIntention.includes('Meaningful') && candidate.relationshipIntention.includes('Marriage')) ||
    (me.relationshipIntention.includes('Serious') && candidate.relationshipIntention.includes('Marriage'))
  ) {
    intentScore = 84;
  }

  // 2. Shared values, lifestyle & Manasu Match answers (20%)
  const lifestyleKeys = ['diet', 'smoking', 'drinking', 'fitness', 'familyValues'];
  let lifeScoreSum = 0;
  let lifeCount = 0;
  for (const k of lifestyleKeys) {
    if (me.lifestyle?.[k] && candidate.lifestyle?.[k]) {
      lifeCount++;
      lifeScoreSum += me.lifestyle[k] === candidate.lifestyle[k] ? 1 : 0.45;
    }
  }
  const sharedQuizKeys = Object.keys(me.personalityAnswers || {}).filter(
    (k) => Boolean(candidate.personalityAnswers?.[k])
  );
  let quizSum = 0;
  for (const k of sharedQuizKeys) {
    quizSum += me.personalityAnswers[k] === candidate.personalityAnswers[k] ? 1 : 0.5;
  }
  const lifeRatio = lifeCount > 0 ? lifeScoreSum / lifeCount : 0.72;
  const quizRatio = sharedQuizKeys.length > 0 ? quizSum / sharedQuizKeys.length : 0.74;
  const valuesScore = Math.round((lifeRatio * 0.5 + quizRatio * 0.5) * 100);

  // 3. Interests & hobbies (15%)
  const myInterestSet = new Set((me.interests || []).map((i) => i.toLowerCase()));
  const sharedInterests = (candidate.interests || []).filter((i) => myInterestSet.has(i.toLowerCase()));
  const interestsScore = Math.min(
    98,
    Math.round(52 + (sharedInterests.length / Math.max(1, Math.min(me.interests.length || 3, 5))) * 46)
  );

  // 4. Communication compatibility (15%)
  const commScore =
    me.communicationStyle === candidate.communicationStyle
      ? 94
      : me.communicationStyle && candidate.communicationStyle
      ? 78
      : 70;

  // 5. Location & distance preferences (10%)
  let locationScore = 70;
  if (me.city.toLowerCase() === candidate.city.toLowerCase()) {
    locationScore = 96;
  } else if (candidate.approxDistanceKm <= maxDistanceKm) {
    locationScore = Math.max(68, Math.round(92 - (candidate.approxDistanceKm / Math.max(20, maxDistanceKm)) * 22));
  } else if (me.approxRegion === candidate.approxRegion) {
    locationScore = 72;
  } else {
    locationScore = 58;
  }

  // 6. Language preferences (10%)
  const languageScore =
    me.tamilProficiency === candidate.tamilProficiency
      ? 95
      : me.tamilProficiency.toLowerCase().includes('tamil') || candidate.tamilProficiency.toLowerCase().includes('native')
      ? 85
      : 75;

  // 7. Mutual interaction signals (5%)
  const mutualScore = candidate.hasMutualLikeSignal ? 95 : 72;

  const overallScore = Math.max(
    45,
    Math.min(
      98,
      Math.round(
        (intentScore * weights.relationshipIntentions +
          valuesScore * weights.sharedValuesLifestyle +
          interestsScore * weights.interestsHobbies +
          commScore * weights.communicationStyle +
          locationScore * weights.locationDistance +
          languageScore * weights.languagePreferences +
          mutualScore * weights.mutualInteraction) /
          totalWeight
      )
    )
  );

  const signalDepth =
    (me.completenessScore >= 60 ? 1 : 0) +
    (candidate.completenessScore >= 60 ? 1 : 0) +
    (sharedQuizKeys.length >= 4 ? 2 : sharedQuizKeys.length > 0 ? 1 : 0) +
    (sharedInterests.length > 0 ? 1 : 0);
  const confidencePercent = Math.min(96, 48 + signalDepth * 10);
  const confidence = confidencePercent >= 80 ? 'High' : confidencePercent >= 65 ? 'Medium' : 'Emerging';

  const explanations: string[] = [];
  if (intentScore >= 84) explanations.push(`Aligned relationship goal (${candidate.relationshipIntention})`);
  if (sharedInterests.length > 0) explanations.push(`Shared interests: ${sharedInterests.slice(0, 3).join(', ')}`);
  if (me.city.toLowerCase() === candidate.city.toLowerCase()) explanations.push(`Both based around ${candidate.city}`);
  if (sharedQuizKeys.length > 0) explanations.push(`Manasu Match overlap across ${sharedQuizKeys.length} prompts`);
  if (commScore >= 90) explanations.push(`Matching "${candidate.communicationStyle}" communication rhythm`);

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
    },
    sharedInterests,
    goalAlignment: intentScore >= 90 ? 'Direct Match' : intentScore >= 80 ? 'Closely Aligned' : 'Exploratory Fit',
    explanations,
    disclaimer:
      'AnbuMatch AI™ uses configurable weights on voluntary profile signals only. Scores are conversation guides, not guarantees of romantic success.',
  };
}

serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return new Response(JSON.stringify({ error: 'Missing Authorization Bearer token' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const token = authHeader.slice('Bearer '.length);
    const { data: authData, error: authError } = await supabase.auth.getUser(token);
    if (authError || !authData.user) {
      return new Response(JSON.stringify({ error: 'Invalid or expired session token' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json().catch(() => ({}));
    const limit = Math.min(50, Math.max(1, Number(body.limit) || 20));
    const verifiedOnly = Boolean(body.verifiedOnly);
    const cityFilter = typeof body.city === 'string' ? body.city.trim() : '';

    // 1. Load caller user, profile, preferences, interests, personality answers, blocks, and configurable weights
    const { data: callerUser } = await supabase
      .from('users')
      .select('id, date_of_birth, is_age_confirmed, is_suspended')
      .eq('uid', authData.user.id)
      .single();

    if (!callerUser || callerUser.is_suspended || !callerUser.is_age_confirmed || calcAge(callerUser.date_of_birth) < 18) {
      return new Response(JSON.stringify({ error: 'Verified 18+ account required for matchmaking' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const [
      { data: weightSetting },
      { data: myProfile },
      { data: myPrefs },
      { data: myBlocks },
      { data: blockedMe },
      { data: likesToMe },
      { data: candidateProfiles },
    ] = await Promise.all([
      supabase.from('app_settings').select('value_json').eq('key', 'anbu_weights').maybeSingle(),
      supabase.from('profiles').select('*').eq('user_id', callerUser.id).single(),
      supabase.from('preferences').select('*').eq('user_id', callerUser.id).maybeSingle(),
      supabase.from('blocks').select('blocked_id').eq('blocker_id', callerUser.id),
      supabase.from('blocks').select('blocker_id').eq('blocked_id', callerUser.id),
      supabase.from('likes').select('from_user_id').eq('to_user_id', callerUser.id),
      supabase
        .from('profiles')
        .select('*, users!inner(id, date_of_birth, is_age_confirmed, is_verified, is_suspended, is_demo)')
        .neq('user_id', callerUser.id)
        .eq('pause_mode', false)
        .eq('invisible_mode', false)
        .eq('users.is_suspended', false)
        .eq('users.is_age_confirmed', true)
        .limit(100),
    ]);

    const weights: AnbuWeights = {
      ...DEFAULT_WEIGHTS,
      ...(weightSetting?.value_json || {}),
    };

    const blockedSet = new Set([
      ...(myBlocks || []).map((b) => b.blocked_id),
      ...(blockedMe || []).map((b) => b.blocker_id),
    ]);
    const likedMeSet = new Set((likesToMe || []).map((l) => l.from_user_id));

    const userIds = [callerUser.id, ...(candidateProfiles || []).map((p) => p.user_id)];
    const [{ data: allInterests }, { data: allAnswers }] = await Promise.all([
      supabase.from('profile_interests').select('user_id, interests(label_en)').in('user_id', userIds),
      supabase.from('personality_answers').select('user_id, question_key, answer_value').in('user_id', userIds),
    ]);

    const interestsByUser = new Map<number, string[]>();
    for (const row of allInterests || []) {
      const list = interestsByUser.get(row.user_id) || [];
      if (row.interests?.label_en) list.push(row.interests.label_en);
      interestsByUser.set(row.user_id, list);
    }

    const answersByUser = new Map<number, Record<string, string>>();
    for (const row of allAnswers || []) {
      const map = answersByUser.get(row.user_id) || {};
      map[row.question_key] = row.answer_value;
      answersByUser.set(row.user_id, map);
    }

    const meCandidate: CandidateProfile = {
      userId: callerUser.id,
      displayName: myProfile.display_name,
      age: calcAge(callerUser.date_of_birth),
      genderIdentity: myProfile.gender_identity,
      datingPreferences: myProfile.dating_preferences || ['Everyone'],
      city: myProfile.city,
      approxRegion: myProfile.approx_region,
      approxDistanceKm: 0,
      tamilProficiency: myProfile.tamil_proficiency,
      relationshipIntention: myProfile.relationship_intention,
      lifestyle: myProfile.lifestyle || {},
      communicationStyle: myProfile.communication_style,
      interests: interestsByUser.get(callerUser.id) || [],
      personalityAnswers: answersByUser.get(callerUser.id) || {},
      completenessScore: myProfile.completeness_score,
    };

    const scored = [];
    for (const row of candidateProfiles || []) {
      if (blockedSet.has(row.user_id)) continue;
      const candAge = calcAge(row.users.date_of_birth);
      if (candAge < 18) continue;
      if (myPrefs && (candAge < myPrefs.min_age || candAge > myPrefs.max_age)) continue;
      if (verifiedOnly && !row.users.is_verified) continue;
      if (cityFilter && cityFilter !== 'All' && row.city.toLowerCase() !== cityFilter.toLowerCase()) continue;

      const cand: CandidateProfile = {
        userId: row.user_id,
        displayName: row.display_name,
        age: candAge,
        genderIdentity: row.gender_identity,
        datingPreferences: row.dating_preferences || ['Everyone'],
        city: row.city,
        approxRegion: row.approx_region,
        approxDistanceKm: row.approx_distance_km,
        tamilProficiency: row.tamil_proficiency,
        relationshipIntention: row.relationship_intention,
        lifestyle: row.lifestyle || {},
        communicationStyle: row.communication_style,
        interests: interestsByUser.get(row.user_id) || [],
        personalityAnswers: answersByUser.get(row.user_id) || {},
        hasMutualLikeSignal: likedMeSet.has(row.user_id),
        completenessScore: row.completeness_score,
      };

      if (!passesMutualGenderFilter(meCandidate, cand)) continue;

      const compatibility = calculateAnbuMatchScore(meCandidate, cand, weights, myPrefs?.max_distance_km || 100);
      scored.push({
        userId: cand.userId,
        displayName: cand.displayName,
        age: cand.age,
        city: cand.city,
        isVerified: row.users.is_verified,
        isDemo: row.users.is_demo,
        compatibility,
      });
    }

    scored.sort((a, b) => b.compatibility.overallScore - a.compatibility.overallScore);

    return new Response(
      JSON.stringify({
        engine: 'AnbuMatch AI™ Edge Function',
        weights,
        dailySoulMatches: scored.slice(0, 3),
        matches: scored.slice(0, limit),
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (err) {
    console.error('anbu-match-ai edge function error:', err);
    return new Response(JSON.stringify({ error: 'Unable to compute compatibility scores right now.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});
