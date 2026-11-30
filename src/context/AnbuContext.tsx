import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  ConfirmationResult,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  RecaptchaVerifier,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import { auth, googleAuthProvider, syncLanguagePreferencesToFirestore } from '../lib/firebase.ts';
import type { AppLang } from '../lib/constants.ts';
import { translateUi, type UiDictionary } from '../lib/indianLanguages.ts';
import {
  mapFirebasePhoneAuthError,
  maskPhoneNumber,
  normalizeAndValidateE164,
  withTimeout,
  type MappedPhoneAuthError,
} from '../lib/phoneOtp.ts';
import type {
  ConnectionPreferencesPatch,
  DiscoverCandidate,
  MatchSummary,
  MePayload,
  PublicConfig,
  ScreenId,
} from '../types/anbu.ts';

export interface LanguagePrefsDraft {
  motherTongue: string;
  languagesSpoken: string[];
  preferredMatchingLanguages: string[];
  nativeLanguageOnly: boolean;
  sameLanguagePriority: boolean;
  crossStateMatching: boolean;
  internationalMatching: boolean;
}

interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'error';
}

interface CheckoutSelection {
  tier: 'plus' | 'gold';
  billingCycle: 'monthly' | 'annual';
}

interface PaymentResultState {
  status: 'verified' | 'sandbox_preview' | 'pending_upi' | 'failed';
  tier: string;
  amountInr: number;
  invoiceNumber: string;
  reason?: string;
}

interface AnbuContextValue {
  firebaseUser: FirebaseUser | null;
  authLoading: boolean;
  me: MePayload | null;
  publicConfig: PublicConfig | null;
  screen: ScreenId;
  setScreen: (s: ScreenId) => void;
  lang: AppLang;
  setLang: (l: AppLang) => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  demoMode: boolean;
  setDemoMode: (v: boolean) => void;
  selectedCandidate: DiscoverCandidate | null;
  setSelectedCandidate: (c: DiscoverCandidate | null) => void;
  activeMatch: MatchSummary | null;
  setActiveMatch: (m: MatchSummary | null) => void;
  reportTarget: { userId: number; name: string } | null;
  setReportTarget: (t: { userId: number; name: string } | null) => void;
  checkoutSelection: CheckoutSelection;
  setCheckoutSelection: (c: CheckoutSelection) => void;
  paymentResult: PaymentResultState | null;
  setPaymentResult: (r: PaymentResultState | null) => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string, mode: 'signin' | 'signup') => Promise<void>;
  sendPhoneOtp: (
    phoneNumber: string,
    recaptchaContainerId: string,
    recaptchaMode?: 'invisible' | 'normal'
  ) => Promise<boolean>;
  resendPhoneOtp: (
    recaptchaContainerId: string,
    recaptchaMode?: 'invisible' | 'normal'
  ) => Promise<boolean>;
  verifyPhoneOtp: (code: string) => Promise<boolean>;
  clearRecaptchaVerifier: (containerId?: string) => void;
  resetPhoneOtpFlow: () => void;
  clearPhoneOtpError: () => void;
  pendingPhone: string;
  maskedPendingPhone: string;
  hasPendingOtp: boolean;
  otpSending: boolean;
  otpSentAt: number | null;
  phoneOtpError: MappedPhoneAuthError | null;
  logout: () => Promise<void>;
  refreshMe: () => Promise<MePayload | null>;
  saveConnectionPreferences: (patch: ConnectionPreferencesPatch) => Promise<MePayload | null>;
  languageDraft: LanguagePrefsDraft;
  setLanguageDraft: React.Dispatch<React.SetStateAction<LanguagePrefsDraft>>;
  saveLanguagePreferences: (
    next: Partial<LanguagePrefsDraft> & { interfaceLanguage?: AppLang }
  ) => Promise<MePayload | null>;
  apiFetch: <T = unknown>(url: string, options?: RequestInit) => Promise<T>;
  toast: (text: string, tone?: 'info' | 'success' | 'error') => void;
  toasts: ToastMessage[];
  lastWsEvent: Record<string, unknown> | null;
  sendWsEvent: (payload: Record<string, unknown>) => void;
  t: (en: string, ta: string) => string;
  tr: (key: keyof UiDictionary) => string;
}

const DEFAULT_LANGUAGE_DRAFT: LanguagePrefsDraft = {
  motherTongue: 'Tamil',
  languagesSpoken: ['Tamil', 'English'],
  preferredMatchingLanguages: ['Tamil'],
  nativeLanguageOnly: false,
  sameLanguagePriority: true,
  crossStateMatching: true,
  internationalMatching: false,
};

const AnbuContext = createContext<AnbuContextValue | null>(null);

