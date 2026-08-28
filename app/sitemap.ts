import { MetadataRoute } from 'next';
import { prisma } from '@/lib/prisma';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://edebiharitam.com';

  // Statik sayfalar
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: new Date(), changeFrequency: 'daily', priority: 1.0 },
    { url: `${baseUrl}/sanatcilar`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/eserler`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/harita`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/harita/rotalar`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/koleksiyonlar`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/koleksiyonlar/kesfet`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/topluluk`, lastModified: new Date(), changeFrequency: 'always', priority: 0.8 },
    { url: `${baseUrl}/topluluk/kutuphane`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.8 },
    { url: `${baseUrl}/topluluk/kulupler`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.8 },
    { url: `${baseUrl}/topluluk/etkinlikler`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.7 },
    { url: `${baseUrl}/haberler`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.8 },
    { url: `${baseUrl}/guncellemeler`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.7 },
    { url: `${baseUrl}/kullanicilar`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.6 },
    { url: `${baseUrl}/kullanicilar/skor-tablosu`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.7 },
    { url: `${baseUrl}/quiz`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.7 },
    { url: `${baseUrl}/edebi-asistan`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.7 },
    { url: `${baseUrl}/karsilastir`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.6 },
    { url: `${baseUrl}/hakkimizda`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/vizyonumuz`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/misyonumuz`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/gizlilik-politikasi`, lastModified: new Date(), changeFrequency: 'yearly', priority: 0.3 },
    { url: `${baseUrl}/iletisim`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.4 },
  ];

  try {
    const [artists, books, routes, collections, clubs, news, updates] = await Promise.all([
      prisma.artist.findMany({ where: { isPublished: true }, select: { id: true, updatedAt: true } }),
      prisma.book.findMany({ where: { isPublished: true }, select: { id: true, updatedAt: true } }),
      prisma.route.findMany({ select: { id: true, updatedAt: true } }),
      prisma.collection.findMany({ select: { id: true, updatedAt: true } }),
      prisma.club.findMany({ where: { isActive: true }, select: { id: true, slug: true, updatedAt: true } }),
      prisma.news.findMany({ where: { isPublished: true }, select: { slug: true, updatedAt: true } }),
      prisma.siteUpdate.findMany({ where: { isPublished: true }, select: { slug: true, updatedAt: true } }),
    ]);

    const artistRoutes: MetadataRoute.Sitemap = artists.map((a) => ({
      url: `${baseUrl}/sanatci/${a.id}`,
      lastModified: a.updatedAt,
      changeFrequency: 'weekly',
      priority: 0.9,
    }));

    const bookRoutes: MetadataRoute.Sitemap = books.map((b) => ({
      url: `${baseUrl}/eser/${b.id}`,
      lastModified: b.updatedAt,
      changeFrequency: 'weekly',
      priority: 0.9,
    }));

    const routeRoutes: MetadataRoute.Sitemap = routes.map((r) => ({
      url: `${baseUrl}/harita/rotalar/${r.id}`,
      lastModified: r.updatedAt,
      changeFrequency: 'weekly',
      priority: 0.8,
    }));

    const collectionRoutes: MetadataRoute.Sitemap = collections.map((c) => ({
      url: `${baseUrl}/koleksiyonlar/${c.id}`,
      lastModified: c.updatedAt,
      changeFrequency: 'weekly',
      priority: 0.8,
    }));

    const clubRoutes: MetadataRoute.Sitemap = clubs.map((cl) => ({
      url: `${baseUrl}/topluluk/kuluplerim/${cl.slug || cl.id}`,
      lastModified: cl.updatedAt,
      changeFrequency: 'weekly',
      priority: 0.7,
    }));

    const newsRoutes: MetadataRoute.Sitemap = news.map((n) => ({
      url: `${baseUrl}/haberler/${n.slug}`,
      lastModified: n.updatedAt,
      changeFrequency: 'weekly',
      priority: 0.8,
    }));

    const updateRoutes: MetadataRoute.Sitemap = updates.map((u) => ({
      url: `${baseUrl}/guncellemeler/${u.slug}`,
      lastModified: u.updatedAt,
      changeFrequency: 'monthly',
      priority: 0.6,
    }));

    return [
      ...staticRoutes,
      ...artistRoutes,
      ...bookRoutes,
      ...routeRoutes,
      ...collectionRoutes,
      ...clubRoutes,
      ...newsRoutes,
      ...updateRoutes,
    ];
  } catch (error) {
    console.error("Error generating dynamic sitemap:", error);
    return staticRoutes;
  }
}
