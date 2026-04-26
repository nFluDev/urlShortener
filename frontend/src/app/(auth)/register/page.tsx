'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Github, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import { authApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';

const TOS_DATE = 'April 26, 2026';

const TOS_TEXT = `TERMS OF SERVICE

Last Updated: ${TOS_DATE}

1. Service Description
[Site Name] ("Service", "Platform") provides a free URL shortening and link management system that allows users to create shortened URLs, connect custom domains, view analytics (such as country, device, and time-based statistics), and create password-protected links.

2. Pricing
The Service is completely free to use. Users may choose to support the platform through voluntary donations. All donations are non-refundable and do not grant any additional rights, guarantees, or service levels.

3. User Responsibility
You agree to use the Service in compliance with all applicable laws and regulations. You are solely responsible for any content you create, share, or distribute through the Service.

You must NOT use the Service to:
• Share illegal content
• Conduct phishing, fraud, or scams
• Distribute malware or harmful software
• Violate the rights of others

4. Prohibited Use
Any misuse of the Service, including but not limited to spam, abuse, malicious activity, or illegal operations, is strictly prohibited. The Platform reserves the right to remove any content or suspend access without prior notice.

5. Custom Domains
Users may connect their own domains. You are fully responsible for domain configuration (DNS and related settings) and all activities conducted through your domain.

6. Service Availability
The Service is provided "as is" without any guarantees of uptime, reliability, or availability. The Platform may modify, suspend, or discontinue the Service at any time without notice.

7. Data & Analytics
The Service may collect and process limited data, including:
• IP address (for country-level analytics)
• Device/browser information
• Click timestamps and counts

This data is used solely for analytics and service improvement purposes.

8. Disclaimer of Liability
The Platform is not responsible for:
• Any content created or shared by users
• Any destination content linked through shortened URLs
• Any direct or indirect damages resulting from the use of the Service

Use of the Service is at your own risk.

9. Content Removal & Account Termination
The Platform reserves the right to remove any content, disable links, or terminate access at any time, without notice or explanation.

10. Changes to Terms
These Terms may be updated at any time. Continued use of the Service constitutes acceptance of the updated Terms.

11. Acceptance
By using the Service, you acknowledge that you have read, understood, and agree to be bound by these Terms.`;

const schema = z.object({
  email: z.string().email('Invalid email'),
  username: z.string().min(3, 'Min 3 chars').max(30).regex(/^[a-zA-Z0-9_-]+$/, 'Letters, numbers, _ and - only'),
  password: z.string().min(8, 'Min 8 characters'),
  displayName: z.string().max(60).optional(),
  acceptedTerms: z.boolean().refine(v => v === true, { message: 'You must accept the Terms of Service' }),
});

type FormData = z.infer<typeof schema>;

function TosModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70" />
      <div
        className="relative bg-slate-900 border border-white/10 rounded-xl w-full max-w-2xl max-h-[80vh] flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <h2 className="text-lg font-semibold">Terms of Service</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto p-6">
          <pre className="whitespace-pre-wrap text-sm text-slate-300 font-sans leading-relaxed">{TOS_TEXT}</pre>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  const router = useRouter();
  const { setUser } = useAuthStore();
  const [showPassword, setShowPassword] = useState(false);
  const [showTos, setShowTos] = useState(false);

  const { register, handleSubmit, formState: { errors, isSubmitting }, setValue, watch } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { acceptedTerms: false },
  });

  const acceptedTerms = watch('acceptedTerms');

  const onSubmit = async (data: FormData) => {
    try {
      const res = await authApi.register(data);
      const email = res.data.data.email;
      sessionStorage.setItem('pending_verification_email', email);
      toast.success('Account created! Please verify your email.');
      router.push(`/verify-email?email=${encodeURIComponent(email)}`);
    } catch (err: any) {
      toast.error(err.message || 'Registration failed');
    }
  };

  return (
    <>
      {showTos && <TosModal onClose={() => setShowTos(false)} />}

      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card">
        <h1 className="text-2xl font-bold mb-1">Create account</h1>
        <p className="text-slate-400 text-sm mb-6">Start shortening URLs for free</p>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1.5">Email</label>
            <input {...register('email')} className="input-base" placeholder="you@example.com" type="email" />
            {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">Username</label>
            <input {...register('username')} className="input-base" placeholder="johndoe" />
            {errors.username && <p className="text-red-400 text-xs mt-1">{errors.username.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">Display Name <span className="text-slate-500">(optional)</span></label>
            <input {...register('displayName')} className="input-base" placeholder="John Doe" />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">Password</label>
            <div className="relative">
              <input
                {...register('password')}
                type={showPassword ? 'text' : 'password'}
                className="input-base pr-10"
                placeholder="Min 8 characters"
                autoComplete="new-password"
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200">
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && <p className="text-red-400 text-xs mt-1">{errors.password.message}</p>}
          </div>

          <div className="flex items-start gap-3 pt-1">
            <input
              type="checkbox"
              id="acceptedTerms"
              checked={acceptedTerms}
              onChange={e => setValue('acceptedTerms', e.target.checked, { shouldValidate: true })}
              className="mt-0.5 w-4 h-4 rounded border-white/20 bg-white/5 accent-indigo-500 cursor-pointer flex-shrink-0"
            />
            <label htmlFor="acceptedTerms" className="text-sm text-slate-300 leading-snug cursor-pointer">
              I have read and agree to the{' '}
              <button
                type="button"
                onClick={() => setShowTos(true)}
                className="text-indigo-400 hover:text-indigo-300 underline underline-offset-2"
              >
                Terms of Service
              </button>
            </label>
          </div>
          {errors.acceptedTerms && (
            <p className="text-red-400 text-xs -mt-2">{errors.acceptedTerms.message}</p>
          )}

          <button type="submit" disabled={isSubmitting || !acceptedTerms} className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            Create Account
          </button>
        </form>

        <div className="relative my-5">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-white/10" />
          </div>
          <div className="relative flex justify-center text-xs text-slate-500">
            <span className="px-2" style={{ background: 'var(--glass-bg)' }}>or sign up with</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <a href="/api/auth/google" className="btn-secondary flex items-center justify-center gap-2 text-sm">
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Google
          </a>
          <a href="/api/auth/github" className="btn-secondary flex items-center justify-center gap-2 text-sm">
            <Github className="w-4 h-4" /> GitHub
          </a>
        </div>

        <p className="text-center text-sm text-slate-400 mt-6">
          Already have an account?{' '}
          <Link href="/login" className="text-indigo-400 hover:text-indigo-300 font-medium">Sign in</Link>
        </p>
      </motion.div>
    </>
  );
}
