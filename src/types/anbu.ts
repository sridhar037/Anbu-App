import type { CompatibilityResult, AnbuWeights } from '../lib/anbuMatch.ts';
import type { AppLang } from '../lib/constants.ts';

export type ScreenId =
  | 'splash'
  | 'language'
  | 'welcome'
  | 'auth'
  | 'otp'
  | 'age_confirm'
  | 'connection_purpose'
  | 'gender_identity'
  | 'gender_preference'
  | 'profile_create'
  | 'photo_upload'
  | 'preferences'
  | 'search_preferences'
  | 'personality_quiz'
  | 'discover'
  | 'compatibility_detail'
  | 'likes_received'
  | 'connections'
  | 'messages'
  | 'moments'
  | 'ai_chat'
  | 'blog'
  | 'premium_pricing'
  | 'checkout'
  | 'payment_result'
  | 'profile_settings'
  | 'privacy_safety'
  | 'verification'
  | 'report_block'
  | 'help_support'
  | 'admin';

export interface MePayload {
  user: {
    id: number;
    uid: string;
    email: string;
    role: string;
    dateOfBirth: string | null;
    isAgeConfirmed: boolean;
    isVerified: boolean;
    isSuspended: boolean;
    isDemo: boolean;
    languagePref: AppLang;
  };
  profile: {
    displayName: string;
    genderIdentity: string;
    genderSelfDescription: string | null;
    showGenderIdentity: boolean;
    datingPreferences: string[];
    connectionPurposes: string[];
    city: string;
    state: string;
    approxRegion: string;
    preferredLanguage: string;
    motherTongue: string;
    languagesSpoken: string[];
    tamilProficiency: string;
    nativeDistrict: string | null;
    education: string | null;
    profession: string | null;
    relationshipIntention: string;
    lifestyle: Record<string, string>;
    communicationStyle: string;
    culturalPreferences: Record<string, unknown>;
    bio: string;
    voiceIntroUrl: string | null;
    voiceTranscript: string | null;
    voiceConsent: boolean;
    festivalPrompt: string | null;
    playlistUrl: string | null;
    hiddenFields: string[];
    pauseMode: boolean;
    invisibleMode: boolean;
    completenessScore: number;
  };
  photos: Array<{
    id: number;
    url: string;
    caption: string | null;
    sortOrder: number;
    isPrimary: boolean;
    moderationStatus: string;
  }>;
  preferences: {
    minAge: number;
    maxAge: number;
    maxDistanceKm: number;
    connectionPurposes: string[];
    preferredGenders: string[];
    preferredStates: string[];
    crossStateMatching: boolean;
    preferredCities: string[];
    preferredIntentions: string[];
    preferredLanguages: string[];
    nativeLanguageOnly: boolean;
    sameLanguagePriority: boolean;
    internationalMatching: boolean;
    preferredInterests: string[];
    lifestyleFilter: string | null;
    onlineOnly: boolean;
    verifiedOnly: boolean;
    recentlyActiveOnly: boolean;
  };
  interests: Array<{ slug: string; labelEn: string; labelTa: string }>;
  personalityAnswers: Array<{ questionKey: string; answerValue: string; answerLabel: string }>;
  subscription: {
    tier: 'free' | 'plus' | 'gold';
    billingCycle: 'monthly' | 'annual';
    status: string;
    autoRenew: boolean;
    currentPeriodEnd: string | null;
  };
  privacy: {
    readReceipts: boolean;
    showOnlineStatus: boolean;
    incognitoDiscovery: boolean;
    hideExactLocation: boolean;
    digitalWellbeingMinutes: number;
    highContrastMode: boolean;
  };
  consents: Array<{ consentType: string; granted: boolean; version: string }>;
  notifications: Array<{ id: number; type: string; title: string; body: string; isRead: boolean; createdAt: string }>;
  verification: { id: number; method: string; status: string; submittedAt: string } | null;
}

