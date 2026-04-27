'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Logo } from '@/components/logo';
import {
  LayoutDashboard,
  Link2,
  BarChart2,
  Globe,
  Code2,
  Shield,
  LogOut,
  ChevronRight,
  Settings,
  Sun,
  Moon,
  Heart,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth-store';
import { authApi, configApi } from '@/lib/api';
import { toast } from 'sonner';
import { useTheme } from 'next-themes';

const navItems = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/links', icon: Link2, label: 'Links' },
  { href: '/analytics', icon: BarChart2, label: 'Analytics' },
  { href: '/domains', icon: Globe, label: 'Domains' },
  { href: '/developer-settings', icon: Code2, label: 'Developer Settings' },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user, logout, isAdmin } = useAuthStore();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [donateUrl, setDonateUrl] = useState<string | null>(null);

  useEffect(() => {
    configApi.public().then((r) => {
      const { patreonUrl, donationUrl } = r.data.data;
      setDonateUrl(patreonUrl || donationUrl || null);
    }).catch(() => {});
  }, []);

  const handleLogout = async () => {
    await authApi.logout();
    logout();
    router.push('/login');
    toast.success('Logged out');
  };

  const initials = (user?.displayName || user?.username || 'U')[0].toUpperCase();

  return (
    <aside
      className="h-screen w-60 flex flex-col"
      style={{
        background: 'var(--bg-sidebar)',
        borderRight: '1px solid var(--divider)',
      }}
    >
      {/* Logo */}
      <div className="p-5" style={{ borderBottom: '1px solid var(--divider)' }}>
        <Link href="/dashboard">
          <Logo />
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== '/dashboard' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all',
                active ? '' : 'hover:bg-white/5',
              )}
              style={
                active
                  ? { background: 'rgba(99,102,241,0.12)', color: '#818cf8' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              <item.icon className="w-4 h-4 flex-shrink-0" />
              <span style={active ? {} : { color: 'inherit' }}>{item.label}</span>
              {active && <ChevronRight className="w-3 h-3 ml-auto opacity-60" />}
            </Link>
          );
        })}

        {isAdmin() && (
          <Link
            href="/admin"
            className={cn(
              'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all mt-2',
              !pathname.startsWith('/admin') && 'hover:bg-amber-500/5',
            )}
            style={
              pathname.startsWith('/admin')
                ? { background: 'rgba(245,158,11,0.1)', color: '#f59e0b' }
                : { color: 'var(--text-secondary)' }
            }
          >
            <Shield className="w-4 h-4 flex-shrink-0" />
            <span>Admin</span>
          </Link>
        )}

        {donateUrl && (
          <a
            href={donateUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all mt-2"
            style={{ color: '#ec4899', background: 'rgba(236,72,153,0.08)' }}
          >
            <Heart className="w-4 h-4 flex-shrink-0" />
            <span>Support Us</span>
          </a>
        )}
      </nav>

      {/* User + Theme toggle */}
      <div className="p-3" style={{ borderTop: '1px solid var(--divider)' }}>
        <div className="flex items-center gap-2">
          <Link
            href="/profile"
            className={cn(
              'flex-1 flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all min-w-0',
              pathname !== '/profile' && 'hover:bg-white/5',
            )}
            style={
              pathname === '/profile'
                ? { background: 'rgba(99,102,241,0.12)', color: '#818cf8' }
                : { color: 'var(--text-secondary)' }
            }
          >
            <div
              className="w-8 h-8 rounded-full flex-shrink-0 overflow-hidden"
              style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
            >
              {user?.avatarUrl ? (
                <img src={user.avatarUrl} alt="avatar" className="w-full h-full object-cover" />
              ) : (
                <span className="w-full h-full flex items-center justify-center text-sm font-bold text-white">
                  {initials}
                </span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                {user?.displayName || user?.username}
              </p>
              <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                @{user?.username}
              </p>
            </div>
            <Settings className="w-3.5 h-3.5 flex-shrink-0 opacity-40" />
          </Link>

          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="p-2 rounded-xl transition-colors flex-shrink-0 hover:bg-white/5"
            style={{ color: 'var(--text-secondary)' }}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            onClick={handleLogout}
            className="p-2 rounded-xl transition-colors flex-shrink-0 hover:bg-white/5"
            style={{ color: 'var(--text-secondary)' }}
            title="Log out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
