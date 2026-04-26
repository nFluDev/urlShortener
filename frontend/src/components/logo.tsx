import { cn } from '@/lib/utils';

export function Logo({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-2.5 select-none', className)}>
      {/* Chain link icon */}
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" className="flex-shrink-0">
        <defs>
          <linearGradient id="logoGrad" x1="0" y1="0" x2="28" y2="28" gradientUnits="userSpaceOnUse">
            <stop stopColor="#6366f1"/>
            <stop offset="1" stopColor="#a855f7"/>
          </linearGradient>
        </defs>
        {/* Top link pill */}
        <rect x="1.5" y="2" width="18" height="11" rx="5.5" stroke="url(#logoGrad)" strokeWidth="2.2" fill="none"/>
        {/* Bottom link pill */}
        <rect x="8.5" y="15" width="18" height="11" rx="5.5" stroke="url(#logoGrad)" strokeWidth="2.2" fill="none"/>
        {/* Overlap mask */}
        <rect x="8.5" y="9.5" width="11" height="5.5" fill="var(--bg-primary)"/>
      </svg>

      {/* Text */}
      <span
        className="font-bold text-[17px] leading-none tracking-tight"
        style={{
          background: 'linear-gradient(135deg, #6366f1, #a855f7)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
        }}
      >
        nFlu.dev
      </span>
    </div>
  );
}
