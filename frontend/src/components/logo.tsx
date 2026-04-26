import { cn } from '@/lib/utils';

export function Logo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('h-7 w-auto', className)}
      aria-label="nFlu.dev"
    >
      <defs>
        <linearGradient id="logo-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#a855f7" />
        </linearGradient>
      </defs>
      {/* Chain link icon */}
      <rect x="1" y="9" width="14" height="8" rx="4" stroke="url(#logo-grad)" strokeWidth="2" />
      <rect x="9" y="15" width="14" height="8" rx="4" stroke="url(#logo-grad)" strokeWidth="2" />
      {/* Text */}
      <text x="28" y="22" fontFamily="Inter, system-ui, sans-serif" fontSize="14" fontWeight="700" fill="url(#logo-grad)">
        nFlu.dev
      </text>
    </svg>
  );
}
