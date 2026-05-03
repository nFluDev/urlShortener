import Link from 'next/link';
import { APP_NAME } from '@/lib/app-config';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4">
      <div className="mb-8">
        <Link href="/" className="text-2xl font-bold gradient-text">{APP_NAME}</Link>
      </div>
      <div className="w-full max-w-md">
        {children}
      </div>
    </div>
  );
}
