import React, {createContext, useCallback, useContext, useEffect, useRef, useState} from 'react';
import {
  ConfirmationResult,
  GoogleAuthProvider,
  RecaptchaVerifier,
  User,
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {doc, getDoc, serverTimestamp, setDoc, updateDoc} from 'firebase/firestore';
import {auth, db, handleFirestoreError, OperationType} from '../lib/firebase';
import {ADMIN_BOOTSTRAP_EMAIL} from '../constants/marketplace';
import type {LanguageCode, UserPrivateInfo, UserPublicProfile} from '../types/marketplace';
import {VALIDATION_LIMITS} from '../types/marketplace';

interface PendingProfileSeed {
  name?: string;
  city?: string;
  phone?: string;
}

interface AuthContextValue {
  user: User | null;
  profile: UserPublicProfile | null;
  privateInfo: UserPrivateInfo | null;
  authReady: boolean;
  isAdmin: boolean;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => Promise<void>;
  signUpWithEmail: (params: {
    name: string;
    city: string;
    email: string;
    password: string;
    phone?: string;
  }) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  sendPhoneOtp: (phoneNumber: string, recaptchaContainerId: string) => Promise<ConfirmationResult>;
  verifyPhoneOtp: (
    confirmation: ConfirmationResult,
    code: string,
    name?: string,
    city?: string,
  ) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({children}: {children: React.ReactNode}) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserPublicProfile | null>(null);
  const [privateInfo, setPrivateInfo] = useState<UserPrivateInfo | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    const saved = localStorage.getItem('ib_lang');
    return saved === 'hi' ? 'hi' : 'en';
  });

  const languageRef = useRef<LanguageCode>(language);
  languageRef.current = language;

  // Holds signup/OTP metadata BEFORE Firebase triggers onAuthStateChanged so there is no race condition.
  const pendingSeedRef = useRef<PendingProfileSeed | null>(null);
  // Deduplicates concurrent ensureUserDocuments calls for the same UID.
  const syncLockRef = useRef<Record<string, Promise<void> | undefined>>({});
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);

  const ensureUserDocuments = useCallback(
    async (firebaseUser: User, override?: PendingProfileSeed) => {
      const uid = firebaseUser.uid;

      const runSync = async () => {
        const seed = override || pendingSeedRef.current || undefined;
        const userRef = doc(db, 'users', uid);
        const privateRef = doc(db, 'users', uid, 'private', 'info');

        try {
          const snap = await getDoc(userRef);
          const safeName = (seed?.name || firebaseUser.displayName || 'Indian Bazaar User')
            .trim()
            .slice(0, VALIDATION_LIMITS.NAME_MAX);
          const finalName = safeName.length >= 2 ? safeName : 'Marketplace User';
          const rawCity = (seed?.city || 'Mumbai').trim().slice(0, VALIDATION_LIMITS.CITY_MAX);
          const finalCity = rawCity.length >= 2 ? rawCity : 'Mumbai';

          if (!snap.exists()) {
            const newPublic: Record<string, unknown> = {
              uid,
              displayName: finalName,
              city: finalCity,
              bio: '',
              rating: 5.0,
              reviewCount: 0,
              isBlocked: false,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            if (
              firebaseUser.photoURL &&
              firebaseUser.photoURL.length <= VALIDATION_LIMITS.MAX_IMAGE_DATA_LEN
            ) {
              newPublic.photoURL = firebaseUser.photoURL;
            }
            await setDoc(userRef, newPublic);
          } else if (seed?.name || seed?.city) {
            // If explicit signup metadata arrived after an initial doc creation, update it safely.
            const existingData = snap.data() as UserPublicProfile;
            const patch: Record<string, unknown> = {};
            if (seed.name && seed.name.trim().length >= 2 && existingData.displayName !== seed.name.trim()) {
              patch.displayName = seed.name.trim().slice(0, VALIDATION_LIMITS.NAME_MAX);
            }
            if (seed.city && seed.city.trim().length >= 2 && existingData.city !== seed.city.trim()) {
              patch.city = seed.city.trim().slice(0, VALIDATION_LIMITS.CITY_MAX);
            }
            if (Object.keys(patch).length > 0) {
              patch.updatedAt = serverTimestamp();
              await updateDoc(userRef, patch);
            }
          }

          const privSnap = await getDoc(privateRef);
          if (!privSnap.exists()) {
            const newPrivate: Record<string, unknown> = {
              uid,
              email: (firebaseUser.email || '').slice(0, 160),
              phone: (seed?.phone || firebaseUser.phoneNumber || '').slice(0, 24),
              notificationsEnabled: true,
              language: languageRef.current,
              updatedAt: serverTimestamp(),
            };
            await setDoc(privateRef, newPrivate);
          }

          const [updatedPubSnap, updatedPrivSnap] = await Promise.all([
            getDoc(userRef),
            getDoc(privateRef),
          ]);
          if (updatedPubSnap.exists()) {
            setProfile(updatedPubSnap.data() as UserPublicProfile);
          }
          if (updatedPrivSnap.exists()) {
            const pData = updatedPrivSnap.data() as UserPrivateInfo;
            setPrivateInfo(pData);
            if (pData.language === 'hi' || pData.language === 'en') {
              setLanguageState(pData.language);
              localStorage.setItem('ib_lang', pData.language);
            }
          }
          if (pendingSeedRef.current) {
            pendingSeedRef.current = null;
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
        }
      };

      const existingLock = syncLockRef.current[uid];
      if (existingLock) {
        await existingLock;
        if (override) {
          const p = runSync();
          syncLockRef.current[uid] = p;
          try {
            await p;
          } finally {
            delete syncLockRef.current[uid];
          }
        }
        return;
      }

      const promise = runSync();
      syncLockRef.current[uid] = promise;
      try {
        await promise;
      } finally {
        delete syncLockRef.current[uid];
      }
    },
    [],
  );

  const checkAdminStatus = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setIsAdmin(false);
      return;
    }
    if (firebaseUser.email === ADMIN_BOOTSTRAP_EMAIL && firebaseUser.emailVerified) {
      setIsAdmin(true);
      return;
    }
    try {
      const adminDoc = await getDoc(doc(db, 'admins', firebaseUser.uid));
      setIsAdmin(adminDoc.exists());
    } catch {
      setIsAdmin(false);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!auth.currentUser) return;
    await ensureUserDocuments(auth.currentUser);
    await checkAdminStatus(auth.currentUser);
  }, [checkAdminStatus, ensureUserDocuments]);

  useEffect(() => {
    // Ensure persistent sessions across reloads when storage is available
    void setPersistence(auth, browserLocalPersistence).catch(() => {
      // Fallback silently if iframe restricts IndexedDB/localStorage
    });

    // Handle redirect result if Google Sign-In used redirect fallback
    void getRedirectResult(auth).catch((err) => {
      console.error('Redirect sign-in check failed:', err);
    });

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          await ensureUserDocuments(firebaseUser);
          await checkAdminStatus(firebaseUser);
        } catch (err) {
          console.error('Failed to sync user profile after auth:', err);
        }
      } else {
        setProfile(null);
        setPrivateInfo(null);
        setIsAdmin(false);
      }
      setAuthReady(true);
    });

    return unsubscribe;
  }, [checkAdminStatus, ensureUserDocuments]);

  const signUpWithEmail = async ({
    name,
    city,
    email,
    password,
    phone,
  }: {
    name: string;
    city: string;
    email: string;
    password: string;
    phone?: string;
  }) => {
    pendingSeedRef.current = {name, city, phone};
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, {displayName: name.trim()});
      await ensureUserDocuments(cred.user, {name, city, phone});
      await checkAdminStatus(cred.user);
    } catch (err) {
      pendingSeedRef.current = null;
      throw err;
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    await ensureUserDocuments(cred.user);
    await checkAdminStatus(cred.user);
  };

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({prompt: 'select_account'});
    try {
      const cred = await signInWithPopup(auth, provider);
      await ensureUserDocuments(cred.user);
      await checkAdminStatus(cred.user);
    } catch (err) {
      const code = (err as {code?: string})?.code || '';
      if (code === 'auth/popup-blocked') {
        if (window.self === window.top) {
          await signInWithRedirect(auth, provider);
          return;
        }
        throw new Error('Sign-in popup was blocked by your browser. Please allow popups for this site and try again.');
      }
      throw err;
    }
  };

  const sendPhoneOtp = async (phoneNumber: string, recaptchaContainerId: string) => {
    if (recaptchaRef.current) {
      try {
        recaptchaRef.current.clear();
      } catch {
        // Ignore clear error if DOM container changed
      }
      recaptchaRef.current = null;
    }

    const container = document.getElementById(recaptchaContainerId);
    if (container) {
      container.innerHTML = '';
    }

    const verifier = new RecaptchaVerifier(auth, recaptchaContainerId, {
      size: 'invisible',
    });
    recaptchaRef.current = verifier;

    const cleaned = phoneNumber.replace(/[\s()-]/g, '');
    const formatted = cleaned.startsWith('+')
      ? cleaned
      : cleaned.length === 10
        ? `+91${cleaned}`
        : `+${cleaned}`;

    try {
      return await signInWithPhoneNumber(auth, formatted, verifier);
    } catch (err) {
      try {
        verifier.clear();
      } catch {
        // Ignore
      }
      recaptchaRef.current = null;
      throw err;
    }
  };

  const verifyPhoneOtp = async (
    confirmation: ConfirmationResult,
    code: string,
    name?: string,
    city?: string,
  ) => {
    pendingSeedRef.current = {
      name: name?.trim() || undefined,
      city: city?.trim() || undefined,
    };
    try {
      const cred = await confirmation.confirm(code.trim());
      if (name?.trim()) {
        await updateProfile(cred.user, {displayName: name.trim()});
      }
      await ensureUserDocuments(cred.user, {
        name: name?.trim() || cred.user.displayName || 'Indian Bazaar User',
        city: city || 'Mumbai',
        phone: cred.user.phoneNumber || undefined,
      });
      await checkAdminStatus(cred.user);
    } catch (err) {
      pendingSeedRef.current = null;
      throw err;
    }
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const logout = async () => {
    pendingSeedRef.current = null;
    await signOut(auth);
  };

  const setLanguage = async (lang: LanguageCode) => {
    setLanguageState(lang);
    localStorage.setItem('ib_lang', lang);
    if (auth.currentUser) {
      try {
        await updateDoc(doc(db, 'users', auth.currentUser.uid, 'private', 'info'), {
          language: lang,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Non-fatal if private doc doesn't exist yet
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        privateInfo,
        authReady,
        isAdmin,
        language,
        setLanguage,
        signUpWithEmail,
        signInWithEmail,
        signInWithGoogle,
        sendPhoneOtp,
        verifyPhoneOtp,
        resetPassword,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
