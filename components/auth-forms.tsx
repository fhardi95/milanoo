'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { authClient } from '@/lib/auth-client';

type Mode = 'login' | 'register' | 'forgot' | 'reset' | 'profile' | 'password';
type Outcome = { error?: { message?: string } | null };
const F = ({ name, label, type = 'text', auto, min, value }: { name: string; label: string; type?: string; auto: string; min?: number; value?: string }) => (
  <div><label className="label" htmlFor={name}>{label}</label><input id={name} name={name} type={type} className="field" required autoComplete={auto} minLength={min} maxLength={128} defaultValue={value} />{min && <p className="hint">At least {min} characters.</p>}</div>
);
const BUTTON: Record<Mode, string> = { login: 'Sign in', register: 'Create account', forgot: 'Send reset link', reset: 'Save new password', profile: 'Save name', password: 'Change password' };

export function AuthForm({ mode, next = '/account', token = '', name = '' }: { mode: Mode; next?: string; token?: string; name?: string }) {
  const router = useRouter();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const v = Object.fromEntries(new FormData(form)) as Record<string, string>;
    setBusy(true); setMsg(null);
    const go = (path: string) => { router.push(path); router.refresh(); };
    const run: Record<Mode, () => Promise<Outcome>> = {
      login: () => authClient.signIn.email({ email: v.email, password: v.password }),
      register: () => authClient.signUp.email({ name: v.name, email: v.email, password: v.password }),
      forgot: () => authClient.requestPasswordReset({ email: v.email, redirectTo: '/reset-password' }),
      reset: () => authClient.resetPassword({ newPassword: v.password, token }),
      profile: () => authClient.updateUser({ name: v.name }),
      password: () => authClient.changePassword({ currentPassword: v.current, newPassword: v.password, revokeOtherSessions: true }),
    };
    try {
      const { error } = await run[mode]();
      if (error) setMsg({ ok: false, text: error.message || 'That did not work. Please try again.' });
      else if (mode === 'login' || mode === 'register') go(next);
      else if (mode === 'reset') go('/login?reset=1');
      else {
        setMsg({ ok: true, text: mode === 'forgot' ? 'If that address has an account, a reset link is on its way.' : 'Saved.' });
        if (mode === 'password') form.reset();
        router.refresh();
      }
    } catch { setMsg({ ok: false, text: 'We could not reach the server. Please try again.' }); }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="max-w-md space-y-5">
      {(mode === 'register' || mode === 'profile') && <F name="name" label="Full name" auto="name" value={name} />}
      {['login', 'register', 'forgot'].includes(mode) && <F name="email" label="Email address" type="email" auto="email" />}
      {mode === 'login' && <F name="password" label="Password" type="password" auto="current-password" />}
      {mode === 'password' && <F name="current" label="Current password" type="password" auto="current-password" />}
      {['register', 'reset', 'password'].includes(mode) && <F name="password" label={mode === 'register' ? 'Password' : 'New password'} type="password" auto="new-password" min={10} />}
      <button className="btn" disabled={busy}>{busy ? 'Working…' : BUTTON[mode]}</button>
      <p role="status" className={msg?.ok ? 'text-bottle' : 'text-oxblood'}>{msg?.text}</p>
      {mode === 'login' && <p className="flex flex-wrap gap-x-6 gap-y-2"><Link className="link" href={`/register?next=${encodeURIComponent(next)}`}>Create an account</Link><Link className="link" href="/forgot-password">Forgotten your password?</Link></p>}
      {mode === 'register' && <p className="text-sm text-moss">We use your details as described in the <Link className="link" href="/privacy-policy">privacy policy</Link>.</p>}
    </form>
  );
}

export function SignOut() {
  const router = useRouter();
  return <button className="link self-start" onClick={async () => { await authClient.signOut(); router.push('/'); router.refresh(); }}>Sign out</button>;
}
