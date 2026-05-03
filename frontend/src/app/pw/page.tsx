'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Lock, Loader2, Eye, EyeOff, Link2, ShieldAlert } from 'lucide-react';
import { Logo } from '@/components/logo';
import { TurnstileWidget } from '@/components/turnstile-widget';
import { GlobalCorner } from '@/components/global-corner';
import { APP_NAME } from '@/lib/app-config';

function PasswordContent() {
  const params = useSearchParams();
  const code = params.get('code') || '';

  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [countdown, setCountdown] = useState('');
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileReset, setTurnstileReset] = useState(0);

  useEffect(() => {
    if (code) window.history.replaceState(null, '', `/${code}`);
  }, [code]);

  useEffect(() => {
    if (!lockedUntil) return;
    const tick = () => {
      const remaining = Math.max(0, lockedUntil - Date.now());
      if (remaining === 0) {
        setLockedUntil(null);
        setCountdown('');
        return;
      }
      const mins = Math.floor(remaining / 60000);
      const secs = Math.floor((remaining % 60000) / 1000);
      setCountdown(mins > 0 ? `${mins}m ${secs}s` : `${secs}s`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [lockedUntil]);

  const handleToken = useCallback((t: string) => setTurnstileToken(t), []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim() || !code || lockedUntil) return;

    setLoading(true);
    setError('');

    try {
      const res = await fetch(`/api/redirect/${code}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, cfTurnstileToken: turnstileToken || '' }),
      });
      const data = await res.json();

      if (res.status === 429) {
        const msg: string = data.message || '';
        const mins = parseInt(msg.match(/(\d+)\s*minute/)?.[1] || '0', 10) || 5;
        setLockedUntil(Date.now() + mins * 60 * 1000);
        setError('');
        setTurnstileReset((k) => k + 1);
        setTurnstileToken(null);
        return;
      }

      if (data.success && data.url) {
        window.location.href = data.url;
      } else {
        setError('Incorrect password. Try again.');
        setTurnstileReset((k) => k + 1);
        setTurnstileToken(null);
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const isLocked = !!lockedUntil;
  const hasTurnstile = !!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const canSubmit = !loading && !isLocked && password.trim() && (!hasTurnstile || !!turnstileToken);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4" style={{ background: 'var(--bg-primary)' }}>
      <GlobalCorner />
      <div className="w-full max-w-sm">
        <div className="flex justify-center mb-8">
          <Logo />
        </div>

        <div className="card space-y-5">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.2)' }}
            >
              <Lock className="w-5 h-5" style={{ color: '#818cf8' }} />
            </div>
            <div>
              <h1 className="font-semibold" style={{ color: 'var(--text-primary)' }}>Password Protected</h1>
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>This link requires a password</p>
            </div>
          </div>

          {isLocked ? (
            <div
              className="flex flex-col items-center gap-3 py-4 px-3 rounded-xl text-center"
              style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}
            >
              <ShieldAlert className="w-8 h-8 text-red-400" />
              <div>
                <p className="font-medium text-red-400 text-sm">Too many failed attempts</p>
                <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                  Try again in <span className="font-mono font-bold text-red-300">{countdown}</span>
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Password
                </label>
                <div className="relative">
                  <input
                    type={show ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input-base pr-10"
                    placeholder="Enter password"
                    autoFocus
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShow(!show)}
                    className="absolute right-3 top-1/2 -translate-y-1/2"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {error && <p className="text-red-400 text-xs mt-1.5">{error}</p>}
              </div>

              <button
                type="submit"
                disabled={!canSubmit}
                className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : hasTurnstile && !turnstileToken ? (
                  <ShieldAlert className="w-4 h-4 animate-pulse" />
                ) : (
                  <Link2 className="w-4 h-4" />
                )}
                {loading ? 'Verifying...' : hasTurnstile && !turnstileToken ? 'Verifying...' : 'Access Link'}
              </button>

              {/* Turnstile below submit — keeps inputs fully interactive */}
              <TurnstileWidget onToken={handleToken} resetKey={turnstileReset} />
            </form>
          )}
        </div>

        <p className="text-center text-xs mt-6" style={{ color: 'var(--text-muted)' }}>
          Powered by{' '}
          <a href="/" className="hover:underline" style={{ color: 'var(--accent)' }}>{APP_NAME}</a>
        </p>
      </div>
    </div>
  );
}

export default function PasswordPage() {
  return (
    <Suspense>
      <PasswordContent />
    </Suspense>
  );
}
