import { CONFIG } from '@/lib/config';

export default function robots() {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || CONFIG.SITE_URL;

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/superadmin/'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
