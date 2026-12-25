import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, db, googleProvider, testConnection } from '../firebase/config';
import { getReadableAuthError, handleFirestoreError, OperationType } from '../firebase/errors';
import type { UserProfile } from '../types/store';
import { sanitizeText } from '../utils/commerce';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  loginWithEmail: (email: string, password: string, rememberMe: boolean) => Promise<void>;
  registerWithEmail: (fullName: string, email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<UserProfile | null>;
  logout: () => Promise<void>;
  sendVerification: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateCustomerProfile: (updates: {
    fullName?: string;
    phone?: string;
    photoURL?: string;
    notifyOrders?: boolean;
    notifyOffers?: boolean;
  }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function ensureUserProfile(firebaseUser: User, explicitName?: string): Promise<UserProfile> {
  const userRef = doc(db, 'users', firebaseUser.uid);
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const newProfile: UserProfile = {
      uid: firebaseUser.uid,
      fullName: sanitizeText(explicitName || firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Customer', 100),
      email: sanitizeText(firebaseUser.email || '', 200),
      photoURL: firebaseUser.photoURL || '',
      phone: '',
      role: 'customer',
      walletBalance: 0,
      accountStatus: 'active',
      emailVerified: Boolean(firebaseUser.emailVerified),
      notifyOrders: true,
      notifyOffers: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(userRef, newProfile);
    return newProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${firebaseUser.uid}`);
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const evaluateAdmin = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setIsAdmin(false);
      return;
    }
    if (firebaseUser.email === BOOTSTRAPPED_ADMIN_EMAIL && firebaseUser.emailVerified) {
      setIsAdmin(true);
      return;
    }
    try {
      const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
      setIsAdmin(adminSnap.exists());
    } catch {
      setIsAdmin(false);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) return;
    await current.reload();
    setUser(auth.currentUser);
    if (auth.currentUser) {
      const p = await ensureUserProfile(auth.currentUser);
      setProfile(p);
      await evaluateAdmin(auth.currentUser);
    }
  }, [evaluateAdmin]);

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const p = await ensureUserProfile(firebaseUser);
          setProfile(p);
          await evaluateAdmin(firebaseUser);
        } catch (err) {
          console.error('Failed loading user profile:', err);
        }
      } else {
        setProfile(null);
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [evaluateAdmin]);

  const loginWithEmail = useCallback(async (email: string, password: string, rememberMe: boolean) => {
    try {
      await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const p = await ensureUserProfile(cred.user);
      setProfile(p);
      await evaluateAdmin(cred.user);
    } catch (error) {
      throw new Error(getReadableAuthError(error));
    }
  }, [evaluateAdmin]);

  const registerWithEmail = useCallback(async (fullName: string, email: string, password: string) => {
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: sanitizeText(fullName, 100) });
      await sendEmailVerification(cred.user);
      const p = await ensureUserProfile(cred.user, fullName);
      setProfile(p);
      await evaluateAdmin(cred.user);
    } catch (error) {
      throw new Error(getReadableAuthError(error));
    }
  }, [evaluateAdmin]);

  const loginWithGoogle = useCallback(async () => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const p = await ensureUserProfile(cred.user);
      setProfile(p);
      await evaluateAdmin(cred.user);
      return p;
    } catch (error) {
      throw new Error(getReadableAuthError(error));
    }
  }, [evaluateAdmin]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setUser(null);
    setProfile(null);
    setIsAdmin(false);
  }, []);

  const sendVerification = useCallback(async () => {
    if (!auth.currentUser) throw new Error('Please sign in first.');
    try {
      await sendEmailVerification(auth.currentUser);
    } catch (error) {
      throw new Error(getReadableAuthError(error));
    }
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (error) {
      throw new Error(getReadableAuthError(error));
    }
  }, []);

  const updateCustomerProfile = useCallback(
    async (updates: {
      fullName?: string;
      phone?: string;
      photoURL?: string;
      notifyOrders?: boolean;
      notifyOffers?: boolean;
    }) => {
      if (!auth.currentUser || !profile) throw new Error('Not authenticated.');
      const next = {
        ...(updates.fullName !== undefined ? { fullName: sanitizeText(updates.fullName, 100) } : {}),
        ...(updates.phone !== undefined ? { phone: sanitizeText(updates.phone, 30) } : {}),
        ...(updates.photoURL !== undefined ? { photoURL: sanitizeText(updates.photoURL, 500) } : {}),
        ...(updates.notifyOrders !== undefined ? { notifyOrders: updates.notifyOrders } : {}),
        ...(updates.notifyOffers !== undefined ? { notifyOffers: updates.notifyOffers } : {}),
        updatedAt: serverTimestamp(),
      };
      try {
        await updateDoc(doc(db, 'users', auth.currentUser.uid), next);
        if (updates.fullName) {
          await updateProfile(auth.currentUser, { displayName: sanitizeText(updates.fullName, 100) });
        }
        setProfile((prev) => (prev ? { ...prev, ...next } : prev));
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${auth.currentUser.uid}`);
      }
    },
    [profile]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        isAdmin,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        logout,
        sendVerification,
        resetPassword,
        refreshProfile,
        updateCustomerProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
