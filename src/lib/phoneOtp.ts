export interface PhoneValidationSuccess {
  valid: true;
  e164: string;
  masked: string;
}

export interface PhoneValidationFailure {
  valid: false;
  error: string;
}

export type PhoneValidationResult = PhoneValidationSuccess | PhoneValidationFailure;

export interface MappedPhoneAuthError {
  code: string;
  title: string;
  message: string;
  actionHint: string;
}

/**
 * Masks an E.164 phone number for safe UI and console display.
 * Example: +919876543210 -> +91 ******3210
 */
export function maskPhoneNumber(e164: string): string {
  const clean = e164.trim();
  if (clean.length <= 6) return '***';
  const countryCode = clean.startsWith('+91')
    ? '+91'
    : clean.startsWith('+1')
    ? '+1'
    : clean.match(/^(\+\d{2})/)?.[1] || clean.slice(0, 3);
  const rest = clean.slice(countryCode.length);
  const visibleTail = rest.slice(-4);
  const hiddenCount = Math.max(4, rest.length - visibleTail.length);
  return `${countryCode} ${'*'.repeat(hiddenCount)}${visibleTail}`;
}

/**
 * Normalizes and validates a phone number strictly to E.164 format.
 * Handles common Indian input styles:
 * - "9876543210" -> "+919876543210"
 * - "09876543210" -> "+919876543210"
 * - "91 98765 43210" -> "+919876543210"
 * - "+91 09876 543210" -> "+919876543210"
 * - "+1 415 555 0199" -> "+14155550199"
 */
export function normalizeAndValidateE164(rawPhone: string): PhoneValidationResult {
  const stripped = rawPhone.replace(/[\s\-().]/g, '').trim();
  if (!stripped) {
    return { valid: false, error: 'Please enter your mobile number.' };
  }

  let candidate = stripped;

  if (candidate.startsWith('00')) {
    candidate = `+${candidate.slice(2)}`;
  }

  if (candidate.startsWith('+910') && candidate.length === 14) {
    // Strip trunk 0 after +91
    candidate = `+91${candidate.slice(4)}`;
  } else if (!candidate.startsWith('+')) {
    if (candidate.startsWith('0') && candidate.length === 11) {
      // Indian local trunk prefix 0XXXXXXXXXX
      candidate = `+91${candidate.slice(1)}`;
    } else if (candidate.length === 10 && /^[6-9]\d{9}$/.test(candidate)) {
      // Standard 10-digit Indian mobile number
      candidate = `+91${candidate}`;
    } else if (candidate.length === 12 && candidate.startsWith('91')) {
      candidate = `+${candidate}`;
    } else {
      candidate = `+${candidate}`;
    }
  }

  // Strict E.164 validation (+ followed by 8 to 15 digits, first digit 1-9)
  if (!/^\+[1-9]\d{7,14}$/.test(candidate)) {
    return {
      valid: false,
      error: 'Enter a valid mobile number in international E.164 format (for example, +91 98765 43210).',
    };
  }

  // Extra check for Indian (+91) numbers to catch 9-digit or 11-digit typos before hitting Firebase
  if (candidate.startsWith('+91') && candidate.length !== 13) {
    return {
      valid: false,
      error: 'Indian mobile numbers must have exactly 10 digits after +91 (e.g., +91 98765 43210).',
    };
  }

  return {
    valid: true,
    e164: candidate,
    masked: maskPhoneNumber(candidate),
  };
}

export function extractFirebaseErrorCode(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    if (typeof code === 'string' && code.trim()) {
      return code.trim();
    }
  }
  const msg = error instanceof Error ? error.message : String(error ?? '');
  const match = msg.match(/\((auth\/[a-z0-9-]+)\)/i) || msg.match(/(auth\/[a-z0-9-]+)/i);
  if (match?.[1]) return match[1].toLowerCase();
  return 'auth/unknown';
}

