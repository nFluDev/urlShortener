'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Link2, BarChart2, Shield, Globe, Zap, Users, Download, Monitor, Apple, Terminal, Smartphone } from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';
import { Logo } from '@/components/logo';
import { APP_NAME } from '@/lib/app-config';

const features = [
  { icon: Zap, title: 'Lightning Fast', desc: 'Redis-cached redirects with sub-millisecond latency.' },
  { icon: BarChart2, title: 'Deep Analytics', desc: 'Track clicks by country, device, browser, and referrer.' },
  { icon: Globe, title: 'Custom Domains', desc: 'Use your own domain for branded short links.' },
  { icon: Shield, title: 'Password Protection', desc: 'Protect sensitive links with a password.' },
  { icon: Users, title: 'Team Ready', desc: 'Multi-user support with admin controls.' },
  { icon: Link2, title: 'QR Codes', desc: 'Generate QR codes for every short link.' },
];

export default function HomePage() {
  const { user } = useAuthStore();

  return (
    <div className="min-h-screen flex flex-col">
      {/* Navbar */}
      <nav className="flex items-center justify-between pl-6 pr-14 py-4 glass border-b border-white/5">
        <Logo />
        <div className="flex items-center gap-3">
          {user ? (
            <Link href="/dashboard" className="btn-primary">
              Dashboard <ArrowRight className="inline w-4 h-4 ml-1" />
            </Link>
          ) : (
            <>
              <Link href="/login" className="btn-secondary text-sm">Sign In</Link>
              <Link href="/register" className="btn-primary text-sm">Get Started</Link>
            </>
          )}
        </div>
      </nav>

      {/* Hero */}
      <section className="flex flex-col items-center justify-center text-center px-4 pt-24 pb-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-4xl"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium mb-6"
            style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)', color: '#a5b4fc' }}>
            <Zap className="w-3 h-3" /> Production-grade URL shortener
          </div>
          <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight">
            Short links that{' '}
            <span className="gradient-text">mean business</span>
          </h1>
          <p className="text-lg text-slate-400 mb-8 max-w-2xl mx-auto">
            Create powerful short URLs with advanced analytics, custom domains, password protection,
            and QR codes. Built for teams and enterprises.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/register" className="btn-primary text-base px-8 py-3">
              Start for free <ArrowRight className="inline w-4 h-4 ml-2" />
            </Link>
            <Link href="/login" className="btn-secondary text-base px-8 py-3">
              Sign in
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Demo URL bar */}
      <section className="px-4 pb-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="max-w-2xl mx-auto card text-sm"
        >
          <div className="flex items-center gap-3">
            <div className="flex gap-1.5">
              <div className="w-3 h-3 rounded-full bg-red-500/60" />
              <div className="w-3 h-3 rounded-full bg-yellow-500/60" />
              <div className="w-3 h-3 rounded-full bg-green-500/60" />
            </div>
            <div className="flex-1 flex items-center gap-3 rounded-lg px-4 py-2"
              style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}>
              <span className="text-slate-500">https://r.nflu.dev/</span>
              <span className="text-indigo-400 font-mono">xK7mP2qN</span>
              <span className="ml-auto text-emerald-400 text-xs">→ 301 Redirect</span>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Download CTA */}
      <section className="px-4 pb-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="max-w-3xl mx-auto card glass text-center"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium mb-4"
            style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)', color: '#a5b4fc' }}>
            <Download className="w-3 h-3" /> Native App
          </div>
          <h2 className="text-2xl font-bold mb-2">
            Masaüstünde kullan
          </h2>
          <p className="text-slate-400 text-sm mb-6 max-w-md mx-auto">
            Windows, macOS, Linux ve Android için native uygulama. Dashboard'una her yerden hızlı eriş.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 mb-6">
            {[
              { icon: Monitor, label: 'Windows' },
              { icon: Apple, label: 'macOS' },
              { icon: Terminal, label: 'Linux' },
              { icon: Smartphone, label: 'Android' },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-1.5 text-xs text-slate-400 px-3 py-1.5 rounded-lg"
                style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
                <Icon className="w-3.5 h-3.5" />
                {label}
              </div>
            ))}
          </div>
          <Link href="/download" className="btn-primary inline-flex items-center gap-2">
            <Download className="w-4 h-4" />
            Uygulamayı İndir
            <ArrowRight className="w-4 h-4" />
          </Link>
        </motion.div>
      </section>

      {/* Features */}
      <section className="px-4 pb-24">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">
            Everything you need to{' '}
            <span className="gradient-text">scale your links</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * i }}
                className="card glass-hover"
              >
                <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3"
                  style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.2)' }}>
                  <f.icon className="w-5 h-5 text-indigo-400" />
                </div>
                <h3 className="font-semibold mb-1">{f.title}</h3>
                <p className="text-sm text-slate-400">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto px-6 py-6 border-t border-white/5 flex items-center justify-between text-sm text-slate-500">
        <span>© 2025 {APP_NAME}</span>
        <div className="flex gap-4">
          <Link href="/login" className="hover:text-slate-300 transition-colors">Login</Link>
          <Link href="/register" className="hover:text-slate-300 transition-colors">Register</Link>
        </div>
      </footer>
    </div>
  );
}
