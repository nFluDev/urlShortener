'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { ThemeProvider, useTheme } from 'next-themes';
import { useEffect, useState } from 'react';
import { useAuthStore } from '@/store/auth-store';
import { authApi } from '@/lib/api';
import { GlobalCorner } from '@/components/global-corner';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30000,
      retry: 1,
    },
  },
});

function AuthInitializer({ children }: { children: React.ReactNode }) {
  const { setUser } = useAuthStore();

  useEffect(() => {
    import('@/i18n').catch(() => {});
    authApi
      .me()
      .then((res) => setUser(res.data.data))
      .catch(() => setUser(null));
  }, []);

  return <>{children}</>;
}

function ThemedToaster() {
  const { resolvedTheme } = useTheme();
  const isLight = resolvedTheme === 'light';
  return (
    <Toaster
      position="bottom-right"
      theme={resolvedTheme as 'light' | 'dark'}
      toastOptions={{
        style: isLight
          ? {
              background: 'rgba(255,255,255,0.97)',
              border: '1px solid rgba(0,0,0,0.08)',
              color: '#111827',
              boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
            }
          : {
              background: 'rgba(15, 23, 42, 0.95)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: '#f1f5f9',
            },
      }}
    />
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => queryClient);

  return (
    <ThemeProvider attribute="data-theme" defaultTheme="dark" enableSystem={false} disableTransitionOnChange={false}>
      <QueryClientProvider client={client}>
        <AuthInitializer>
          {children}
          <GlobalCorner />
          <ThemedToaster />
        </AuthInitializer>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
