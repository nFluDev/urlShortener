import type { Metadata } from 'next';
import localFont from 'next/font/local';
import Script from 'next/script';
import './globals.css';
import { Providers } from './providers';

const inter = localFont({
  src: '../fonts/inter-var.woff2',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'nFlu.dev — Free URL Shortener with Analytics',
    template: '%s | nFlu.dev',
  },
  description: 'Free URL shortener with real-time analytics, custom domains, password protection, and QR codes. Shorten links instantly — no account required.',
  keywords: ['url shortener', 'link shortener', 'custom domain', 'link analytics', 'qr code generator', 'short link'],
  authors: [{ name: 'nFlu.dev' }],
  metadataBase: new URL('https://r.nflu.dev'),
  openGraph: {
    type: 'website',
    url: 'https://r.nflu.dev',
    title: 'nFlu.dev — Free URL Shortener with Analytics',
    description: 'Shorten URLs, track clicks, use custom domains, and generate QR codes. Free forever.',
    siteName: 'nFlu.dev',
  },
  twitter: {
    card: 'summary',
    title: 'nFlu.dev — Free URL Shortener',
    description: 'Shorten URLs, track clicks, use custom domains. Free forever.',
  },
  robots: { index: true, follow: true },
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon.png', type: 'image/png', sizes: '64x64' },
    ],
    shortcut: '/favicon.png',
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
  },
};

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