export const AnbuProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [me, setMe] = useState<MePayload | null>(null);
  const [publicConfig, setPublicConfig] = useState<PublicConfig | null>(null);
  const [screen, setScreenState] = useState<ScreenId>('splash');
  const [lang, setLangState] = useState<AppLang>(() => {
    try {
      const saved = window.localStorage.getItem('anbu_ui_lang');
      if (saved) return saved as AppLang;
    } catch {
      // ignore storage restrictions
    }
    return 'bilingual';
  });
  const [languageDraft, setLanguageDraft] = useState<LanguagePrefsDraft>(() => {
    try {
      const raw = window.localStorage.getItem('anbu_lang_prefs');
      if (raw) {
        return { ...DEFAULT_LANGUAGE_DRAFT, ...JSON.parse(raw) };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_LANGUAGE_DRAFT;
  });
  const [darkMode, setDarkMode] = useState(false);
  const [demoMode, setDemoMode] = useState(true);

  const setLang = useCallback((nextLang: AppLang) => {
    setLangState(nextLang);
    try {
      window.localStorage.setItem('anbu_ui_lang', nextLang);
    } catch {
      // ignore storage restrictions
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === 'bilingual' ? 'ta' : lang;
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    try {
      window.localStorage.setItem('anbu_lang_prefs', JSON.stringify(languageDraft));
    } catch {
      // ignore storage errors
    }
  }, [languageDraft]);

  const screenRef = useRef<ScreenId>('splash');
  const setScreen = useCallback((next: ScreenId) => {
    if (next === screenRef.current) return;
    screenRef.current = next;
    setScreenState(next);
    try {
      window.history.pushState({ anbuScreen: next }, '');
    } catch {
      // ignore history errors in restricted iframes
    }
  }, []);

  useEffect(() => {
    try {
      window.history.replaceState({ anbuScreen: screenRef.current }, '');
    } catch {
      // ignore history errors
    }
    const onPopState = (ev: PopStateEvent) => {
      const target = (ev.state as { anbuScreen?: ScreenId } | null)?.anbuScreen;
      if (target) {
        screenRef.current = target;
        setScreenState(target);
      } else if (screenRef.current !== 'discover' && screenRef.current !== 'splash') {
        const fallback: ScreenId = auth.currentUser ? 'discover' : 'welcome';
        screenRef.current = fallback;
        setScreenState(fallback);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const [selectedCandidate, setSelectedCandidate] = useState<DiscoverCandidate | null>(null);
  const [activeMatch, setActiveMatch] = useState<MatchSummary | null>(null);
  const [reportTarget, setReportTarget] = useState<{ userId: number; name: string } | null>(null);
  const [checkoutSelection, setCheckoutSelection] = useState<CheckoutSelection>({
    tier: 'plus',
    billingCycle: 'monthly',
  });
  const [paymentResult, setPaymentResult] = useState<PaymentResultState | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [lastWsEvent, setLastWsEvent] = useState<Record<string, unknown> | null>(null);

  const [pendingPhone, setPendingPhone] = useState('');
  const [maskedPendingPhone, setMaskedPendingPhone] = useState('');
  const [hasPendingOtp, setHasPendingOtp] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpSentAt, setOtpSentAt] = useState<number | null>(null);
  const [phoneOtpError, setPhoneOtpError] = useState<MappedPhoneAuthError | null>(null);

  const tokenRef = useRef<string | null>(null);
  const meRef = useRef<MePayload | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);
  const recaptchaContainerIdRef = useRef<string | null>(null);
  const recaptchaModeRef = useRef<'invisible' | 'normal' | null>(null);
  const confirmationResultRef = useRef<ConfirmationResult | null>(null);
  const otpSendingRef = useRef(false);

  useEffect(() => {
    meRef.current = me;
  }, [me]);

  const toast = useCallback((text: string, tone: 'info' | 'success' | 'error' = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      return next;
    });
  }, []);

  const t = useCallback(
    (en: string, ta: string) => {
      if (lang === 'ta') return ta;
      if (lang === 'bilingual') return `${ta} · ${en}`;
      return en;
    },
    [lang]
  );

  const tr = useCallback((key: keyof UiDictionary) => translateUi(lang, key), [lang]);

  const apiFetch = useCallback(
    async <T = unknown>(url: string, options: RequestInit = {}): Promise<T> => {
      const execute = async (forceRefreshToken: boolean): Promise<Response> => {
        let token = tokenRef.current;
        if (auth.currentUser) {
          token = await auth.currentUser.getIdToken(forceRefreshToken);
          tokenRef.current = token;
        }

        const headers = new Headers(options.headers || {});
        if (!headers.has('Content-Type') && options.body) {
          headers.set('Content-Type', 'application/json');
        }
        if (token) {
          headers.set('Authorization', `Bearer ${token}`);
        }

        return fetch(url, { ...options, headers });
      };

      let resp = await execute(false);
      if (resp.status === 401 && auth.currentUser) {
        resp = await execute(true);
      }

      const contentType = resp.headers.get('content-type') || '';
      const isJson = contentType.toLowerCase().includes('application/json');

      if (!isJson) {
        const preview = (await resp.text().catch(() => '')).trim().slice(0, 120);
        if (preview.toLowerCase().startsWith('<!doctype') || preview.toLowerCase().startsWith('<html')) {
          throw new Error(
            resp.status === 404
              ? 'Backend API route not found. Please ensure the ANBU server is running.'
              : 'Server returned an HTML page instead of JSON. Please refresh or retry in a moment.'
          );
        }
        throw new Error(`Unexpected server response (${resp.status}). Please retry.`);
      }

      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        const msg = (data as { error?: string }).error || `Request failed (${resp.status})`;
        throw new Error(msg);
      }
      return data as T;
    },
    []
  );

  const refreshMe = useCallback(async () => {
    if (!auth.currentUser) return null;
    try {
      const data = await apiFetch<MePayload>('/api/me');
      meRef.current = data;
      setMe(data);
      if (data.user.languagePref) {
        setLang(data.user.languagePref as AppLang);
      }
      if (data.profile || data.preferences) {
        const mt = data.profile?.motherTongue || data.profile?.preferredLanguage || 'Tamil';
        setLanguageDraft({
          motherTongue: mt,
          languagesSpoken:
            data.profile?.languagesSpoken && data.profile.languagesSpoken.length > 0
              ? data.profile.languagesSpoken
              : [mt, 'English'],
          preferredMatchingLanguages:
            data.preferences?.preferredLanguages && data.preferences.preferredLanguages.length > 0
              ? data.preferences.preferredLanguages
              : [mt],
          nativeLanguageOnly: Boolean(data.preferences?.nativeLanguageOnly),
          sameLanguagePriority: data.preferences?.sameLanguagePriority ?? true,
          crossStateMatching: data.preferences?.crossStateMatching ?? true,
          internationalMatching: Boolean(data.preferences?.internationalMatching),
        });
      }
      return data;
    } catch (error) {
      console.error('refreshMe error:', error);
      return null;
    }
  }, [apiFetch, setLang]);

  const saveLanguagePreferences = useCallback(
    async (
      patch: Partial<LanguagePrefsDraft> & { interfaceLanguage?: AppLang }
    ): Promise<MePayload | null> => {
      const merged: LanguagePrefsDraft = {
        ...languageDraft,
        ...patch,
      };
      if (merged.motherTongue && !merged.languagesSpoken.includes(merged.motherTongue)) {
        merged.languagesSpoken = [merged.motherTongue, ...merged.languagesSpoken];
      }
      if (merged.preferredMatchingLanguages.length === 0 && merged.motherTongue) {
        merged.preferredMatchingLanguages = [merged.motherTongue];
      }

      setLanguageDraft(merged);
      const nextUiLang = patch.interfaceLanguage || lang;
      if (patch.interfaceLanguage) {
        setLang(patch.interfaceLanguage);
      }

      if (!auth.currentUser) {
        return null;
      }

      await apiFetch('/api/me/language-preferences', {
        method: 'PUT',
        body: JSON.stringify({
          languagePref: nextUiLang,
          motherTongue: merged.motherTongue,
          languagesSpoken: merged.languagesSpoken,
          preferredMatchingLanguages: merged.preferredMatchingLanguages,
          nativeLanguageOnly: merged.nativeLanguageOnly,
          sameLanguagePriority: merged.sameLanguagePriority,
          crossStateMatching: merged.crossStateMatching,
          internationalMatching: merged.internationalMatching,
        }),
      });

      await syncLanguagePreferencesToFirestore(
        auth.currentUser.uid,
        {
          motherTongue: merged.motherTongue,
          languagesSpoken: merged.languagesSpoken,
          preferredMatchingLanguages: merged.preferredMatchingLanguages,
          nativeLanguageOnly: merged.nativeLanguageOnly,
          sameLanguagePriority: merged.sameLanguagePriority,
          crossStateMatching: merged.crossStateMatching,
          internationalMatching: merged.internationalMatching,
          interfaceLanguage: nextUiLang,
        },
        {
          motherTongueDisplay: merged.motherTongue,
          languagesDisplay: merged.languagesSpoken,
          state: meRef.current?.profile?.state || 'Tamil Nadu',
          city: meRef.current?.profile?.city || 'Chennai',
        }
      );

      return refreshMe();
    },
    [apiFetch, lang, languageDraft, refreshMe, setLang]
  );

  const saveConnectionPreferences = useCallback(
    async (patch: ConnectionPreferencesPatch): Promise<MePayload | null> => {
      const currentMe = meRef.current;
      const curProf = currentMe?.profile;
      const curPref = currentMe?.preferences;

      const profilePatch: Record<string, unknown> = {};
      if (patch.connectionPurposes !== undefined) {
        profilePatch.connectionPurposes = patch.connectionPurposes;
      }
      if (patch.genderIdentity !== undefined) {
        profilePatch.genderIdentity = patch.genderIdentity;
      }
      if (patch.genderSelfDescription !== undefined) {
        profilePatch.genderSelfDescription = patch.genderSelfDescription;
      }
      if (patch.showGenderIdentity !== undefined) {
        profilePatch.showGenderIdentity = patch.showGenderIdentity;
      }
      if (patch.preferredGenders !== undefined) {
        profilePatch.datingPreferences = patch.preferredGenders;
      }
      if (patch.state !== undefined) {
        profilePatch.state = patch.state;
        profilePatch.approxRegion = patch.state;
      }
      if (patch.city !== undefined) {
        profilePatch.city = patch.city;
      }
      if (patch.preferredLanguage !== undefined) {
        profilePatch.preferredLanguage = patch.preferredLanguage;
      }
      if (patch.motherTongue !== undefined) {
        profilePatch.motherTongue = patch.motherTongue;
        profilePatch.preferredLanguage = patch.motherTongue;
      }
      if (patch.languagesSpoken !== undefined) {
        profilePatch.languagesSpoken = patch.languagesSpoken;
      }
      if (patch.languagePref !== undefined) {
        profilePatch.languagePref = patch.languagePref;
        setLang(patch.languagePref);
      }
      if (patch.pauseMode !== undefined) {
        profilePatch.pauseMode = patch.pauseMode;
      }
      if (patch.invisibleMode !== undefined) {
        profilePatch.invisibleMode = patch.invisibleMode;
      }

      const hasPrefUpdate =
        patch.connectionPurposes !== undefined ||
        patch.preferredGenders !== undefined ||
        patch.preferredLanguage !== undefined ||
        patch.motherTongue !== undefined ||
        patch.languagesSpoken !== undefined ||
        patch.preferredLanguages !== undefined ||
        patch.nativeLanguageOnly !== undefined ||
        patch.sameLanguagePriority !== undefined ||
        patch.internationalMatching !== undefined ||
        patch.minAge !== undefined ||
        patch.maxAge !== undefined ||
        patch.maxDistanceKm !== undefined ||
        patch.state !== undefined ||
        patch.city !== undefined ||
        patch.preferredStates !== undefined ||
        patch.preferredCities !== undefined ||
        patch.crossStateMatching !== undefined ||
        patch.preferredInterests !== undefined ||
        patch.preferredIntentions !== undefined ||
        patch.lifestyleFilter !== undefined ||
        patch.onlineOnly !== undefined ||
        patch.verifiedOnly !== undefined ||
        patch.recentlyActiveOnly !== undefined;

      if (Object.keys(profilePatch).length > 0) {
        await apiFetch('/api/me/profile', {
          method: 'PUT',
          body: JSON.stringify(profilePatch),
        });
      }

      if (hasPrefUpdate) {
        const minAge = Math.max(18, patch.minAge ?? curPref?.minAge ?? 21);
        const maxAge = Math.max(minAge, patch.maxAge ?? curPref?.maxAge ?? 36);
        const motherTongueVal =
          patch.motherTongue ?? curProf?.motherTongue ?? patch.preferredLanguage ?? curProf?.preferredLanguage ?? 'Tamil';
        const languagesSpokenVal =
          patch.languagesSpoken ?? curProf?.languagesSpoken ?? [motherTongueVal, 'English'];
        const preferredLanguages =
          patch.preferredLanguages ??
          (patch.preferredLanguage
            ? Array.from(new Set([patch.preferredLanguage]))
            : curPref?.preferredLanguages ?? [motherTongueVal]);
        const preferredStates =
          patch.preferredStates ??
          (patch.state ? [patch.state] : curPref?.preferredStates ?? [curProf?.state || 'Tamil Nadu']);
        const preferredCities =
          patch.preferredCities ??
          (patch.city ? [patch.city] : curPref?.preferredCities ?? []);
        const nativeLanguageOnlyVal = patch.nativeLanguageOnly ?? curPref?.nativeLanguageOnly ?? false;
        const sameLanguagePriorityVal = patch.sameLanguagePriority ?? curPref?.sameLanguagePriority ?? true;
        const crossStateVal = patch.crossStateMatching ?? curPref?.crossStateMatching ?? true;
        const internationalVal = patch.internationalMatching ?? curPref?.internationalMatching ?? false;

        await apiFetch('/api/me/preferences', {
          method: 'PUT',
          body: JSON.stringify({
            minAge,
            maxAge,
            maxDistanceKm: patch.maxDistanceKm ?? curPref?.maxDistanceKm ?? 250,
            connectionPurposes:
              patch.connectionPurposes ??
              curPref?.connectionPurposes ??
              curProf?.connectionPurposes ?? ['friendship', 'dating', 'serious'],
            preferredGenders:
              patch.preferredGenders ??
              curPref?.preferredGenders ??
              curProf?.datingPreferences ?? ['Everyone'],
            preferredStates,
            crossStateMatching: crossStateVal,
            preferredCities,
            preferredIntentions: patch.preferredIntentions ?? curPref?.preferredIntentions ?? [],
            preferredLanguages,
            nativeLanguageOnly: nativeLanguageOnlyVal,
            sameLanguagePriority: sameLanguagePriorityVal,
            internationalMatching: internationalVal,
            preferredInterests: patch.preferredInterests ?? curPref?.preferredInterests ?? [],
            lifestyleFilter:
              patch.lifestyleFilter !== undefined
                ? patch.lifestyleFilter
                : curPref?.lifestyleFilter ?? null,
            onlineOnly: patch.onlineOnly ?? curPref?.onlineOnly ?? false,
            verifiedOnly: patch.verifiedOnly ?? curPref?.verifiedOnly ?? false,
            recentlyActiveOnly: patch.recentlyActiveOnly ?? curPref?.recentlyActiveOnly ?? false,
          }),
        });

        if (auth.currentUser) {
          await syncLanguagePreferencesToFirestore(
            auth.currentUser.uid,
            {
              motherTongue: motherTongueVal,
              languagesSpoken: languagesSpokenVal,
              preferredMatchingLanguages: preferredLanguages,
              nativeLanguageOnly: nativeLanguageOnlyVal,
              sameLanguagePriority: sameLanguagePriorityVal,
              crossStateMatching: crossStateVal,
              internationalMatching: internationalVal,
              interfaceLanguage: patch.languagePref || lang,
            },
            {
              motherTongueDisplay: motherTongueVal,
              languagesDisplay: languagesSpokenVal,
              state: patch.state || curProf?.state || 'Tamil Nadu',
              city: patch.city || curProf?.city || 'Chennai',
            }
          );
        }
      }

      return refreshMe();
    },
    [apiFetch, lang, refreshMe, setLang]
  );

  // Load public config immediately
  useEffect(() => {
    fetch('/api/config/public')
      .then((r) => r.json())
      .then((d: PublicConfig) => setPublicConfig(d))
      .catch(() => {});
  }, []);

  // Auth observer + WebSocket connection
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        const idToken = await user.getIdToken();
        tokenRef.current = idToken;
        const profileData = await refreshMe();
        setAuthLoading(false);

        if (profileData) {
          if (!profileData.user.isAgeConfirmed) {
            setScreen('age_confirm');
          } else if (screen === 'splash' || screen === 'auth' || screen === 'welcome' || screen === 'language') {
            setScreen('discover');
          }
        }
      } else {
        tokenRef.current = null;
        setMe(null);
        setAuthLoading(false);
      }
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Connect authenticated WebSocket for real-time messaging
  useEffect(() => {
    if (!firebaseUser) {
      wsRef.current?.close();
      wsRef.current = null;
      return;
    }

    let closedByCleanup = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = async () => {
      try {
        const token = await firebaseUser.getIdToken();
        const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
        wsRef.current = ws;

        ws.onopen = () => {
          ws.send(JSON.stringify({ type: 'auth', token }));
        };

        ws.onmessage = (evt) => {
          try {
            const parsed = JSON.parse(evt.data as string) as Record<string, unknown>;
            setLastWsEvent({ ...parsed, _ts: Date.now() });
            if (parsed.type === 'match:created') {
              toast('New mutual match on ANBU! Say வணக்கம் in Messages.', 'success');
            }
          } catch {
            // ignore malformed ws frame
          }
        };

        ws.onclose = () => {
          if (!closedByCleanup) {
            reconnectTimer = setTimeout(connect, 4000);
          }
        };
      } catch {
        // retry silently on transient ws error
      }
    };

    connect();
    return () => {
      closedByCleanup = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [firebaseUser, toast]);

  const sendWsEvent = useCallback((payload: Record<string, unknown>) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  }, []);

  const signInWithGoogle = useCallback(async () => {
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      tokenRef.current = await cred.user.getIdToken();
      const loaded = await refreshMe();
      toast('வணக்கம்! Signed in to ANBU successfully.', 'success');
      if (loaded && !loaded.user.isAgeConfirmed) {
        setScreen('age_confirm');
      } else {
        setScreen('discover');
      }
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Google Sign-In was cancelled.';
      toast(msg, 'error');
    }
  }, [refreshMe, setScreen, toast]);

  const signInWithEmail = useCallback(
    async (rawEmail: string, password: string, mode: 'signin' | 'signup') => {
      const email = rawEmail.trim();
      if (!email || !email.includes('@')) {
        toast('Please enter a valid email address.', 'error');
        return;
      }
      if (password.length < 6) {
        toast('Password must be at least 6 characters.', 'error');
        return;
      }
      try {
        const cred =
          mode === 'signup'
            ? await createUserWithEmailAndPassword(auth, email, password)
            : await signInWithEmailAndPassword(auth, email, password);
        tokenRef.current = await cred.user.getIdToken();
        const loaded = await refreshMe();
        toast(
          mode === 'signup'
            ? 'வணக்கம்! Account created with Firebase Auth.'
            : 'வணக்கம்! Signed in to ANBU.',
          'success'
        );
        if (loaded && !loaded.user.isAgeConfirmed) {
          setScreen('age_confirm');
        } else {
          setScreen('discover');
        }
      } catch (error: unknown) {
        const raw = error instanceof Error ? error.message : 'Email authentication failed.';
        if (raw.includes('auth/operation-not-allowed')) {
          toast(
            'Email/Password sign-in is not yet enabled in Firebase Console. Use Google Sign-In or Phone OTP below.',
            'error'
          );
        } else if (raw.includes('auth/email-already-in-use')) {
          toast('This email already has an ANBU account. Switch to Sign In.', 'error');
        } else if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password')) {
          toast('Invalid email or password.', 'error');
        } else {
          toast(raw, 'error');
        }
        throw error;
      }
    },
    [refreshMe, setScreen, toast]
  );

  const clearPhoneOtpError = useCallback(() => {
    setPhoneOtpError(null);
  }, []);

  const clearRecaptchaVerifier = useCallback((containerId?: string) => {
    if (recaptchaVerifierRef.current) {
      try {
        recaptchaVerifierRef.current.clear();
      } catch {
        // Container may already have been unmounted by React
      }
      recaptchaVerifierRef.current = null;
    }
    const targetId = containerId || recaptchaContainerIdRef.current;
    if (targetId && typeof document !== 'undefined') {
      const el = document.getElementById(targetId);
      if (el) {
        el.innerHTML = '';
      }
    }
    recaptchaContainerIdRef.current = null;
    recaptchaModeRef.current = null;
  }, []);

  const resetPhoneOtpFlow = useCallback(() => {
    clearRecaptchaVerifier();
    confirmationResultRef.current = null;
    setHasPendingOtp(false);
    setPendingPhone('');
    setMaskedPendingPhone('');
    setOtpSentAt(null);
    setPhoneOtpError(null);
  }, [clearRecaptchaVerifier]);

  const sendPhoneOtp = useCallback(
    async (
      rawPhone: string,
      recaptchaContainerId: string,
      recaptchaMode: 'invisible' | 'normal' = 'invisible'
    ): Promise<boolean> => {
      console.info('[ANBU OTP] Button clicked');

      if (otpSendingRef.current) {
        console.warn('[ANBU OTP] Duplicate OTP submission ignored while request is in progress');
        return false;
      }

      setPhoneOtpError(null);

      // Step 1: Validate E.164 phone number before touching Firebase
      const validation = normalizeAndValidateE164(rawPhone);
      if (!validation.valid) {
        const invalidErr: MappedPhoneAuthError = {
          code: 'auth/invalid-phone-number',
          title: 'Invalid Phone Number',
          message: validation.error,
          actionHint: 'Example: +91 98765 43210',
        };
        setPhoneOtpError(invalidErr);
        toast(validation.error, 'error');
        console.warn('[ANBU OTP] Phone validation failed:', validation.error);
        return false;
      }

      const { e164, masked } = validation;
      console.info('[ANBU OTP] Phone validation passed', { maskedPhone: masked });

      otpSendingRef.current = true;
      setOtpSending(true);
      let stage = 'firebase_init';

      try {
        // Step 2: Verify Firebase Auth instance
        if (!auth || !auth.app) {
          throw new Error('Firebase Authentication is not initialized.');
        }
        console.info('[ANBU OTP] Firebase initialized', {
          projectId: auth.app.options.projectId,
          authDomain: auth.app.options.authDomain,
          hostname: typeof window !== 'undefined' ? window.location.hostname : 'unknown',
        });

        // Step 3: Ensure reCAPTCHA DOM container exists before initialization
        stage = 'recaptcha_init';
        const containerEl =
          typeof document !== 'undefined' ? document.getElementById(recaptchaContainerId) : null;
        if (!containerEl) {
          const err = new Error(`reCAPTCHA mount container #${recaptchaContainerId} is not in the DOM.`);
          (err as Error & { code?: string }).code = 'auth/recaptcha-container-missing';
          throw err;
        }

        // Step 4: Safely reuse existing verifier only if same mounted container & mode, otherwise recreate cleanly
        let verifier = recaptchaVerifierRef.current;
        const canReuse =
          Boolean(verifier) &&
          recaptchaContainerIdRef.current === recaptchaContainerId &&
          recaptchaModeRef.current === recaptchaMode &&
          containerEl.childNodes.length > 0;

        if (!canReuse) {
          clearRecaptchaVerifier(recaptchaContainerId);
          verifier = new RecaptchaVerifier(auth, containerEl, {
            size: recaptchaMode,
            callback: () => {
              console.info('[ANBU OTP] reCAPTCHA token callback received');
            },
            'expired-callback': () => {
              console.warn('[ANBU OTP] reCAPTCHA token expired — clearing verifier for retry');
              clearRecaptchaVerifier(recaptchaContainerId);
              const expiredErr = mapFirebasePhoneAuthError({ code: 'auth/captcha-check-failed' });
              setPhoneOtpError({
                ...expiredErr,
                title: 'reCAPTCHA Expired',
                message: 'The reCAPTCHA check expired before SMS could be sent.',
                actionHint: 'Tap "Send 6-Digit OTP" again to complete verification.',
              });
            },
            'error-callback': () => {
              console.error('[ANBU OTP] reCAPTCHA widget reported an internal error');
              clearRecaptchaVerifier(recaptchaContainerId);
            },
          });
          recaptchaVerifierRef.current = verifier;
          recaptchaContainerIdRef.current = recaptchaContainerId;
          recaptchaModeRef.current = recaptchaMode;
        }
        console.info('[ANBU OTP] reCAPTCHA initialized', { mode: recaptchaMode, containerId: recaptchaContainerId });

        // Step 5: Explicitly render and verify reCAPTCHA with a timeout guard so UI never hangs indefinitely
        stage = 'recaptcha_verify';
        const verifyTimeoutMs = recaptchaMode === 'normal' ? 60_000 : 25_000;
        await withTimeout(
          verifier!.render(),
          15_000,
          'auth/recaptcha-timeout',
          'reCAPTCHA widget failed to load in time. Check network/ad-blocker or switch to Visible reCAPTCHA.'
        );
        await withTimeout(
          verifier!.verify(),
          verifyTimeoutMs,
          'auth/recaptcha-timeout',
          recaptchaMode === 'normal'
            ? 'Please complete the reCAPTCHA checkbox within 60 seconds and try again.'
            : 'Invisible reCAPTCHA did not respond in time. Try Visible reCAPTCHA checkbox mode.'
        );
        console.info('[ANBU OTP] reCAPTCHA verified');

        // Step 6: Request SMS from Firebase Auth & await real ConfirmationResult
        stage = 'request_sms';
        console.info('[ANBU OTP] Requesting SMS', { maskedPhone: masked });
        const result = await withTimeout(
          signInWithPhoneNumber(auth, e164, verifier!),
          30_000,
          'auth/network-request-failed',
          'Firebase Phone Auth did not respond in time. Check your internet connection and retry.'
        );
        console.info('[ANBU OTP] Firebase request completed');

        if (!result || typeof result.confirm !== 'function') {
          throw new Error('Firebase did not return a valid OTP ConfirmationResult.');
        }

        // Step 7: Store ConfirmationResult & open OTP screen ONLY after Firebase confirms
        confirmationResultRef.current = result;
        setPendingPhone(e164);
        setMaskedPendingPhone(masked);
        setHasPendingOtp(true);
        setOtpSentAt(Date.now());
        setPhoneOtpError(null);

        toast('Verification code requested. Check your phone.', 'success');
        setScreen('otp');
        console.info('[ANBU OTP] OTP screen opened', { maskedPhone: masked });
        return true;
      } catch (error: unknown) {
        const mapped = mapFirebasePhoneAuthError(error);
        console.error('[ANBU OTP] Stage failed', {
          stage,
          code: mapped.code,
          hostname: typeof window !== 'undefined' ? window.location.hostname : 'unknown',
          message: mapped.message,
        });
        // Always destroy & clear verifier on error so retries never hit "already rendered" or stale token bugs
        clearRecaptchaVerifier(recaptchaContainerId);
        setPhoneOtpError(mapped);
        toast(`${mapped.title} (${mapped.code})`, 'error');
        throw error;
      } finally {
        otpSendingRef.current = false;
        setOtpSending(false);
      }
    },
    [clearRecaptchaVerifier, setScreen, toast]
  );

  const resendPhoneOtp = useCallback(
    async (
      recaptchaContainerId: string,
      recaptchaMode: 'invisible' | 'normal' = 'invisible'
    ): Promise<boolean> => {
      if (!pendingPhone) {
        toast('No phone number found. Please enter your mobile number again.', 'error');
        setScreen('auth');
        return false;
      }
      // Always force a clean reCAPTCHA verifier before resending
      clearRecaptchaVerifier(recaptchaContainerId);
      return sendPhoneOtp(pendingPhone, recaptchaContainerId, recaptchaMode);
    },
    [clearRecaptchaVerifier, pendingPhone, sendPhoneOtp, setScreen, toast]
  );

  const verifyPhoneOtp = useCallback(
    async (code: string): Promise<boolean> => {
      setPhoneOtpError(null);
      if (!confirmationResultRef.current) {
        const expired = mapFirebasePhoneAuthError({ code: 'auth/session-expired' });
        setPhoneOtpError(expired);
        toast(expired.message, 'error');
        return false;
      }
      const cleanCode = code.replace(/\D/g, '').slice(0, 6);
      if (cleanCode.length !== 6) {
        const invalid = {
          code: 'auth/invalid-verification-code',
          title: 'Incomplete OTP Code',
          message: 'Please enter all 6 digits from your SMS.',
          actionHint: 'Check your messages for the 6-digit code.',
        };
        setPhoneOtpError(invalid);
        toast(invalid.message, 'error');
        return false;
      }
      try {
        const cred = await confirmationResultRef.current.confirm(cleanCode);
        tokenRef.current = await cred.user.getIdToken();
        confirmationResultRef.current = null;
        clearRecaptchaVerifier();
        setHasPendingOtp(false);
        setPhoneOtpError(null);
        const loaded = await refreshMe();
        toast('வணக்கம்! Mobile number verified via Firebase Auth.', 'success');
        if (loaded && !loaded.user.isAgeConfirmed) {
          setScreen('age_confirm');
        } else {
          setScreen('discover');
        }
        return true;
      } catch (error: unknown) {
        const mapped = mapFirebasePhoneAuthError(error);
        console.error('[ANBU OTP] Verification failed', { code: mapped.code, message: mapped.message });
        setPhoneOtpError(mapped);
        toast(`${mapped.title} (${mapped.code})`, 'error');
        return false;
      }
    },
    [clearRecaptchaVerifier, refreshMe, setScreen, toast]
  );

  const logout = useCallback(async () => {
    await signOut(auth);
    tokenRef.current = null;
    resetPhoneOtpFlow();
    setMe(null);
    setScreen('welcome');
    toast('Signed out safely.', 'info');
  }, [resetPhoneOtpFlow, setScreen, toast]);

  return (
    <AnbuContext.Provider
      value={{
        firebaseUser,
        authLoading,
        me,
        publicConfig,
        screen,
        setScreen,
        lang,
        setLang,
        darkMode,
        toggleDarkMode,
        demoMode,
        setDemoMode,
        selectedCandidate,
        setSelectedCandidate,
        activeMatch,
        setActiveMatch,
        reportTarget,
        setReportTarget,
        checkoutSelection,
        setCheckoutSelection,
        paymentResult,
        setPaymentResult,
        signInWithGoogle,
        signInWithEmail,
        sendPhoneOtp,
        resendPhoneOtp,
        verifyPhoneOtp,
        clearRecaptchaVerifier,
        resetPhoneOtpFlow,
        clearPhoneOtpError,
        pendingPhone,
        maskedPendingPhone: maskedPendingPhone || (pendingPhone ? maskPhoneNumber(pendingPhone) : ''),
        hasPendingOtp,
        otpSending,
        otpSentAt,
        phoneOtpError,
        logout,
        refreshMe,
        saveConnectionPreferences,
        languageDraft,
        setLanguageDraft,
        saveLanguagePreferences,
        apiFetch,
        toast,
        toasts,
        lastWsEvent,
        sendWsEvent,
        t,
        tr,
      }}
    >
      {children}
    </AnbuContext.Provider>
  );
};

export function useAnbu() {
  const ctx = useContext(AnbuContext);
  if (!ctx) throw new Error('useAnbu must be used within AnbuProvider');
  return ctx;
}
