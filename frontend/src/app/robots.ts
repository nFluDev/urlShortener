import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: ['/dashboard', '/links', '/analytics', '/domains', '/settings', '/admin'] },
    ],
    sitemap: 'https://r.nflu.dev/sitemap.xml',
  };
}
