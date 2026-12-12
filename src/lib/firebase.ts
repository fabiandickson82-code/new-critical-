import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code || '')
        : '';

    // These responses come from the server, so the network is reachable.
    if (code === 'permission-denied' || code === 'not-found') return true;

    // Treat offline, unavailable, and unknown failures as an unsuccessful check.
    // This avoids reporting a healthy connection when Firebase is misconfigured.
    if (
      code === 'unavailable' ||
      code === 'deadline-exceeded' ||
      (error instanceof Error && error.message.toLowerCase().includes('client is offline'))
    ) {
      return false;
    }

    console.error('Firebase connection check failed.', code || 'unknown-error');
    return false;
  }
}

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
    isAuthenticated: boolean;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errorCode =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || 'unknown')
      : 'unknown';
  // Firestore paths alternate collection/document segments; redact document IDs.
  const safePath = path
    ? path.split('/').map((segment, index) => (index % 2 === 1 ? '[id]' : segment)).join('/')
    : null;
  const errInfo: FirestoreErrorInfo = {
    // Do not expose raw SDK messages or document IDs in diagnostics.
    error: errorCode,
    authInfo: {
      isAuthenticated: Boolean(auth.currentUser),
    },
    operationType,
    path: safePath,
  };
  const safeError = JSON.stringify(errInfo);
  console.error('Firestore operation failed.', {
    code: errorCode,
    operationType,
    path: safePath,
    isAuthenticated: errInfo.authInfo.isAuthenticated,
  });
  throw new Error(safeError);
}

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signOutUser() {
  return firebaseSignOut(auth);
}
