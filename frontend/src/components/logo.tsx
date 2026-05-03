import { cn } from '@/lib/utils';
import { APP_NAME } from '@/lib/app-config';

export function Logo({ className, iconOnly }: { className?: string; iconOnly?: boolean }) {
  return (
    <div className={cn('flex items-center gap-2.5 select-none', className)}>
      <svg width="30" height="30" viewBox="0 0 30 30" fill="none" xmlns="http://www.w3.org/2000/svg" className="flex-shrink-0">
        <defs>
          <linearGradient id="logoG" x1="0" y1="0" x2="30" y2="30" gradientUnits="userSpaceOnUse">
            <stop stopColor="#6366f1"/>
            <stop offset="1" stopColor="#a855f7"/>
          </linearGradient>
        </defs>
        <rect x="1" y="3" width="18" height="11" rx="5.5" stroke="url(#logoG)" strokeWidth="2.3" fill="none"/>
        <rect x="11" y="16" width="18" height="11" rx="5.5" stroke="url(#logoG)" strokeWidth="2.3" fill="none"/>
      </svg>
      {!iconOnly && (
        <span
          className="font-bold text-[17px] leading-none tracking-tight"
          style={{
            background: 'linear-gradient(135deg, #6366f1, #a855f7)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          }}
        >
          {APP_NAME}
        </span>
      )}
    </div>
  );
}
