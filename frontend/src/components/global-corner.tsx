'use client';

import { useQuery } from '@tanstack/react-query';
import { usePathname } from 'next/navigation';
import { Heart, ChevronDown, ExternalLink } from 'lucide-react';
import { ThemeToggle } from './theme-toggle';
import { configApi } from '@/lib/api';
import { useRef, useState, useEffect } from 'react';

function getDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

const buttonStyle = {
  color: '#ec4899',
  background: 'rgba(236,72,153,0.12)',
  border: '1px solid rgba(236,72,153,0.25)',
  backdropFilter: 'blur(8px)',
};

export function GlobalCorner() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const { data: donateLinks = [] } = useQuery<string[]>({
    queryKey: ['public-config'],
    queryFn: () =>
      configApi.public().then((r) => {
        const links = r.data.data.donateLinks;
        return Array.isArray(links) ? links : [];
      }),
    staleTime: 0,
    retry: 2,
    retryDelay: 3000,
  });

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  return (
    <div className="fixed top-4 right-4 z-[200] flex items-center gap-2">
      {/* Donate buttons: dashboard only, lg+ only — hidden on homepage and smaller screens */}
      {pathname !== '/' && donateLinks.length === 1 && (
        <a
          href={donateLinks[0]}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden lg:flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all hover:opacity-90"
          style={buttonStyle}
          title="Support us"
        >
          <Heart className="w-3.5 h-3.5 fill-current" />
          <span>Support</span>
        </a>
      )}

      {pathname !== '/' && donateLinks.length >= 2 && (
        <div className="relative hidden lg:block" ref={dropdownRef}>
          <button
            onClick={() => setOpen((v) => !v)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all hover:opacity-90"
            style={buttonStyle}
            title="Support us"
          >
            <Heart className="w-3.5 h-3.5 fill-current" />
            <span>Support</span>
            <ChevronDown className="w-3 h-3" />
          </button>

          {open && (
            <div
              className="absolute right-0 mt-1 min-w-[160px] rounded-xl shadow-lg overflow-hidden z-10"
              style={{
                background: 'var(--glass-bg)',
                border: '1px solid var(--glass-border)',
                backdropFilter: 'blur(12px)',
              }}
            >
              {donateLinks.map((url, i) => (
                <a
                  key={i}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 px-3 py-2.5 text-xs hover:bg-white/5 transition-colors"
                  style={{ color: '#ec4899' }}
                  onClick={() => setOpen(false)}
                >
                  <span>{getDomain(url)}</span>
                  <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ThemeToggle: only on homepage — dashboard uses sidebar's toggle */}
      {pathname === '/' && <ThemeToggle />}
    </div>
  );
}
