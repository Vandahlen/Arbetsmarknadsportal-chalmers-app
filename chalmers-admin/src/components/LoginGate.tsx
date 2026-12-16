import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../services/ListingsRepository';

/**
 * Renders children only for a signed-in admin: an account listed in the
 * listing_admins table (see supabase/schema.sql). The database enforces
 * the same check; this only gives non-admins a clear message.
 */
export default function LoginGate({ children }: { children: (session: Session) => ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [isAdmin, setIsAdmin] = useState<boolean | undefined>(undefined);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;
  useEffect(() => {
    setIsAdmin(undefined);
    if (!userId) return;
    supabase.rpc('is_listing_admin').then(({ data, error: rpcError }) => setIsAdmin(!rpcError && data === true));
  }, [userId]);

  const signIn = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (signInError) setError('Fel e-post eller lösenord.');
  };

  if (session === undefined) return null; // restoring a saved session
  if (session) {
    if (isAdmin === undefined) return null; // checking admin access
    if (isAdmin) return <>{children(session)}</>;
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F9FAFB] font-sans text-gray-800">
        <div className="w-80 bg-white border border-gray-200 rounded-lg p-8 flex flex-col gap-4 text-center">
          <p role="alert" className="text-sm">
            {session.user.email} har inte admin-behörighet.
          </p>
          <button
            type="button"
            onClick={() => supabase.auth.signOut()}
            className="bg-[#00ACFF] text-white font-bold rounded-full py-2.5"
          >
            Logga ut
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F9FAFB] font-sans text-gray-800">
      <form onSubmit={signIn} className="w-80 bg-white border border-gray-200 rounded-lg p-8 flex flex-col gap-4">
        <h1 className="font-bold text-lg text-center">Logga in</h1>
        <label className="text-sm font-semibold">
          E-post
          <input
            type="email"
            autoComplete="username"
            required
            className="mt-1 w-full border border-gray-300 rounded p-2.5 text-sm outline-none"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="text-sm font-semibold">
          Lösenord
          <input
            type="password"
            autoComplete="current-password"
            required
            className="mt-1 w-full border border-gray-300 rounded p-2.5 text-sm outline-none"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="bg-[#00ACFF] text-white font-bold rounded-full py-2.5 disabled:opacity-50"
        >
          {busy ? 'Loggar in…' : 'Logga in'}
        </button>
      </form>
    </div>
  );
}
