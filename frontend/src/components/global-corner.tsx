'use client';

import { useQuery } from '@tanstack/react-query';
import { usePathname } from 'next/navigation';
import { Heart } from 'lucide-react';
import { ThemeToggle } from './theme-toggle';
import { configApi } from '@/lib/api';

export function GlobalCorner() {
  const pathname = usePathname();
  const { data: donateUrl = null } = useQuery({
    queryKey: ['public-config'],
    queryFn: () =>
      configApi.public().then((r) => {
        const { patreonUrl, donationUrl } = r.data.data;
        return (patreonUrl || donationUrl) ?? null;
      }),
    staleTime: 60_000,
    retry: 2,
    retryDelay: 3000,
  });

  return (
    <div className="fixed top-4 right-4 z-[200] flex items-center gap-2">
      {donateUrl && (
        <a
          href={donateUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all hover:opacity-90"
          style={{
            color: '#ec4899',
            background: 'rgba(236,72,153,0.12)',
            border: '1px solid rgba(236,72,153,0.25)',
            backdropFilter: 'blur(8px)',
          }}
          title="Support us"
        >
          <Heart className="w-3.5 h-3.5 fill-current" />
          <span className="hidden sm:inline">Support</span>
        </a>
      )}
      {pathname !== '/' && <ThemeToggle />}
    </div>
  );
}
