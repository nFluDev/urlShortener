'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Link2,
  BarChart2,
  Globe,
  Settings,
  Shield,
  LogOut,
  ChevronRight,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth-store';
import { authApi } from '@/lib/api';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

const navItems = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/dashboard/links', icon: Link2, label: 'Links' },
  { href: '/dashboard/analytics', icon: BarChart2, label: 'Analytics' },
  { href: '/dashboard/domains', icon: Globe, label: 'Domains' },
  { href: '/dashboard/settings', icon: Settings, label: 'Settings' },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user, logout, isAdmin } = useAuthStore();
  const router = useRouter();

  const handleLogout = async () => {
    await authApi.logout();
    logout();
    router.push('/login');
    toast.success('Logged out');
  };

  return (
    <aside className="h-screen w-60 flex flex-col"
      style={{ background: 'rgba(10, 14, 26, 0.95)', borderRight: '1px solid rgba(255,255,255,0.06)' }}>
      {/* Logo */}
      <div className="p-5 border-b border-white/5">
        <Link href="/dashboard" className="text-xl font-bold gradient-text">nFlu.dev</Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const active = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all',
                active
                  ? 'text-white'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5',
              )}
              style={active ? { background: 'rgba(99,102,241,0.15)', color: '#a5b4fc' } : {}}
            >
              <item.icon className="w-4 h-4 flex-shrink-0" />
              <span>{item.label}</span>
              {active && <ChevronRight className="w-3 h-3 ml-auto opacity-60" />}
            </Link>
          );
        })}

        {isAdmin() && (
          <Link
            href="/admin"
            className={cn(
              'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all mt-2',
              pathname.startsWith('/admin')
                ? 'text-amber-300'
                : 'text-slate-400 hover:text-amber-300/80 hover:bg-amber-500/5',
            )}
            style={pathname.startsWith('/admin') ? { background: 'rgba(245, 158, 11, 0.1)' } : {}}
          >
            <Shield className="w-4 h-4 flex-shrink-0" />
            <span>Admin</span>
          </Link>
        )}
      </nav>

      {/* User */}
      <div className="p-3 border-t border-white/5">
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl glass-hover cursor-pointer">
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>
            {(user?.displayName || user?.username || 'U')[0].toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{user?.displayName || user?.username}</p>
            <p className="text-xs text-slate-500 truncate">@{user?.username}</p>
          </div>
          <button onClick={handleLogout} className="text-slate-500 hover:text-red-400 transition-colors p-1">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
