import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface SiteMapData {
  pages: {
    name: string;
    path: string;
    description: string;
    category: string;
  }[];
  stats: {
    artists: number;
    books: number;
    collections: number;
    users: number;
    routes: number;
    news: number;
  };
  recentContent: {
    artists: any[];
    books: any[];
    collections: any[];
    news: any[];
  };
}

export class SiteDataService {
  static async getSiteMapData(): Promise<SiteMapData> {
    try {
      // Temel istatistikleri al
      const [
        artistCount,
        bookCount,
        collectionCount,
        userCount,
        routeCount,
        newsCount
      ] = await Promise.all([
        prisma.artist.count({ where: { isPublished: true } }),
        prisma.book.count({ where: { isPublished: true } }),
        prisma.collection.count(),
        prisma.user.count(),
        prisma.route.count(),
        prisma.news.count({ where: { isPublished: true } })
      ]);

      // Son eklenen içerikleri al
      const [recentArtists, recentBooks, recentCollections, recentNews] = await Promise.all([
        prisma.artist.findMany({
          where: { isPublished: true },
          select: { id: true, name: true, createdAt: true },
          orderBy: { createdAt: 'desc' },
          take: 5
        }),
        prisma.book.findMany({
          where: { isPublished: true },
          select: { id: true, name: true, createdAt: true },
          orderBy: { createdAt: 'desc' },
          take: 5
        }),
        prisma.collection.findMany({
          select: { id: true, title: true, createdAt: true },
          orderBy: { createdAt: 'desc' },
          take: 5
        }),
        prisma.news.findMany({
          where: { isPublished: true },
          select: { id: true, title: true, createdAt: true },
          orderBy: { createdAt: 'desc' },
          take: 5
        })
      ]);

      const pages = [
        {
          name: "Ana Sayfa",
          path: "/",
          description: "Edebi Haritam ana sayfası, genel bakış ve öne çıkan içerikler",
          category: "Ana"
        },
        {
          name: "İnteraktif Harita",
          path: "/harita",
          description: "Sanatçıların yaşadığı yerler, eserlerinin geçtiği lokasyonlar",
          category: "Keşfet"
        },
        {
          name: "Sanatçılar",
          path: "/sanatcilar",
          description: "Türk edebiyatının önemli isimleri ve biyografileri",
          category: "Keşfet"
        },
        {
          name: "Eserler",
          path: "/eserler",
          description: "Klasik ve çağdaş Türk edebiyatı eserleri kataloğu",
          category: "Keşfet"
        },
        {
          name: "Koleksiyonlar",
          path: "/koleksiyonlar",
          description: "Kullanıcı oluşturduğu özel koleksiyonlar ve listeler",
          category: "Keşfet"
        },
        {
          name: "Rotalar",
          path: "/harita/rotalar",
          description: "Edebi geziler için özel planlı rotalar",
          category: "Keşfet"
        },
        {
          name: "Hakkımızda",
          path: "/hakkimizda",
          description: "Edebi Haritam projesi hakkında detaylı bilgi",
          category: "Kurumsal"
        },
        {
          name: "Misyonumuz",
          path: "/misyonumuz",
          description: "Proje misyonu ve hedefleri",
          category: "Kurumsal"
        },
        {
          name: "Vizyonumuz",
          path: "/vizyonumuz",
          description: "Gelecek vizyonu ve planları",
          category: "Kurumsal"
        },
        {
          name: "Haberler",
          path: "/haberler",
          description: "Edebiyat dünyasından haberler ve güncellemeler",
          category: "İçerik"
        },
        {
          name: "AI Asistan",
          path: "/edebi-asistan",
          description: "Yapay zeka destekli edebiyat asistanı",
          category: "Araçlar"
        },
        {
          name: "Gizlilik Politikası",
          path: "/gizlilik-politikasi",
          description: "Veri gizliliği ve kullanım koşulları",
          category: "Yasal"
        }
      ];

      return {
        pages,
        stats: {
          artists: artistCount,
          books: bookCount,
          collections: collectionCount,
          users: userCount,
          routes: routeCount,
          news: newsCount
        },
        recentContent: {
          artists: recentArtists,
          books: recentBooks,
          collections: recentCollections,
          news: recentNews
        }
      };
    } catch (error) {
      console.error('Error fetching site data:', error);
      // Fallback data
      return {
        pages: [],
        stats: {
          artists: 0,
          books: 0,
          collections: 0,
          users: 0,
          routes: 0,
          news: 0
        },
        recentContent: {
          artists: [],
          books: [],
          collections: [],
          news: []
        }
      };
    }
  }

  static async searchContent(query: string, limit: number = 10) {
    try {
      const searchTerm = `%${query.toLowerCase()}%`;
      
      const [artists, books, collections] = await Promise.all([
        prisma.artist.findMany({
          where: {
            AND: [
              { isPublished: true },
              {
                OR: [
                  { name: { contains: searchTerm } },
                  { content_tr: { contains: searchTerm } },
                  { content_edb: { contains: searchTerm } }
                ]
              }
            ]
          },
          select: { id: true, name: true, content_tr: true },
          take: limit
        }),
        prisma.book.findMany({
          where: {
            AND: [
              { isPublished: true },
              {
                OR: [
                  { name: { contains: searchTerm } },
                  { content: { contains: searchTerm } },
                  { content_summary: { contains: searchTerm } }
                ]
              }
            ]
          },
          select: { id: true, name: true, content_summary: true },
          take: limit
        }),
        prisma.collection.findMany({
          where: {
            OR: [
              { title: { contains: searchTerm } },
              { description: { contains: searchTerm } }
            ]
          },
          select: { id: true, title: true, description: true },
          take: limit
        })
      ]);

      return {
        artists,
        books,
        collections,
        total: artists.length + books.length + collections.length
      };
    } catch (error) {
      console.error('Error searching content:', error);
      return { artists: [], books: [], collections: [], total: 0 };
    }
  }

  static async getArtistsByLocation(location: string) {
    try {
      const artists = await prisma.artist.findMany({
        where: {
          AND: [
            { isPublished: true },
            {
              OR: [
                { content_tr: { contains: location } },
                { content_edb: { contains: location } }
              ]
            }
          ]
        },
        select: { 
          id: true, 
          name: true, 
          content_tr: true,
          books: {
            select: { id: true, name: true }
          }
        },
        take: 10
      });

      return artists;
    } catch (error) {
      console.error('Error fetching artists by location:', error);
      return [];
    }
  }

  static async getPopularContent() {
    try {
      const [popularArtists, popularBooks, popularCollections] = await Promise.all([
        prisma.artist.findMany({
          where: { isPublished: true },
          orderBy: { views: 'desc' },
          select: { id: true, name: true, views: true },
          take: 5
        }),
        prisma.book.findMany({
          where: { isPublished: true },
          orderBy: { views: 'desc' },
          select: { id: true, name: true, views: true },
          take: 5
        }),
        prisma.collection.findMany({
          orderBy: { views: 'desc' },
          select: { id: true, title: true, views: true },
          take: 5
        })
      ]);

      return {
        artists: popularArtists,
        books: popularBooks,
        collections: popularCollections
      };
    } catch (error) {
      console.error('Error fetching popular content:', error);
      return { artists: [], books: [], collections: [] };
    }
  }
}
