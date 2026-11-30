import fs from 'fs';
import path from 'path';
import { initializeApp, getApps, cert, type AppOptions } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getMessaging } from 'firebase-admin/messaging';
import { getFirestore } from 'firebase-admin/firestore';

interface FirebaseAppletConfig {
  projectId: string;
  firestoreDatabaseId?: string;
}

const configPath = path.resolve(import.meta.dirname, '../../firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8')) as FirebaseAppletConfig;

interface ServiceAccountDiagnostics {
  hasServiceAccountEnv: boolean;
  validServiceAccountJson: boolean;
  hasClientEmail: boolean;
  hasPrivateKey: boolean;
  serviceAccountProjectId: string | null;
  projectIdMatchesConfig: boolean;
  jsonParseError: string | null;
}

const diagnostics: ServiceAccountDiagnostics = {
  hasServiceAccountEnv: false,
  validServiceAccountJson: false,
  hasClientEmail: false,
  hasPrivateKey: false,
  serviceAccountProjectId: null,
  projectIdMatchesConfig: false,
  jsonParseError: null,
};

function buildAdminOptions(): AppOptions {
  const rawServiceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  diagnostics.hasServiceAccountEnv = Boolean(rawServiceAccount && rawServiceAccount.trim().length > 0);

  if (rawServiceAccount && rawServiceAccount.trim().length > 0) {
    try {
      const parsed = JSON.parse(rawServiceAccount) as {
        project_id?: string;
        client_email?: string;
        private_key?: string;
      };
      diagnostics.validServiceAccountJson = true;
      diagnostics.hasClientEmail = Boolean(parsed.client_email);
      diagnostics.hasPrivateKey =
        typeof parsed.private_key === 'string' && parsed.private_key.includes('BEGIN PRIVATE KEY');
      diagnostics.serviceAccountProjectId = parsed.project_id || null;
      diagnostics.projectIdMatchesConfig =
        Boolean(parsed.project_id) && parsed.project_id === firebaseConfig.projectId;

      if (parsed.client_email && parsed.private_key) {
        return {
          credential: cert({
            projectId: parsed.project_id || firebaseConfig.projectId,
            clientEmail: parsed.client_email,
            privateKey: parsed.private_key.replace(/\\n/g, '\n'),
          }),
          projectId: parsed.project_id || firebaseConfig.projectId,
        };
      }
    } catch (error) {
      diagnostics.jsonParseError = error instanceof Error ? error.message : 'Invalid JSON';
      console.error('Invalid FIREBASE_SERVICE_ACCOUNT_JSON format:', diagnostics.jsonParseError);
    }
  }

  // Fallback to Application Default Credentials (ADC) when explicit JSON is absent
  return {
    projectId: firebaseConfig.projectId,
  };
}

if (!getApps().length) {
  initializeApp(buildAdminOptions());
}

export const adminAuth = getAuth();
export const adminMessaging = getMessaging();
export const firebaseProjectId = firebaseConfig.projectId;

export interface FirebaseAdminHealthReport {
  adminSdkInitialized: boolean;
  configuredProjectId: string;
  usedExplicitServiceAccount: boolean;
  projectIdMatches: boolean;
  serviceAccountJsonValid: boolean;
  firebaseAuth: { ok: boolean; errorCode: string | null; message: string | null };
  firestore: { ok: boolean; provisioned: boolean; errorCode: string | null; message: string | null };
  fcmHttpV1: { ok: boolean; errorCode: string | null; message: string | null };
  secureBackendConfig: {
    noPrivateKeysInViteEnv: boolean;
    deprecatedFcmServerKeyRemoved: boolean;
    deprecatedOtpKeyRemoved: boolean;
  };
}

/**
 * Safely verifies Firebase Admin SDK health at runtime without ever exposing
 * private keys, client emails, or raw credential payloads.
 */
export async function verifyFirebaseAdminHealth(): Promise<FirebaseAdminHealthReport> {
  const apps = getApps();
  const activeProjectId = apps[0]?.options.projectId || firebaseProjectId;

  const hasValidServiceAccount =
    diagnostics.validServiceAccountJson && diagnostics.hasClientEmail && diagnostics.hasPrivateKey;

  const report: FirebaseAdminHealthReport = {
    adminSdkInitialized: apps.length > 0,
    configuredProjectId: firebaseConfig.projectId,
    usedExplicitServiceAccount: hasValidServiceAccount,
    projectIdMatches: hasValidServiceAccount
      ? diagnostics.projectIdMatchesConfig
      : activeProjectId === firebaseConfig.projectId,
    serviceAccountJsonValid: hasValidServiceAccount,
    firebaseAuth: { ok: false, errorCode: null, message: null },
    firestore: { ok: false, provisioned: false, errorCode: null, message: null },
    fcmHttpV1: { ok: false, errorCode: null, message: null },
    secureBackendConfig: {
      noPrivateKeysInViteEnv: !Object.keys(process.env).some(
        (k) => k.startsWith('VITE_') && /SECRET|PRIVATE|SERVICE_ACCOUNT|PASSWORD|KEY_SECRET/i.test(k)
      ),
      deprecatedFcmServerKeyRemoved: !Boolean(process.env.FCM_SERVER_KEY),
      deprecatedOtpKeyRemoved: !Boolean(process.env.OTP_PROVIDER_API_KEY),
    },
  };

  try {
    await adminAuth.listUsers(1);
    report.firebaseAuth = { ok: true, errorCode: null, message: null };
  } catch (err: unknown) {
    const e = err as { code?: string; message?: string };
    report.firebaseAuth = {
      ok: false,
      errorCode: e?.code || 'auth_error',
      message: hasValidServiceAccount
        ? e?.message || 'Firebase Auth Admin check failed'
        : 'Requires FIREBASE_SERVICE_ACCOUNT_JSON or IAM access (verifyIdToken still works without IAM)',
    };
  }

  const configuredDbId = (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId;
  if (!configuredDbId) {
    report.firestore = {
      ok: false,
      provisioned: false,
      errorCode: 'not_provisioned',
      message: 'Cloud SQL PostgreSQL is active; Firestore is not provisioned on this project',
    };
  } else {
    try {
      const fsDb =
        configuredDbId === '(default)' ? getFirestore() : getFirestore(apps[0], configuredDbId);
      await fsDb.listCollections();
      report.firestore = { ok: true, provisioned: true, errorCode: null, message: null };
    } catch (err: unknown) {
      const e = err as { code?: number | string; message?: string };
      report.firestore = {
        ok: false,
        provisioned: false,
        errorCode: e?.code !== undefined ? String(e.code) : 'firestore_error',
        message: 'Firestore inaccessible or permission denied for current credentials',
      };
    }
  }

  try {
    await adminMessaging.send(
      { token: 'diagnostic-dry-run-invalid-token', notification: { title: 'ANBU Diagnostic' } },
      true
    );
    report.fcmHttpV1 = { ok: true, errorCode: null, message: null };
  } catch (err: unknown) {
    const e = err as { code?: string; message?: string };
    const code = e?.code || '';
    const reachable =
      code === 'messaging/invalid-argument' || code === 'messaging/registration-token-not-registered';
    report.fcmHttpV1 = {
      ok: reachable,
      errorCode: reachable ? null : code || 'fcm_error',
      message: reachable
        ? null
        : hasValidServiceAccount
        ? e?.message || 'FCM HTTP v1 permission check failed'
        : 'Requires valid FIREBASE_SERVICE_ACCOUNT_JSON for project ardent-snowfall-d4cnq',
    };
  }

  return report;
}
