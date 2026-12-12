import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from '../lib/firebase';
import { ACCENT_THEMES, AccentThemeId, applyThemeToDocument, ThemeMode } from '../lib/themes';
import {
  getDictionary,
  LanguageCode,
  resolveLanguage,
  TranslationDictionary,
} from '../lib/i18n';
import { LIMITS, sanitizeString } from '../lib/validation';

export interface UserPreferences {
  language: LanguageCode;
  themeMode: ThemeMode;
  accentTheme: AccentThemeId;
  autoRotateTheme: boolean;
  onboardingComplete: boolean;
  city: string;
  bio: string;
}

const DEFAULT_PREFERENCES: UserPreferences = {
  language: 'en',
  themeMode: 'light',
  accentTheme: 'orange',
  autoRotateTheme: true,
  onboardingComplete: false,
  city: 'Dar es Salaam',
  bio: '',
};

const STORAGE_KEY = 'critical_user_preferences_v1';

function readLocalPreferences(storageKey = STORAGE_KEY): UserPreferences {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      language: parsed.language === 'sw' || parsed.language === 'fr' ? parsed.language : 'en',
      themeMode: parsed.themeMode === 'dark' ? 'dark' : 'light',
      accentTheme: ACCENT_THEMES.some((t) => t.id === parsed.accentTheme)
        ? (parsed.accentTheme as AccentThemeId)
        : 'orange',
      autoRotateTheme: typeof parsed.autoRotateTheme === 'boolean' ? parsed.autoRotateTheme : true,
      onboardingComplete: Boolean(parsed.onboardingComplete),
      city: typeof parsed.city === 'string' && parsed.city.trim() ? parsed.city.slice(0, 80) : 'Dar es Salaam',
      bio: typeof parsed.bio === 'string' ? parsed.bio.slice(0, 240) : '',
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

interface AppContextValue {
  user: User | null;
  authReady: boolean;
  firebaseOnline: boolean;
  preferences: UserPreferences;
  activeAccent: AccentThemeId;
  prefersReducedMotion: boolean;
  t: TranslationDictionary;
  updatePreferences: (patch: Partial<UserPreferences>) => Promise<void>;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  authError: string | null;
  clearAuthError: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const previousAuthUid = useRef<string | null>(null);
  const authGeneration = useRef(0);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [firebaseOnline, setFirebaseOnline] = useState(true);
  const [preferences, setPreferences] = useState<UserPreferences>(() => readLocalPreferences());
  const [rotatedIndex, setRotatedIndex] = useState<number>(() => {
    const initial = readLocalPreferences().accentTheme;
    const idx = ACCENT_THEMES.findIndex((item) => item.id === initial);
    return idx >= 0 ? idx : 0;
  });
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    testConnection().then(setFirebaseOnline);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  // Automatic 5-second color rotation (paused if user disables it or prefers-reduced-motion)
  useEffect(() => {
    if (!preferences.autoRotateTheme || prefersReducedMotion) {
      const idx = ACCENT_THEMES.findIndex((item) => item.id === preferences.accentTheme);
      setRotatedIndex(idx >= 0 ? idx : 0);
      return;
    }

    const interval = window.setInterval(() => {
      setRotatedIndex((prev) => (prev + 1) % ACCENT_THEMES.length);
    }, 5000);

    return () => window.clearInterval(interval);
  }, [preferences.autoRotateTheme, preferences.accentTheme, prefersReducedMotion]);

  const activeAccent: AccentThemeId = useMemo(() => {
    if (!preferences.autoRotateTheme || prefersReducedMotion) {
      return preferences.accentTheme;
    }
    return ACCENT_THEMES[rotatedIndex]?.id ?? preferences.accentTheme;
  }, [preferences.autoRotateTheme, preferences.accentTheme, prefersReducedMotion, rotatedIndex]);

  useEffect(() => {
    applyThemeToDocument(activeAccent, preferences.themeMode);
  }, [activeAccent, preferences.themeMode]);

  useEffect(() => {
    document.documentElement.lang = resolveLanguage(preferences.language);
  }, [preferences.language]);

  useEffect(() => {
    if (!authReady) return;
    const storageKey = user ? `${STORAGE_KEY}:${user.uid}` : STORAGE_KEY;
    try {
      localStorage.setItem(storageKey, JSON.stringify(preferences));
    } catch {
      // Ignore storage quota errors
    }
  }, [preferences, user, authReady]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      const generation = ++authGeneration.current;
      const isCurrentAuthEvent = () => generation === authGeneration.current;
      setAuthReady(false);
      const previousUid = previousAuthUid.current;
      // Restore only the active account's preferences (or guest preferences after sign-out).
      setPreferences(readLocalPreferences(firebaseUser ? `${STORAGE_KEY}:${firebaseUser.uid}` : STORAGE_KEY));
      if (firebaseUser && previousUid && previousUid !== firebaseUser.uid) {
        setPreferences(DEFAULT_PREFERENCES);
      }
      if (firebaseUser) {
        previousAuthUid.current = firebaseUser.uid;
      } else if (previousUid) {
        setPreferences(DEFAULT_PREFERENCES);
        previousAuthUid.current = null;
      }
      setUser(firebaseUser);
      if (firebaseUser) {
        const userRef = doc(db, 'users', firebaseUser.uid);
        try {
          const snap = await getDoc(userRef);
          if (!isCurrentAuthEvent()) return;
          if (snap.exists()) {
            const data = snap.data();
            const merged: UserPreferences = {
              language: data.language === 'sw' || data.language === 'fr' ? data.language : 'en',
              themeMode: data.themeMode === 'dark' ? 'dark' : 'light',
              accentTheme: ACCENT_THEMES.some((item) => item.id === data.accentTheme)
                ? (data.accentTheme as AccentThemeId)
                : 'orange',
              autoRotateTheme: typeof data.autoRotateTheme === 'boolean' ? data.autoRotateTheme : true,
              onboardingComplete: Boolean(data.onboardingComplete),
              city: typeof data.city === 'string' && data.city.trim() ? data.city : 'Dar es Salaam',
              bio: '',
            };
            // Load public profile bio if present
            const profileSnap = await getDoc(doc(db, 'profiles', firebaseUser.uid));
            if (!isCurrentAuthEvent()) return;
            if (profileSnap.exists() && typeof profileSnap.data().bio === 'string') {
              merged.bio = profileSnap.data().bio;
            }
            setPreferences(merged);
          } else {
            // A new account must never inherit another account's browser preferences.
            const local = readLocalPreferences(`${STORAGE_KEY}:${firebaseUser.uid}`);
            const displayName = sanitizeString(
              firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'CRITICAL Member',
              LIMITS.DISPLAY_NAME_MAX,
            );
            const email = sanitizeString(firebaseUser.email || '', 160);
            if (email && firebaseUser.emailVerified) {
              await setDoc(userRef, {
                uid: firebaseUser.uid,
                displayName,
                email,
                photoURL: sanitizeString(firebaseUser.photoURL || '', 500),
                language: local.language,
                themeMode: local.themeMode,
                accentTheme: local.accentTheme,
                autoRotateTheme: local.autoRotateTheme,
                onboardingComplete: local.onboardingComplete,
                city: sanitizeString(local.city || 'Dar es Salaam', LIMITS.CITY_MAX),
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
              await setDoc(doc(db, 'profiles', firebaseUser.uid), {
                uid: firebaseUser.uid,
                displayName,
                city: sanitizeString(local.city || 'Dar es Salaam', LIMITS.CITY_MAX),
                bio: sanitizeString(local.bio || '', LIMITS.BIO_MAX),
                visibility: 'public',
                updatedAt: serverTimestamp(),
              });
            }
          }
        } catch (err) {
          if (isCurrentAuthEvent()) {
            const code =
              typeof err === 'object' && err !== null && 'code' in err
                ? String((err as { code?: unknown }).code || 'unknown')
                : 'unknown';
            console.error('Error syncing user account.', code);
          }
        }
      }
      if (isCurrentAuthEvent()) setAuthReady(true);
    });

    return () => {
      authGeneration.current += 1;
      unsubscribe();
    };
  }, []);

  const updatePreferences = useCallback(
    async (patch: Partial<UserPreferences>) => {
      const next: UserPreferences = {
        ...preferences,
        ...patch,
        city: sanitizeString(patch.city ?? preferences.city, LIMITS.CITY_MAX) || 'Dar es Salaam',
        bio: sanitizeString(patch.bio ?? preferences.bio, LIMITS.BIO_MAX),
      };

      setPreferences(next);

      if (patch.accentTheme) {
        const idx = ACCENT_THEMES.findIndex((item) => item.id === patch.accentTheme);
        if (idx >= 0) setRotatedIndex(idx);
      }

      if (user && user.emailVerified) {
        const userRef = doc(db, 'users', user.uid);
        try {
          await updateDoc(userRef, {
            language: next.language,
            themeMode: next.themeMode,
            accentTheme: next.accentTheme,
            autoRotateTheme: next.autoRotateTheme,
            onboardingComplete: next.onboardingComplete,
            city: next.city,
            updatedAt: serverTimestamp(),
          });

          if (patch.city !== undefined || patch.bio !== undefined) {
            await setDoc(
              doc(db, 'profiles', user.uid),
              {
                uid: user.uid,
                displayName: sanitizeString(user.displayName || 'CRITICAL Member', LIMITS.DISPLAY_NAME_MAX),
                city: next.city,
                bio: next.bio,
                visibility: 'public',
                updatedAt: serverTimestamp(),
              },
              { merge: true },
            );
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
        }
      }
    },
    [preferences, user],
  );

  const signIn = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || 'unknown')
          : 'unknown';
      console.error('Google sign-in failed.', code);
      setAuthError(getDictionary(preferences.language).auth.signInFailed);
    }
  }, [preferences.language]);

  const signOut = useCallback(async () => {
    setAuthError(null);
    try {
      await signOutUser();
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || 'unknown')
          : 'unknown';
      console.error('Sign-out failed.', code);
      setAuthError(getDictionary(preferences.language).auth.signOutFailed);
    }
  }, [preferences.language]);

  const value = useMemo<AppContextValue>(
    () => ({
      user,
      authReady,
      firebaseOnline,
      preferences,
      activeAccent,
      prefersReducedMotion,
      t: getDictionary(preferences.language),
      updatePreferences,
      signIn,
      signOut,
      authError,
      clearAuthError: () => setAuthError(null),
    }),
    [
      user,
      authReady,
      firebaseOnline,
      preferences,
      activeAccent,
      prefersReducedMotion,
      updatePreferences,
      signIn,
      signOut,
      authError,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