export interface DiscoverCandidate {
  userId: number;
  isDemo: boolean;
  isVerified: boolean;
  isOnline: boolean;
  displayName: string;
  age: number;
  genderIdentity: string | null;
  city: string;
  state: string;
  approxRegion: string;
  approxDistanceLabel: string;
  preferredLanguage: string;
  motherTongue: string;
  languagesSpoken: string[];
  languageConnection: string | null;
  tamilProficiency: string;
  connectionPurposes: string[];
  connectionCategory: 'friendship' | 'romantic' | 'both';
  nativeDistrict: string | null;
  education: string | null;
  profession: string | null;
  relationshipIntention: string;
  lifestyle: Record<string, string>;
  communicationStyle: string;
  culturalPreferences: {
    festivals?: string[];
    tamilCinema?: string;
    musicTaste?: string;
    foodLover?: string;
  };
  bio: string;
  voiceIntroUrl: string | null;
  voiceTranscript: string | null;
  voiceConsent: boolean;
  festivalPrompt: string | null;
  playlistUrl: string | null;
  photos: string[];
  interests: Array<{ labelEn: string; labelTa: string }>;
  manasuAnswersCount: number;
  compatibility: CompatibilityResult;
}

export interface MatchSummary {
  matchId: number;
  compatibilityScore: number;
  compatibilityBreakdown: Record<string, number>;
  createdAt: string;
  unreadCount: number;
  lastMessage: { content: string; createdAt: string; messageType: string } | null;
  partner: {
    userId: number;
    displayName: string;
    age: number;
    city: string;
    profession: string | null;
    relationshipIntention: string;
    playlistUrl: string | null;
    voiceTranscript: string | null;
    isVerified: boolean;
    isDemo: boolean;
    isOnline: boolean;
    photo: string | null;
    interests: string[];
  };
}

export interface ChatMessage {
  id: number;
  matchId: number;
  senderId: number;
  content: string;
  messageType: 'text' | 'voice' | 'image' | 'coffee_invite' | 'sticker';
  replyToId: number | null;
  reaction: string | null;
  isRead: boolean;
  isDeleted: boolean;
  flaggedSpam: boolean;
  createdAt: string;
  attachments?: Array<{
    id: number;
    mediaType: string;
    storageKey: string;
    metadata: Record<string, unknown>;
  }>;
}

export interface MomentItem {
  id: number;
  userId: number;
  category: string;
  promptTa: string;
  promptEn: string;
  caption: string;
  imageUrl: string | null;
  likesCount: number;
  createdAt: string;
  displayName: string;
  city: string;
  isDemo: boolean;
  isVerified: boolean;
  authorPhoto: string | null;
}

export interface PublicConfig {
  weights: AnbuWeights;
  pricing: {
    free: { name: string; nameTa: string; monthlyInr: number; annualInr: number; dailyLikes: number; superSparksPerWeek: number };
    plus: { name: string; nameTa: string; monthlyInr: number; annualInr: number; dailyLikes: number; superSparksPerWeek: number };
    gold: { name: string; nameTa: string; monthlyInr: number; annualInr: number; dailyLikes: number; superSparksPerWeek: number };
  };
  interests: Array<{ id: number; slug: string; labelEn: string; labelTa: string; category: string }>;
  integrations: {
    geminiConfigured: boolean;
    razorpayConfigured: boolean;
    firebasePhoneAuthEnabled: boolean;
    fcmHttpV1Configured: boolean;
  };
}

export interface ConnectionPreferencesPatch {
  connectionPurposes?: string[];
  genderIdentity?: string;
  genderSelfDescription?: string | null;
  showGenderIdentity?: boolean;
  preferredGenders?: string[];
  preferredLanguage?: string;
  motherTongue?: string;
  languagesSpoken?: string[];
  preferredLanguages?: string[];
  nativeLanguageOnly?: boolean;
  sameLanguagePriority?: boolean;
  internationalMatching?: boolean;
  languagePref?: AppLang;
  minAge?: number;
  maxAge?: number;
  maxDistanceKm?: number;
  state?: string;
  city?: string;
  preferredStates?: string[];
  preferredCities?: string[];
  crossStateMatching?: boolean;
  preferredInterests?: string[];
  preferredIntentions?: string[];
  lifestyleFilter?: string | null;
  onlineOnly?: boolean;
  verifiedOnly?: boolean;
  recentlyActiveOnly?: boolean;
  pauseMode?: boolean;
  invisibleMode?: boolean;
}
