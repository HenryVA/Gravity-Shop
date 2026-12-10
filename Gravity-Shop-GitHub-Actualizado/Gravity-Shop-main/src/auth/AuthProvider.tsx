import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

type AuthState = {
  loading: boolean;
  configured: boolean;
  session: Session | null;
  isAdmin: boolean;
  email: string | null;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  const checkRole = useCallback(async (nextSession: Session | null) => {
    setSession(nextSession);
    setIsAdmin(false);
    if (!nextSession || !supabase) return;
    const { data, error } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', nextSession.user.id)
      .maybeSingle();
    if (!error && data?.role === 'admin') setIsAdmin(true);
  }, []);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    let alive = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (alive) await checkRole(data.session);
      if (alive) setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!alive) return;
      // Defer profile lookup to avoid running Supabase queries inside the auth callback.
      window.setTimeout(() => { if (alive) void checkRole(nextSession); }, 0);
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, [checkRole]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return { error: 'Falta configurar la conexión con Supabase en el archivo .env.local.' };
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) return { error: 'No se pudo iniciar sesión. Verifica el correo y la contraseña.' };
    await checkRole(data.session);
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', data.user.id).maybeSingle();
    if (profile?.role !== 'admin') {
      await supabase.auth.signOut();
      setSession(null);
      setIsAdmin(false);
      return { error: 'Tu cuenta no tiene permisos de administrador.' };
    }
    return { error: null };
  }, [checkRole]);

  const signOut = useCallback(async () => {
    if (supabase) await supabase.auth.signOut();
    setSession(null);
    setIsAdmin(false);
  }, []);

  const value = useMemo(() => ({ loading, configured: isSupabaseConfigured, session, isAdmin, email: session?.user.email ?? null, signIn, signOut }), [loading, session, isAdmin, signIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth debe utilizarse dentro de AuthProvider');
  return value;
}
