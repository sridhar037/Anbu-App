import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  getDocFromServer,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);
const configuredDatabaseId = (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId;
export const firestore =
  configuredDatabaseId && configuredDatabaseId !== '(default)'
    ? getFirestore(app, configuredDatabaseId)
    : getFirestore(app);
export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;
export async function testFirestoreConnection(): Promise<void> {
  if (connectionTested || typeof window === 'undefined') return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(firestore, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration (Firestore offline).');
    }
  }
}

void testFirestoreConnection();

export interface FirestoreLanguagePreferencesPayload {
  motherTongue: string;
  languagesSpoken: string[];
  preferredMatchingLanguages: string[];
  nativeLanguageOnly: boolean;
  sameLanguagePriority: boolean;
  crossStateMatching: boolean;
  internationalMatching: boolean;
  interfaceLanguage?: string;
}

export interface FirestorePublicProfileLanguagePayload {
  motherTongueDisplay: string;
  languagesDisplay: string[];
  state: string;
  city: string;
  district?: string;
}

/**
 * Syncs private language matching preferences to userPreferences/{uid}
 * and approved public display fields separately to userProfiles/{uid}.
 */
export async function syncLanguagePreferencesToFirestore(
  uid: string,
  privatePrefs: FirestoreLanguagePreferencesPayload,
  publicProfile: FirestorePublicProfileLanguagePayload
): Promise<{ synced: boolean }> {
  try {
    await Promise.all([
      setDoc(
        doc(firestore, 'userPreferences', uid),
        {
          ownerUid: uid,
          motherTongue: privatePrefs.motherTongue.slice(0, 64),
          languagesSpoken: privatePrefs.languagesSpoken.slice(0, 20),
          preferredMatchingLanguages: privatePrefs.preferredMatchingLanguages.slice(0, 20),
          nativeLanguageOnly: Boolean(privatePrefs.nativeLanguageOnly),
          sameLanguagePriority: Boolean(privatePrefs.sameLanguagePriority),
          crossStateMatching: Boolean(privatePrefs.crossStateMatching),
          internationalMatching: Boolean(privatePrefs.internationalMatching),
          interfaceLanguage: (privatePrefs.interfaceLanguage || 'en').slice(0, 24),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ),
      setDoc(
        doc(firestore, 'userProfiles', uid),
        {
          ownerUid: uid,
          motherTongueDisplay: publicProfile.motherTongueDisplay.slice(0, 80),
          languagesDisplay: publicProfile.languagesDisplay.slice(0, 20),
          state: publicProfile.state.slice(0, 80),
          city: publicProfile.city.slice(0, 80),
          district: (publicProfile.district || publicProfile.city || '').slice(0, 80),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ),
    ]);
    return { synced: true };
  } catch (error) {
    // Log structured diagnostic while keeping Cloud SQL PostgreSQL as guaranteed primary store
    try {
      handleFirestoreError(error, OperationType.WRITE, `userPreferences/${uid}`);
    } catch {
      return { synced: false };
    }
  }
}
