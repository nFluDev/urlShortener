import type { Metadata } from 'next';
import localFont from 'next/font/local';
import Script from 'next/script';
import './globals.css';
import { Providers } from './providers';
import { APP_NAME, FAVICON_URL } from '@/lib/app-config';

const inter = localFont({
  src: '../fonts/inter-var.woff2',
  display: 'swap',
});

export function generateMetadata(): Metadata {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://r.nflu.dev';

  const icons: Metadata['icons'] = FAVICON_URL
    ? { icon: FAVICON_URL, shortcut: FAVICON_URL, apple: FAVICON_URL }
    : {
        icon: [
          { url: '/favicon.svg', type: 'image/svg+xml' },
          { url: '/favicon.png', type: 'image/png', sizes: '64x64' },
        ],
        shortcut: '/favicon.png',
        apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
      };

  return {
    title: {
      default: `${APP_NAME} — Free URL Shortener with Analytics`,
      template: `%s | ${APP_NAME}`,
    },
    description: 'Free URL shortener with real-time analytics, custom domains, password protection, and QR codes. Shorten links instantly — no account required.',
    keywords: ['url shortener', 'link shortener', 'custom domain', 'link analytics', 'qr code generator', 'short link'],
    authors: [{ name: APP_NAME }],
    metadataBase: new URL(appUrl),
    openGraph: {
      type: 'website',
      url: appUrl,
      title: `${APP_NAME} — Free URL Shortener with Analytics`,
      description: 'Shorten URLs, track clicks, use custom domains, and generate QR codes. Free forever.',
      siteName: APP_NAME,
    },
    twitter: {
      card: 'summary',
      title: `${APP_NAME} — Free URL Shortener`,
      description: 'Shorten URLs, track clicks, use custom domains. Free forever.',
    },
    robots: { index: true, follow: true },
    icons,
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <Providers>{children}</Providers>
        {process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && (
          <Script
            src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
            strategy="lazyOnload"
          />
        )}
      </body>
    </html>
  );
}
