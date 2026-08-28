import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin/', '/api/', '/iletisim/mesajlarim/'],
      },
    ],
    sitemap: 'https://edebiharitam.com/sitemap.xml',
  };
}
