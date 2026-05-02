'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Logo } from '@/components/logo';
import {
  LayoutDashboard,
  Link2,
  BarChart2,
  Globe,
  Code2,
  Shield,
  LogOut,
  Settings,
  ChevronLeft,
  ChevronRight,
  X,
  Heart,
  ExternalLink,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth-store';
import { authApi, configApi } from '@/lib/api';
import { toast } from 'sonner';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

const navItems = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/links', icon: Link2, label: 'Links' },
  { href: '/analytics', icon: BarChart2, label: 'Analytics' },
  { href: '/domains', icon: Globe, label: 'Domains' },
  { href: '/developer-settings', icon: Code2, label: 'Developer' },
];

function getDomain(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return url; }
}

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  onCloseMobile?: () => void;
  isMobile?: boolean;
}

export function Sidebar({ collapsed, onToggleCollapse, onCloseMobile, isMobile }: SidebarProps) {
  const pathname = usePathname();
  const { user, logout, isAdmin } = useAuthStore();
  const router = useRouter();
  const [donateOpen, setDonateOpen] = useState(false);

  const { data: donateLinks = [] } = useQuery<string[]>({
    queryKey: ['public-config'],
    queryFn: () => configApi.public().then((r) => {
      const links = r.data.data.donateLinks;
      return Array.isArray(links) ? links : [];
    }),
    staleTime: 60_000,
  });

  const handleLogout = async () => {
    await authApi.logout();
    logout();
    router.push('/login');
    toast.success('Logged out');
  };

  const initials = (user?.displayName || user?.username || 'U')[0].toUpperCase();
  const isCollapsed = collapsed && !isMobile;

  return (
    <aside
      className="h-full flex flex-col relative overflow-hidden"
      style={{
        width: isCollapsed ? 64 : 240,
        minWidth: isCollapsed ? 64 : 240,
        background: 'var(--bg-sidebar)',
        borderRight: '1px solid var(--divider)',
        transition: 'width 0.2s ease, min-width 0.2s ease',
      }}
    >
      {/* Logo */}
      <div
        className={cn('flex items-center', isCollapsed ? 'justify-center p-4' : 'p-5')}
        style={{ borderBottom: '1px solid var(--divider)' }}
      >
        {isCollapsed ? (
          <Link href="/dashboard" title="Dashboard">
            <Logo iconOnly />
          </Link>
        ) : (
          <div className="flex items-center justify-between w-full">
            <Link href="/dashboard">
              <Logo />
            </Link>
            {isMobile && (
              <button
                onClick={onCloseMobile}
                className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
                style={{ color: 'var(--text-secondary)' }}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 min-h-0 p-2 space-y-0.5 overflow-y-auto overflow-x-hidden">
        {navItems.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== '/dashboard' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={isMobile ? onCloseMobile : undefined}
              title={isCollapsed ? item.label : undefined}
              className={cn(
                'flex items-center rounded-xl text-sm font-medium transition-all',
                isCollapsed ? 'justify-center px-0 py-2.5 mx-1' : 'gap-3 px-3 py-2.5',
                active ? '' : 'hover:bg-white/5',
              )}
              style={
                active
                  ? { background: 'rgba(99,102,241,0.12)', color: '#818cf8' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              <item.icon className="w-4 h-4 flex-shrink-0" />
              {!isCollapsed && (
                <>
                  <span className="flex-1">{item.label}</span>
                  {active && <ChevronRight className="w-3 h-3 opacity-60" />}
                </>
              )}
            </Link>
          );
        })}

        {isAdmin() && (
          <Link
            href="/admin"
            onClick={isMobile ? onCloseMobile : undefined}
            title={isCollapsed ? 'Admin' : undefined}
            className={cn(
              'flex items-center rounded-xl text-sm font-medium transition-all mt-2',
              isCollapsed ? 'justify-center px-0 py-2.5 mx-1' : 'gap-3 px-3 py-2.5',
              !pathname.startsWith('/admin') && 'hover:bg-amber-500/5',
            )}
            style={
              pathname.startsWith('/admin')
                ? { background: 'rgba(245,158,11,0.1)', color: '#f59e0b' }
                : { color: 'var(--text-secondary)' }
            }
          >
            <Shield className="w-4 h-4 flex-shrink-0" />
            {!isCollapsed && <span>Admin</span>}
          </Link>
        )}
      </nav>

      {/* Donate — above profile, all screen sizes */}
      {donateLinks.length > 0 && (
        isCollapsed ? (
          <div className="flex justify-center px-2 pb-1">
            <a
              href={donateLinks[0]}
              target="_blank"
              rel="noopener noreferrer"
              title="Support"
              className="p-2 rounded-xl transition-colors hover:bg-white/5"
              style={{ color: '#ec4899' }}
            >
              <Heart className="w-4 h-4 fill-current" />
            </a>
          </div>
        ) : (
          <div className="px-2 pb-1" style={{ borderTop: '1px solid var(--divider)' }}>
            {donateLinks.length === 1 ? (
              <a
                href={donateLinks[0]}
                target="_blank"
                rel="noopener noreferrer"
                onClick={isMobile ? onCloseMobile : undefined}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium w-full mt-2"
                style={{ color: '#ec4899', background: 'rgba(236,72,153,0.08)' }}
              >
                <Heart className="w-4 h-4 fill-current flex-shrink-0" />
                <span className="flex-1">Support</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-60" />
              </a>
            ) : (
              <div className="mt-2">
                <button
                  onClick={() => setDonateOpen((v) => !v)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium w-full"
                  style={{ color: '#ec4899', background: 'rgba(236,72,153,0.08)' }}
                >
                  <Heart className="w-4 h-4 fill-current flex-shrink-0" />
                  <span className="flex-1 text-left">Support</span>
                  <ChevronRight className={cn('w-3.5 h-3.5 opacity-60 transition-transform', donateOpen && 'rotate-90')} />
                </button>
                {donateOpen && (
                  <div className="mt-1 ml-3 space-y-0.5">
                    {donateLinks.map((url, i) => (
                      <a
                        key={i}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={isMobile ? onCloseMobile : undefined}
                        className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-xs"
                        style={{ color: '#f472b6' }}
                      >
                        <span>{getDomain(url)}</span>
                        <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )
      )}

      {/* User */}
      <div className="p-2" style={{ borderTop: donateLinks.length > 0 ? undefined : '1px solid var(--divider)' }}>
        {isCollapsed ? (
          <div className="flex flex-col items-center gap-2">
            <Link
              href="/profile"
              title="Profile"
              className="flex items-center justify-center p-1 rounded-xl hover:bg-white/5 transition-all"
            >
              <div
                className="w-8 h-8 rounded-full flex-shrink-0 overflow-hidden"
                style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
              >
                {user?.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt="avatar"
                    className="w-full h-full object-cover"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                ) : (
                  <span className="w-full h-full flex items-center justify-center text-sm font-bold text-white">
                    {initials}
                  </span>
                )}
              </div>
            </Link>
            <button
              onClick={handleLogout}
              title="Log out"
              className="p-2 rounded-xl transition-colors hover:bg-white/5"
              style={{ color: 'var(--text-secondary)' }}
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Link
              href="/profile"
              onClick={isMobile ? onCloseMobile : undefined}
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
                  <img
                    src={user.avatarUrl}
                    alt="avatar"
                    className="w-full h-full object-cover"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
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
              onClick={handleLogout}
              className="p-2 rounded-xl transition-colors flex-shrink-0 hover:bg-white/5"
              style={{ color: 'var(--text-secondary)' }}
              title="Log out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Desktop collapse toggle */}
      {!isMobile && (
        <button
          onClick={onToggleCollapse}
          className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center z-10 transition-all hover:scale-110"
          style={{
            background: 'var(--bg-sidebar)',
            border: '1px solid var(--divider)',
            color: 'var(--text-secondary)',
          }}
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
        </button>
      )}
    </aside>
  );
}
