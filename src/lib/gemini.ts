import { GoogleGenAI, ThinkingLevel, Type, type GenerateContentResponse } from '@google/genai';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server environment variables.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface ParsedGeminiError {
  status: number;
  code: string;
  message: string;
  retryable: boolean;
}

export function formatGeminiError(error: unknown): ParsedGeminiError {
  const raw = error instanceof Error ? error.message : String(error ?? 'Unknown AI error');
  let upstreamCode = 0;
  let upstreamStatus = '';
  let upstreamMessage = raw;

  try {
    const parsed = JSON.parse(raw) as {
      error?: { code?: number; message?: string; status?: string };
      code?: number;
      message?: string;
      status?: string;
    };
    const inner = parsed.error || parsed;
    if (typeof inner.code === 'number') upstreamCode = inner.code;
    if (typeof inner.status === 'string') upstreamStatus = inner.status;
    if (typeof inner.message === 'string') upstreamMessage = inner.message;
  } catch {
    // Plain text error
  }

  const lower = `${upstreamStatus} ${upstreamMessage} ${raw}`.toLowerCase();

  if (lower.includes('gemini_api_key is not configured')) {
    return {
      status: 500,
      code: 'API_KEY_MISSING',
      message: 'AI service key is not configured on the server.',
      retryable: false,
    };
  }
  if (upstreamCode === 403 || lower.includes('permission_denied') || lower.includes('api_key_invalid')) {
    return {
      status: 403,
      code: 'API_KEY_INVALID',
      message: 'AI service key was rejected. Please check GEMINI_API_KEY in Settings > Secrets.',
      retryable: false,
    };
  }
  if (upstreamCode === 429 || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      status: 429,
      code: 'RESOURCE_EXHAUSTED',
      message: 'AI service is busy right now due to rate limits. Please wait a few seconds and try again.',
      retryable: true,
    };
  }
  if (upstreamCode === 503 || lower.includes('unavailable') || lower.includes('high demand') || lower.includes('overloaded')) {
    return {
      status: 503,
      code: 'MODEL_UNAVAILABLE',
      message: 'AI model is temporarily experiencing high demand. Please tap Retry in a moment.',
      retryable: true,
    };
  }
  if (lower.includes('timeout') || lower.includes('timed out') || lower.includes('abort')) {
    return {
      status: 504,
      code: 'UPSTREAM_TIMEOUT',
      message: 'AI service took too long to respond. Please tap Retry.',
      retryable: true,
    };
  }
  return {
    status: 502,
    code: upstreamStatus || 'AI_UPSTREAM_ERROR',
    message: upstreamMessage.length > 220 ? `${upstreamMessage.slice(0, 220)}...` : upstreamMessage,
    retryable: true,
  };
}

