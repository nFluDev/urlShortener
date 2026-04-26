import Image from 'next/image';
import { cn } from '@/lib/utils';

export function Logo({ className }: { className?: string }) {
  return (
    <Image
      src="/logo.svg"
      alt="nFlu.dev"
      width={140}
      height={32}
      className={cn('h-7 w-auto', className)}
      priority
      unoptimized
    />
  );
}
