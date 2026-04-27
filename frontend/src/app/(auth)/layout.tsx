import Link from 'next/link';
import { ThemeToggle } from '@/components/theme-toggle';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4">
      <div className="fixed top-4 right-4 z-50">
        <ThemeToggle />
      </div>
      <div className="mb-8">
        <Link href="/" className="text-2xl font-bold gradient-text">nFlu.dev</Link>
      </div>
      <div className="w-full max-w-md">
        {children}
      </div>
    </div>
  );
}
