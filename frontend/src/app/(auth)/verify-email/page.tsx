'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Loader2, Mail, Check, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { authApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setUser } = useAuthStore();

  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    const emailParam = searchParams.get('email');
    const storedEmail = sessionStorage.getItem('pending_verification_email');
    if (emailParam) setEmail(decodeURIComponent(emailParam));
    else if (storedEmail) setEmail(storedEmail);
  }, [searchParams]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setInterval(() => setResendCooldown((v) => v - 1), 1000);
    return () => clearInterval(t);
  }, [resendCooldown]);

  const handleVerify = async () => {
    if (code.length !== 6 || !email) return;
    setLoading(true);
    try {
      const res = await authApi.verifyEmail(email, code);
      setUser(res.data.data.user);
      sessionStorage.removeItem('pending_verification_email');
      toast.success('Email verified! Welcome aboard!');
      router.push('/dashboard');
    } catch (err: any) {
      toast.error(err.message || 'Invalid or expired code');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email || resendCooldown > 0) return;
    setResending(true);
    try {
      await authApi.resendVerification(email);
      toast.success('Verification code resent');
      setResendCooldown(60);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setResending(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card text-center">
      <div className="w-16 h-16 rounded-2xl mx-auto mb-5 flex items-center justify-center"
        style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)' }}>
        <Mail className="w-8 h-8 text-indigo-400" />
      </div>

      <h1 className="text-2xl font-bold mb-2">Check your email</h1>
      <p className="text-slate-400 text-sm mb-1">
        We sent a 6-digit code to
      </p>
      <p className="text-indigo-300 font-medium text-sm mb-6">{email || 'your email address'}</p>

      <div className="space-y-4 text-left">
        {!email && (
          <div>
            <label className="block text-sm font-medium mb-1.5">Email Address</label>
            <input
              type="email"
              className="input-base"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        )}

        <div>
          <label className="block text-sm font-medium mb-1.5 text-center">Verification Code</label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            className="input-base text-center text-3xl tracking-[0.6em] font-mono"
            placeholder="000000"
            value={code}
            onChange={(e) => {
              const val = e.target.value.replace(/\D/g, '').slice(0, 6);
              setCode(val);
            }}
            onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
          />
        </div>

        <button
          onClick={handleVerify}
          disabled={code.length !== 6 || !email || loading}
          className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
          Verify Email
        </button>

        <div className="text-center pt-2">
          <p className="text-slate-500 text-sm">Didn't receive the code?</p>
          <button
            onClick={handleResend}
            disabled={resendCooldown > 0 || resending || !email}
            className="text-indigo-400 hover:text-indigo-300 text-sm font-medium mt-1 flex items-center gap-1.5 mx-auto disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {resending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend code'}
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={
      <div className="card text-center">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-400 mx-auto" />
      </div>
    }>
      <VerifyEmailContent />
    </Suspense>
  );
}
