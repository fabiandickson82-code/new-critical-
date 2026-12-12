import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

declare global {
  interface Window {
    criticalNativeBridge?: {
      postMessage: (message: string) => void;
      onmessage: ((event: MessageEvent<string>) => void) | null;
    };
  }
}

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

function signInWithNativeGoogle() {
  const bridge = window.criticalNativeBridge;
  if (!bridge) return signInWithPopup(auth, googleProvider);

  return new Promise<import('firebase/auth').UserCredential>((resolve, reject) => {
    const previousHandler = bridge.onmessage;
    let settled = false;

    const restoreHandler = () => {
      if (bridge.onmessage === handleMessage) bridge.onmessage = previousHandler;
    };

    const handleMessage = (event: MessageEvent<string>) => {
      let message: { type?: string; idToken?: string; code?: string };
      try {
        message = JSON.parse(event.data) as typeof message;
      } catch {
        return;
      }

      if (message.type === 'google_sign_in_success' && typeof message.idToken === 'string') {
        if (settled) return;
        settled = true;
        restoreHandler();
        const credential = GoogleAuthProvider.credential(message.idToken);
        signInWithCredential(auth, credential).then(resolve, reject);
      } else if (message.type === 'google_sign_in_error') {
        if (settled) return;
        settled = true;
        restoreHandler();
        reject(new Error(message.code || 'NATIVE_GOOGLE_SIGN_IN_FAILED'));
      }
    };

    bridge.onmessage = handleMessage;
    try {
      bridge.postMessage('google_sign_in');
    } catch {
      settled = true;
      restoreHandler();
      reject(new Error('NATIVE_GOOGLE_SIGN_IN_UNAVAILABLE'));
    }
  });
}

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
  if (typeof window !== 'undefined' && window.criticalNativeBridge) {
    return signInWithNativeGoogle();
  }
  return signInWithPopup(auth, googleProvider);
}

export async function signOutUser() {
  return firebaseSignOut(auth);
}
