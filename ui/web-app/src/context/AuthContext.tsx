import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../services/supabase/client.ts';
import { reconcileEntitlements } from '../services/billing.ts';

export type OAuthProvider = 'google' | 'apple' | 'github' | 'azure' | 'linkedin_oidc';

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  loading: boolean;
  passwordRecovery: boolean;
  localMode: boolean;
  guestMode: boolean;
  configured: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signInWithProvider: (provider: OAuthProvider) => Promise<void>;
  signUp: (email: string, password: string, displayName?: string) => Promise<{ needsConfirmation: boolean }>;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  signOut: () => Promise<void>;
  enterGuestMode: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const GUEST_KEY = 'vector_guest_mode_v1';

function readGuestMode(): boolean {
  try {
    return localStorage.getItem(GUEST_KEY) === '1';
  } catch {
    return false;
  }
}

function writeGuestMode(value: boolean): void {
  try {
    if (value) localStorage.setItem(GUEST_KEY, '1');
    else localStorage.removeItem(GUEST_KEY);
  } catch {
    // Storage is best effort.
  }
}

function authError(error: { message?: string } | null): never {
  throw new Error(error?.message || 'Authentication failed.');
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(!!supabase);
  const [passwordRecovery, setPasswordRecovery] = useState(false);
  const [guestMode, setGuestMode] = useState(readGuestMode);

  const enterGuestMode = useCallback(() => {
    writeGuestMode(true);
    setGuestMode(true);
  }, []);

  const leaveGuestMode = useCallback(() => {
    writeGuestMode(false);
    setGuestMode(false);
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setUser(data.session?.user ?? null);
      if (data.session?.user) leaveGuestMode();
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true);
      setSession(next);
      setUser(next?.user ?? null);
      if (next?.user) leaveGuestMode();
      setLoading(false);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [leaveGuestMode]);

  // A plan is only real when the billing table confirms it, unless the
  // signed-in email is an owner/testing account on the comp list.
  useEffect(() => {
    if (!user) return;
    void reconcileEntitlements(user.id, user.email);
  }, [user]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) throw new Error('Connect Supabase to enable accounts.');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) authError(error);
    leaveGuestMode();
  }, [leaveGuestMode]);

  const signInWithProvider = useCallback(async (provider: OAuthProvider) => {
    if (!supabase) throw new Error('Connect Supabase to enable accounts.');
    const redirectTo = `${window.location.origin}${window.location.pathname}`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo,
        ...(provider === 'google' ? { queryParams: { prompt: 'select_account' } } : {}),
        ...(provider === 'apple' ? { scopes: 'name email' } : {}),
      },
    });
    if (error) authError(error);
  }, []);

  const signUp = useCallback(async (email: string, password: string, displayName?: string) => {
    if (!supabase) throw new Error('Connect Supabase to enable accounts.');
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName?.trim() || null } },
    });
    if (error) authError(error);
    return { needsConfirmation: !data.session };
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    if (!supabase) throw new Error('Connect Supabase to enable accounts.');
    const isDesktop = !!((window as unknown as { vectorDesktop?: { isDesktop?: boolean } }).vectorDesktop?.isDesktop);
    // A file:// recovery link cannot be opened by an email client. Send the
    // recovery link to the website, where the same account can set a password.
    const redirectTo = isDesktop
      ? 'https://www.vectorco.in/'
      : `${window.location.origin}${window.location.pathname}`;
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
    if (error) authError(error);
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    if (!supabase) throw new Error('Connect Supabase to enable accounts.');
    if (password.length < 8) throw new Error('Password must be at least 8 characters.');
    const { error } = await supabase.auth.updateUser({ password });
    if (error) authError(error);
    setPasswordRecovery(false);
  }, []);

  const signOut = useCallback(async () => {
    leaveGuestMode();
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) authError(error);
  }, [leaveGuestMode]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      loading,
      passwordRecovery,
      localMode: !isSupabaseConfigured || guestMode,
      guestMode,
      configured: isSupabaseConfigured,
      signIn,
      signInWithProvider,
      signUp,
      resetPassword,
      updatePassword,
      signOut,
      enterGuestMode,
    }),
    [
      user,
      session,
      loading,
      passwordRecovery,
      guestMode,
      signIn,
      signInWithProvider,
      signUp,
      resetPassword,
      updatePassword,
      signOut,
      enterGuestMode,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider.');
  return value;
}