export function mapFirebasePhoneAuthError(error: unknown, currentHostname?: string): MappedPhoneAuthError {
  const code = extractFirebaseErrorCode(error);
  const host =
    currentHostname ||
    (typeof window !== 'undefined' ? window.location.hostname : 'this domain');

  switch (code) {
    case 'auth/invalid-phone-number':
    case 'auth/missing-phone-number':
      return {
        code,
        title: 'Invalid Phone Number',
        message: 'Firebase rejected this phone number format.',
        actionHint: 'Enter your full number in E.164 format with country code, e.g. +91 98765 43210.',
      };

    case 'auth/operation-not-allowed':
      return {
        code,
        title: 'Phone Sign-In Not Enabled in Firebase',
        message: 'Phone Authentication is currently disabled in your Firebase project (ardent-snowfall-d4cnq).',
        actionHint:
          'Open Firebase Console -> Authentication -> Sign-in method -> enable "Phone", then try again.',
      };

    case 'auth/billing-not-enabled':
      return {
        code,
        title: 'Firebase SMS Billing Required for Real SMS',
        message:
          'Firebase requires the Blaze (pay-as-you-go) plan on project ardent-snowfall-d4cnq to send live SMS messages to mobile numbers.',
        actionHint:
          'Upgrade to Firebase Blaze for real SMS, or add your phone number under Firebase Console -> Authentication -> Sign-in method -> Phone -> Phone numbers for testing.',
      };

    case 'auth/unauthorized-domain':
    case 'auth/app-not-authorized':
      return {
        code,
        title: 'Domain Not Authorized in Firebase',
        message: `The current domain (${host}) is not listed in Firebase Authorized Domains.`,
        actionHint: `Add "${host}" in Firebase Console -> Authentication -> Settings -> Authorized domains.`,
      };

    case 'auth/captcha-check-failed':
      return {
        code,
        title: 'reCAPTCHA Verification Failed',
        message: `Google reCAPTCHA could not verify this request on ${host}.`,
        actionHint:
          'Switch to the Visible reCAPTCHA checkbox below, disable strict ad/tracker blockers, or verify this domain is authorized in Firebase Console.',
      };

    case 'auth/recaptcha-timeout':
      return {
        code,
        title: 'reCAPTCHA Verification Timed Out',
        message:
          'Invisible reCAPTCHA did not respond in time (common inside embedded previews or mobile WebViews).',
        actionHint:
          'Use the Visible reCAPTCHA checkbox mode below or open the app directly in Android Chrome.',
      };

    case 'auth/recaptcha-container-missing':
      return {
        code,
        title: 'reCAPTCHA Container Unavailable',
        message: 'The reCAPTCHA mount element was not ready on the page.',
        actionHint: 'Tap "Send 6-Digit OTP" again to re-initialize reCAPTCHA.',
      };

    case 'auth/too-many-requests':
      return {
        code,
        title: 'Too Many OTP Attempts',
        message: 'Firebase temporarily blocked SMS requests from this device or number due to unusual activity.',
        actionHint: 'Wait a few minutes before retrying, or sign in instantly with Google.',
      };

    case 'auth/quota-exceeded':
      return {
        code,
        title: 'SMS Quota Exceeded',
        message: 'Your Firebase project has reached its daily SMS quota limit.',
        actionHint: 'Try again later, check Firebase Blaze quota settings, or sign in with Google.',
      };

    case 'auth/network-request-failed':
      return {
        code,
        title: 'Network Request Failed',
        message: 'Could not reach Firebase Authentication or Google reCAPTCHA servers.',
        actionHint: 'Check your mobile data or Wi-Fi connection and retry.',
      };

    case 'auth/invalid-verification-code':
      return {
        code,
        title: 'Incorrect 6-Digit Code',
        message: 'The verification code you entered does not match the SMS sent by Firebase.',
        actionHint: 'Check the latest SMS message and re-enter the 6 digits.',
      };

    case 'auth/code-expired':
    case 'auth/session-expired':
      return {
        code,
        title: 'OTP Expired',
        message: 'This verification code has expired.',
        actionHint: 'Tap "Resend OTP" to request a fresh 6-digit SMS code.',
      };

    default: {
      const rawMsg = error instanceof Error ? error.message : String(error ?? 'Unexpected authentication error.');
      return {
        code,
        title: 'Unable to Send OTP',
        message: rawMsg,
        actionHint:
          'Check browser console [ANBU OTP] logs or switch to Visible reCAPTCHA / Google Sign-In.',
      };
    }
  }
}

export class PhoneAuthTimeoutError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'PhoneAuthTimeoutError';
    this.code = code;
  }
}

export async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  timeoutCode: string,
  timeoutMessage: string
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new PhoneAuthTimeoutError(timeoutCode, timeoutMessage));
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}