function isRetryableGeminiError(error: unknown): boolean {
  const parsed = formatGeminiError(error);
  return parsed.retryable || parsed.status === 503 || parsed.status === 429 || parsed.status === 504;
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out after ${timeoutMs}ms`)), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

interface ResilientCallOptions {
  contents: unknown;
  systemInstruction?: string;
  responseMimeType?: string;
  responseSchema?: Record<string, unknown>;
  preferFastLite?: boolean;
  timeoutMs?: number;
}

/**
 * Calls @google/genai with low-latency thinking configuration, timeout protection,
 * exponential backoff, and automatic failover between active free-tier Gemini models
 * (gemini-3.1-flash-lite <-> gemini-4-hydrogen) to prevent 503 UNAVAILABLE spikes
 * and mobile reverse-proxy timeouts.
 */
async function generateWithResilience(
  opts: ResilientCallOptions
): Promise<{ response: GenerateContentResponse; modelUsed: string }> {
  const ai = getGeminiClient();
  const timeoutMs = opts.timeoutMs ?? 20_000;

  const attempts: Array<{ model: string; thinkingLevel: ThinkingLevel; delayMs: number }> = opts.preferFastLite
    ? [
        { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL, delayMs: 0 },
        { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL, delayMs: 650 },
        { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW, delayMs: 400 },
      ]
    : [
        { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW, delayMs: 0 },
        { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL, delayMs: 300 },
        { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL, delayMs: 900 },
      ];

  let lastError: unknown;

  for (const attempt of attempts) {
    if (attempt.delayMs > 0) {
      await sleep(attempt.delayMs);
    }
    try {
      const config: Record<string, unknown> = {
        thinkingConfig: { thinkingLevel: attempt.thinkingLevel },
      };
      if (opts.systemInstruction) config.systemInstruction = opts.systemInstruction;
      if (opts.responseMimeType) config.responseMimeType = opts.responseMimeType;
      if (opts.responseSchema) config.responseSchema = opts.responseSchema;

      const response = await withTimeout(
        ai.models.generateContent({
          model: attempt.model,
          contents: opts.contents as Parameters<typeof ai.models.generateContent>[0]['contents'],
          config: config as Parameters<typeof ai.models.generateContent>[0]['config'],
        }),
        timeoutMs,
        `Gemini ${attempt.model}`
      );

      if (response.text && response.text.trim().length > 0) {
        return { response, modelUsed: attempt.model };
      }
      lastError = new Error(`Empty response from ${attempt.model}`);
    } catch (error) {
      lastError = error;
      if (!isRetryableGeminiError(error)) {
        throw error;
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error('AI service is temporarily unavailable.');
}

export async function generateTamilIcebreakers(params: {
  myName: string;
  matchName: string;
  sharedInterests: string[];
  matchCity: string;
  relationshipIntention: string;
  voiceTranscript?: string | null;
}) {
  const prompt = `Generate 4 warm, respectful, culturally authentic conversation starters for two consenting Tamil-speaking adults who matched on ANBU (அன்பு).
Only use these explicitly shared fields:
- Match Name: ${params.matchName}
- Match City: ${params.matchCity}
- Shared Interests: ${params.sharedInterests.join(', ') || 'Tamil culture, coffee, travel'}
- Relationship Intention: ${params.relationshipIntention}
${params.voiceTranscript ? `- Approved Voice Intro Transcript: "${params.voiceTranscript}"` : ''}

Strict safety rules:
- Never assume or mention caste, religion, horoscope, or physical appearance.
- Provide a natural mix of Tamil script, Tanglish (warm everyday Tamil in English letters), and English.
- Keep each opener genuine, friendly, and easy to reply to.`;

  const { response } = await generateWithResilience({
    contents: prompt,
    preferFastLite: true,
    responseMimeType: 'application/json',
    responseSchema: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          style: { type: Type.STRING, description: 'Tamil, Tanglish, or Playful English' },
          text: { type: Type.STRING, description: 'The conversation starter message' },
          translationHint: { type: Type.STRING, description: 'Short friendly note or English meaning' },
        },
        required: ['style', 'text', 'translationHint'],
      },
    },
  });

  const raw = (response.text ?? '[]').trim();
  return JSON.parse(raw) as Array<{ style: string; text: string; translationHint: string }>;
}

export async function generateCompatibilityNarrative(params: {
  myProfile: { city: string; intention: string; communication: string; interests: string[] };
  targetProfile: { name: string; city: string; intention: string; communication: string; interests: string[] };
  score: number;
  sharedInterests: string[];
}) {
  const prompt = `Write a warm, clear, grounded compatibility insight for ANBU (அன்பு) in both English and Tamil.
Data (voluntarily shared only):
- User 1: ${params.myProfile.city}, goal: ${params.myProfile.intention}, communication: ${params.myProfile.communication}, interests: ${params.myProfile.interests.join(', ')}
- ${params.targetProfile.name}: ${params.targetProfile.city}, goal: ${params.targetProfile.intention}, communication: ${params.targetProfile.communication}, interests: ${params.targetProfile.interests.join(', ')}
- Computed AnbuMatch score: ${params.score}%
- Shared interests: ${params.sharedInterests.join(', ') || 'Mutual cultural curiosity'}

Rules:
- Never claim guaranteed romantic success.
- Never infer caste, religion, or sensitive traits.
- Keep English summary to 2 concise sentences and Tamil summary to 2 warm natural Tamil sentences, plus 1 thoughtful first coffee date idea.`;

  const { response } = await generateWithResilience({
    contents: prompt,
    preferFastLite: true,
    responseMimeType: 'application/json',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        summaryEn: { type: Type.STRING },
        summaryTa: { type: Type.STRING },
        coffeeIdea: { type: Type.STRING },
      },
      required: ['summaryEn', 'summaryTa', 'coffeeIdea'],
    },
  });

  return JSON.parse((response.text ?? '{}').trim()) as {
    summaryEn: string;
    summaryTa: string;
    coffeeIdea: string;
  };
}

export async function generateProfileBioAssist(params: {
  displayName: string;
  city: string;
  profession: string;
  interests: string[];
  intention: string;
  tone: 'warm' | 'witty' | 'poetic_tamil';
}) {
  const prompt = `Help write 3 authentic, respectful dating profile bios for a Tamil adult on ANBU (அன்பு).
Details:
- Name: ${params.displayName}
- City: ${params.city}
- Profession: ${params.profession || 'Professional'}
- Interests: ${params.interests.join(', ') || 'Filter coffee, Tamil music, books'}
- Looking for: ${params.intention}
- Preferred tone: ${params.tone}

Rules:
- Each bio must be 2–3 sentences, natural and grounded, blending Tamil warmth with modern clarity.
- Avoid clichés and never reference caste, religion, or physical stereotypes.`;

  const { response } = await generateWithResilience({
    contents: prompt,
    preferFastLite: true,
    responseMimeType: 'application/json',
    responseSchema: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          bio: { type: Type.STRING },
        },
        required: ['label', 'bio'],
      },
    },
  });

  return JSON.parse((response.text ?? '[]').trim()) as Array<{ label: string; bio: string }>;
}

export async function generateVoiceTopicsFromTranscript(transcript: string) {
  const prompt = `A user voluntarily recorded and approved this 20-second voice introduction transcript on ANBU:
"${transcript}"

Suggest 3 lighthearted conversation topics based ONLY on the explicit words in the transcript.
Strict rule: Do NOT infer personality traits, emotions, psychology, or sensitive attributes from voice characteristics.`;

  const { response } = await generateWithResilience({
    contents: prompt,
    preferFastLite: true,
    responseMimeType: 'application/json',
    responseSchema: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  });

  return JSON.parse((response.text ?? '[]').trim()) as string[];
}

export interface AnbuChatTurn {
  role: 'user' | 'model';
  text: string;
}

export interface AnbuChatResult {
  reply: string;
  transcript?: string;
  modelUsed: string;
}

export interface AiCompanionLanguageOption {
  code: 'en' | 'ta' | 'hi' | 'ml' | 'te' | 'kn';
  englishName: string;
  nativeName: string;
  script: string;
  greeting: string;
}

/**
 * ANBU AI Dost supports English + the Major 5 Indian Languages:
 * Tamil, Hindi, Malayalam, Telugu, and Kannada.
 */
export const AI_COMPANION_MAJOR_LANGUAGES: AiCompanionLanguageOption[] = [
  { code: 'en', englishName: 'English', nativeName: 'English', script: 'English', greeting: 'Hello' },
  { code: 'ta', englishName: 'Tamil', nativeName: 'தமிழ்', script: 'Tamil script', greeting: 'வணக்கம்' },
  { code: 'hi', englishName: 'Hindi', nativeName: 'हिन्दी', script: 'Devanagari script', greeting: 'नमस्ते' },
  { code: 'ml', englishName: 'Malayalam', nativeName: 'മലയാളം', script: 'Malayalam script', greeting: 'നമസ്കാരം' },
  { code: 'te', englishName: 'Telugu', nativeName: 'తెలుగు', script: 'Telugu script', greeting: 'నమస్కారం' },
  { code: 'kn', englishName: 'Kannada', nativeName: 'ಕನ್ನಡ', script: 'Kannada script', greeting: 'ನಮಸ್ಕಾರ' },
];

export function resolveAiCompanionLanguage(input?: string): AiCompanionLanguageOption {
  const norm = (input || '').trim().toLowerCase();
  const matched = AI_COMPANION_MAJOR_LANGUAGES.find(
    (item) =>
      item.code === norm ||
      item.englishName.toLowerCase() === norm ||
      item.nativeName.toLowerCase() === norm ||
      (norm === 'kanna' && item.code === 'kn')
  );
  return matched || AI_COMPANION_MAJOR_LANGUAGES[0];
}

export async function chatWithAnbuCompanion(params: {
  message?: string;
  audioBase64?: string;
  audioMimeType?: string;
  history: AnbuChatTurn[];
  languageName: string;
  languageNativeName: string;
  userName?: string;
  userCity?: string;
}): Promise<AnbuChatResult> {
  const hasAudio = Boolean(params.audioBase64 && params.audioBase64.length > 20);
  const cleanMessage = (params.message || '').trim();
  const resolvedLang = resolveAiCompanionLanguage(params.languageName);

  const systemInstruction = `You are ANBU AI Dost — a warm, intelligent, friendly, culturally grounded companion inside the ANBU (அன்பு) Indian social connection & matchmaking application.

SUPPORTED LANGUAGES (MAJOR 5 INDIAN LANGUAGES + ENGLISH):
- You specialize in 6 languages: Tamil (தமிழ்), Hindi (हिन्दी), Malayalam (മലയാളം), Telugu (తెలుగు), Kannada (ಕನ್ನಡ), and English.
- Active selected language: ${resolvedLang.englishName} (${resolvedLang.nativeName}).
- Reply naturally and fluently in ${resolvedLang.englishName} (${resolvedLang.script}) unless the user explicitly writes or speaks in another of the 6 supported languages (Tamil, Hindi, Malayalam, Telugu, Kannada, or English), in which case match the language they used smoothly.
- Use authentic, natural native script for Tamil, Hindi, Malayalam, Telugu, and Kannada (not awkward word-for-word translation).

SCOPE & HELPFULNESS:
- Answer EVERY safe question clearly, practically, and warmly with no unnecessary restrictions:
  1. ANBU app features (Native Connect, Discover, Manasu Match Quiz, Voice Vibe, Direct UPI QR & Razorpay plans, Privacy/Block/Report, Verification, Blog, Customer Support & Settings).
  2. Lifestyle, daily life, food, travel, fitness, wellness, hobbies, music, movies, festivals, career, studies, and technology.
  3. Love life, dating advice, healthy friendships, emotional intelligence, family conversations, marriage & long-term relationships, communication skills, and self-confidence.
  4. General knowledge, everyday questions, creative writing, message drafting, and thoughtful conversation.
- Keep answers crisp, friendly, and easy to read on mobile (1–4 short paragraphs or bullet points unless the user asks for a detailed answer).
- Never stereotype by caste, religion, or region.
${params.userName ? `User's name: ${params.userName}${params.userCity ? ` (from ${params.userCity})` : ''}.` : ''}`;

  const trimmedHistory = params.history
    .filter((turn) => turn.text && turn.text.trim().length > 0)
    .slice(-10)
    .map((turn) => ({
      role: turn.role,
      parts: [{ text: turn.text.slice(0, 2000) }],
    }));

  if (hasAudio) {
    const mimeType = params.audioMimeType || 'audio/webm';
    const userParts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
      {
        inlineData: {
          mimeType,
          data: params.audioBase64!,
        },
      },
      {
        text: cleanMessage
          ? `Listen to this voice message (additional note: "${cleanMessage}"). First transcribe accurately what the user said in "transcript", then provide a helpful, warm answer in "reply" in the same language they spoke (English or any Indian language).`
          : 'Listen to this voice message. First transcribe accurately what the user said in "transcript", then provide a helpful, warm answer in "reply" in the same language they spoke (English or any Indian language).',
      },
    ];

    const { response, modelUsed } = await generateWithResilience({
      contents: [
        ...trimmedHistory,
        {
          role: 'user',
          parts: userParts,
        },
      ],
      systemInstruction,
      preferFastLite: true,
      timeoutMs: 25_000,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          transcript: { type: Type.STRING, description: 'Accurate transcript of the user voice message' },
          reply: { type: Type.STRING, description: 'Warm, helpful answer to the user' },
        },
        required: ['transcript', 'reply'],
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim()) as { transcript?: string; reply?: string };
    return {
      transcript: parsed.transcript?.trim() || 'Voice message',
      reply: parsed.reply?.trim() || 'I heard your voice message! How else can I help you today?',
      modelUsed,
    };
  }

  const contents = [
    ...trimmedHistory,
    {
      role: 'user' as const,
      parts: [{ text: cleanMessage }],
    },
  ];

  const { response, modelUsed } = await generateWithResilience({
    contents,
    systemInstruction,
    preferFastLite: true,
    timeoutMs: 20_000,
  });

  return {
    reply: (response.text ?? '').trim() || 'I am here to help! Could you please rephrase your question?',
    modelUsed,
  };
}

export interface TranslatedBlogPayload {
  title: string;
  subtitle: string;
  categoryLabel: string;
  readTimeLabel: string;
  authorLabel: string;
  summary: string;
  sections: Array<{ heading: string; body: string }>;
  keyTakeaways: string[];
  safetyTips: string[];
  closingSummary: string;
  uiLabels: {
    keyTakeawaysHeading: string;
    safetyTipsHeading: string;
    closingHeading: string;
    backToStories: string;
    discussInAi: string;
    readFullStory: string;
  };
}

/**
 * Verified language-code mapping for all 22 Constitutionally Scheduled Indian Languages
 * plus English and supported regional Indian languages.
 */
export const VERIFIED_TRANSLATION_LANGUAGES: Record<
  string,
  { code: string; englishName: string; nativeName: string; script: string }
> = {
  en: { code: 'en', englishName: 'English', nativeName: 'English', script: 'Latin' },
  ta: { code: 'ta', englishName: 'Tamil', nativeName: 'தமிழ்', script: 'Tamil script' },
  te: { code: 'te', englishName: 'Telugu', nativeName: 'తెలుగు', script: 'Telugu script' },
  ml: { code: 'ml', englishName: 'Malayalam', nativeName: 'മലയാളം', script: 'Malayalam script' },
  kn: { code: 'kn', englishName: 'Kannada', nativeName: 'ಕನ್ನಡ', script: 'Kannada script' },
  hi: { code: 'hi', englishName: 'Hindi', nativeName: 'हिन्दी', script: 'Devanagari script' },
  bn: { code: 'bn', englishName: 'Bengali', nativeName: 'বাংলা', script: 'Bengali script' },
  mr: { code: 'mr', englishName: 'Marathi', nativeName: 'मराठी', script: 'Devanagari script' },
  gu: { code: 'gu', englishName: 'Gujarati', nativeName: 'ગુજરાતી', script: 'Gujarati script' },
  pa: { code: 'pa', englishName: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', script: 'Gurmukhi script' },
  ur: { code: 'ur', englishName: 'Urdu', nativeName: 'اردو', script: 'Perso-Arabic (Nastaliq) script' },
  or: { code: 'or', englishName: 'Odia', nativeName: 'ଓଡ଼ିଆ', script: 'Odia script' },
  as: { code: 'as', englishName: 'Assamese', nativeName: 'অসমীয়া', script: 'Assamese script' },
  sa: { code: 'sa', englishName: 'Sanskrit', nativeName: 'संस्कृतम्', script: 'Devanagari script' },
  ks: { code: 'ks', englishName: 'Kashmiri', nativeName: 'कश्मीरी', script: 'Devanagari script' },
  sd: { code: 'sd', englishName: 'Sindhi', nativeName: 'सिंधी', script: 'Devanagari script' },
  kok: { code: 'kok', englishName: 'Konkani', nativeName: 'कोंकणी', script: 'Devanagari script' },
  mni: { code: 'mni', englishName: 'Manipuri (Meitei)', nativeName: 'মণিপুরী', script: 'Bengali/Meitei script' },
  ne: { code: 'ne', englishName: 'Nepali', nativeName: 'नेपाली', script: 'Devanagari script' },
  brx: { code: 'brx', englishName: 'Bodo', nativeName: 'बोडो', script: 'Devanagari script' },
  doi: { code: 'doi', englishName: 'Dogri', nativeName: 'डोगरी', script: 'Devanagari script' },
  sat: { code: 'sat', englishName: 'Santali', nativeName: 'संताली', script: 'Devanagari or Ol Chiki script' },
  mai: { code: 'mai', englishName: 'Maithili', nativeName: 'मैथिली', script: 'Devanagari script' },
};

export async function translateBlogArticle(params: {
  targetLanguageCode: string;
  targetLanguageName: string;
  targetLanguageNativeName: string;
  targetScript?: string;
  article: TranslatedBlogPayload;
}): Promise<{ translated: TranslatedBlogPayload; modelUsed: string }> {
  const scriptHint = params.targetScript || 'authentic native script';
  const prompt = `Translate the ENTIRE relationship & lifestyle blog article JSON below into natural, fluent ${params.targetLanguageName} (${params.targetLanguageNativeName}, ISO code: ${params.targetLanguageCode}) using its ${scriptHint}.

STRICT REQUIREMENTS:
1. Translate EVERY single field completely into ${params.targetLanguageName} (${scriptHint}):
   - title, subtitle, categoryLabel, readTimeLabel, authorLabel, summary
   - EVERY item in sections (both heading with preserved numbering like "1.", "2." and full body paragraph)
   - EVERY item in keyTakeaways
   - EVERY item in safetyTips (keep Indian helpline numbers 112, 181, 1930 unchanged)
   - closingSummary
   - ALL fields inside uiLabels
2. Use natural, idiomatic native ${params.targetLanguageName} — NOT transliteration and NOT English sentences left untranslated.
3. Keep the brand name "ANBU" recognizable where appropriate, and keep all JSON keys in exact English schema names.
4. Preserve paragraph meaning, warmth, numbered headings, safety facts, and cultural context.

Source English Article JSON:
${JSON.stringify(params.article)}`;

  const { response, modelUsed } = await generateWithResilience({
    contents: prompt,
    preferFastLite: true,
    timeoutMs: 28_000,
    responseMimeType: 'application/json',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        subtitle: { type: Type.STRING },
        categoryLabel: { type: Type.STRING },
        readTimeLabel: { type: Type.STRING },
        authorLabel: { type: Type.STRING },
        summary: { type: Type.STRING },
        sections: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              heading: { type: Type.STRING },
              body: { type: Type.STRING },
            },
            required: ['heading', 'body'],
          },
        },
        keyTakeaways: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        safetyTips: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        closingSummary: { type: Type.STRING },
        uiLabels: {
          type: Type.OBJECT,
          properties: {
            keyTakeawaysHeading: { type: Type.STRING },
            safetyTipsHeading: { type: Type.STRING },
            closingHeading: { type: Type.STRING },
            backToStories: { type: Type.STRING },
            discussInAi: { type: Type.STRING },
            readFullStory: { type: Type.STRING },
          },
          required: [
            'keyTakeawaysHeading',
            'safetyTipsHeading',
            'closingHeading',
            'backToStories',
            'discussInAi',
            'readFullStory',
          ],
        },
      },
      required: [
        'title',
        'subtitle',
        'categoryLabel',
        'readTimeLabel',
        'authorLabel',
        'summary',
        'sections',
        'keyTakeaways',
        'safetyTips',
        'closingSummary',
        'uiLabels',
      ],
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as TranslatedBlogPayload;

  // Validate completeness and ensure non-English target did not silently return untranslated English
  if (
    !parsed ||
    typeof parsed.title !== 'string' ||
    !parsed.title.trim() ||
    !Array.isArray(parsed.sections) ||
    parsed.sections.length === 0
  ) {
    throw new Error(`Translation returned incomplete content for ${params.targetLanguageName}.`);
  }

  if (
    params.targetLanguageCode !== 'en' &&
    parsed.title.trim().toLowerCase() === params.article.title.trim().toLowerCase()
  ) {
    throw new Error(`Translation service returned untranslated English instead of ${params.targetLanguageName}.`);
  }

  return { translated: parsed, modelUsed };
}
