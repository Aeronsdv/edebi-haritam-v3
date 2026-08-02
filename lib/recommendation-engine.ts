import { prisma } from '@/lib/prisma';
import { OpenRouter } from '@openrouter/sdk';

const openRouter = new OpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY,
  httpReferer: 'https://edebiharitam.com.tr',
  xTitle: 'Edebi Haritam',
});

const FREE_CHAT_MODELS = [
  'google/gemini-2.0-flash-lite:free',
  'meta-llama/llama-3.3-70b-instruct:free',
  'deepseek/deepseek-r1-distill-llama-70b:free',
  'mistralai/mistral-small-3.1-24b-instruct:free',
];

export interface RecommendedItem {
  id: string;
  type: 'book' | 'artist' | 'collection' | 'route';
  title: string;
  description: string;
  image: string | null;
  url: string;
  score: number;
  badgeReason: string;
  aiExplanation: string;
  metadata: {
    artistName?: string;
    bookType?: string;
    views?: number;
    markerCount?: number;
    authorName?: string;
  };
}

export interface UserRecommendationSummary {
  topGenre?: string;
  topArtist?: string;
  totalInteractions: number;
  recommendations: RecommendedItem[];
}

/**
 * Fetch Text Embedding from OpenRouter Embeddings API
 */
export async function getOpenRouterEmbedding(text: string): Promise<number[] | null> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) return null;

  try {
    const response = await fetch('https://openrouter.ai/api/v1/embeddings', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://edebiharitam.com.tr',
        'X-Title': 'Edebi Haritam',
      },
      body: JSON.stringify({
        model: 'nvidia/nemotron-3-embed-1b', // Free embedding model on OpenRouter
        input: text.slice(0, 1000),
      }),
    });

    if (!response.ok) {
      // Fallback try with openai/text-embedding-3-small if nemotron fails
      const fallbackResp = await fetch('https://openrouter.ai/api/v1/embeddings', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'openai/text-embedding-3-small',
          input: text.slice(0, 1000),
        }),
      });
      if (!fallbackResp.ok) return null;
      const data = await fallbackResp.json();
      return data?.data?.[0]?.embedding || null;
    }

    const data = await response.json();
    return data?.data?.[0]?.embedding || null;
  } catch (error) {
    console.warn('Embedding API call failed, falling back to heuristic similarity:', error);
    return null;
  }
}

/**
 * Cosine similarity between two numerical vectors
 */
export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Get popular recommendations for anonymous (guest) users
 */
export async function getPopularRecommendations(
  limit: number = 8,
  typeFilter: string = 'all'
): Promise<RecommendedItem[]> {
  const recommendations: RecommendedItem[] = [];

  try {
    // 1. Popular Books
    if (typeFilter === 'all' || typeFilter === 'books') {
      const books = await prisma.book.findMany({
        where: { isPublished: true },
        take: limit,
        orderBy: { views: 'desc' },
        include: { artist: { select: { name: true } } },
      });

      books.forEach((b) => {
        recommendations.push({
          id: b.id,
          type: 'book',
          title: b.name,
          description: b.content_summary || b.content_info || 'Detaylı edebi eser özeti ve incelemesi.',
          image: b.image,
          url: `/eser/${b.id}`,
          score: 1.0,
          badgeReason: 'Trend Edebi Eser',
          aiExplanation: `Bu eser, Edebi Haritam okurları tarafından en çok incelenen ve ilgi gören popüler ${b.book_type || 'edebi'} eserler arasında yer almaktadır.`,
          metadata: {
            artistName: b.artist.name,
            bookType: b.book_type || 'Eser',
            views: b.views,
          },
        });
      });
    }

    // 2. Popular Artists
    if (typeFilter === 'all' || typeFilter === 'artists') {
      const artists = await prisma.artist.findMany({
        where: { isPublished: true },
        take: limit,
        orderBy: { views: 'desc' },
      });

      artists.forEach((a) => {
        recommendations.push({
          id: a.id,
          type: 'artist',
          title: a.name,
          description: a.content_tr?.slice(0, 160) || 'Edebiyat dünyamızın usta kalemi.',
          image: a.image,
          url: `/sanatci/${a.id}`,
          score: 0.95,
          badgeReason: 'Çok Keşfedilen Yazar',
          aiExplanation: `${a.name}, edebiyat haritamızda en çok okunan ve yaşam izleri merak edilen usta sanatçılarımızdandır.`,
          metadata: {
            views: a.views,
          },
        });
      });
    }

    // 3. Popular Routes
    if (typeFilter === 'all' || typeFilter === 'routes') {
      const routes = await prisma.route.findMany({
        take: limit,
        orderBy: { views: 'desc' },
        include: { markers: { select: { id: true } } },
      });

      routes.forEach((r) => {
        recommendations.push({
          id: r.id,
          type: 'route',
          title: r.title,
          description: r.description || 'Şehrin sokaklarında edebi bir yolculuk rotası.',
          image: null,
          url: `/harita/rotalar/${r.id}`,
          score: 0.9,
          badgeReason: 'Öne Çıkan Rota',
          aiExplanation: `Bu edebi rota, ${r.markers.length} farklı tarihi durağı kapsayan ve kitapseverlerin ilgisini çeken popüler bir gezi rehberidir.`,
          metadata: {
            markerCount: r.markers.length,
            views: r.views,
          },
        });
      });
    }

    // 4. Popular Collections
    if (typeFilter === 'all' || typeFilter === 'collections') {
      const collections = await prisma.collection.findMany({
        take: limit,
        orderBy: { views: 'desc' },
        include: { user: { select: { name: true } } },
      });

      collections.forEach((c) => {
        recommendations.push({
          id: c.id,
          type: 'collection',
          title: c.title,
          description: c.description || 'Özel hazırlanmış edebi eser ve yazar koleksiyonu.',
          image: c.banner,
          url: `/koleksiyonlar/${c.id}`,
          score: 0.85,
          badgeReason: 'Popüler Koleksiyon',
          aiExplanation: `Topluluğumuz tarafından ilgiyle takip edilen ve özenle derlenmiş bir edebi koleksiyondur.`,
          metadata: {
            authorName: c.user?.name || 'Anonim',
            views: c.views,
          },
        });
      });
    }

    if (typeFilter === 'all') {
      const topBooks = recommendations.filter((c) => c.type === 'book').slice(0, 3);
      const topArtists = recommendations.filter((c) => c.type === 'artist').slice(0, 3);
      const topRoutes = recommendations.filter((c) => c.type === 'route').slice(0, 3);
      const topCollections = recommendations.filter((c) => c.type === 'collection').slice(0, 3);
      return [...topBooks, ...topArtists, ...topRoutes, ...topCollections];
    } else {
      const typeMap: Record<string, string> = {
        books: 'book',
        artists: 'artist',
        routes: 'route',
        collections: 'collection',
      };
      const targetType = typeMap[typeFilter] || typeFilter;
      return recommendations
        .filter((c) => c.type === targetType)
        .sort((a, b) => b.score - a.score || (b.metadata.views || 0) - (a.metadata.views || 0))
        .slice(0, 3);
    }
  } catch (error) {
    console.error('Error fetching popular recommendations:', error);
    return [];
  }
}

/**
 * Get personalized recommendations for a logged-in user based on BookView, ArtistView, CollectionView, RouteView
 */
export async function getUserPersonalizedRecommendations(
  userId: string,
  limit: number = 8,
  typeFilter: string = 'all'
): Promise<UserRecommendationSummary> {
  try {
    // Fetch User View Logs
    const [bookViews, artistViews, collectionViews, routeViews] = await Promise.all([
      prisma.bookView.findMany({
        where: { userId },
        take: 30,
        orderBy: { viewedAt: 'desc' },
        include: { book: { include: { artist: true } } },
      }),
      prisma.artistView.findMany({
        where: { userId },
        take: 30,
        orderBy: { viewedAt: 'desc' },
        include: { artist: true },
      }),
      prisma.collectionView.findMany({
        where: { userId },
        take: 20,
        orderBy: { viewedAt: 'desc' },
        include: { collection: true },
      }),
      prisma.routeView.findMany({
        where: { userId },
        take: 20,
        orderBy: { viewedAt: 'desc' },
        include: { route: true },
      }),
    ]);

    const totalInteractions =
      bookViews.length + artistViews.length + collectionViews.length + routeViews.length;

    // If user has no interaction history, return popular recommendations
    if (totalInteractions === 0) {
      const popular = await getPopularRecommendations(limit, typeFilter);
      return {
        totalInteractions: 0,
        recommendations: popular,
      };
    }

    // Analyze User Preference Profile
    const artistViewCounts: Record<string, { name: string; count: number }> = {};
    const genreCounts: Record<string, number> = {};
    const viewedBookIds = new Set(bookViews.map((bv) => bv.bookId));
    const viewedArtistIds = new Set(artistViews.map((av) => av.artistId));
    const viewedCollectionIds = new Set(collectionViews.map((cv) => cv.collectionId));
    const viewedRouteIds = new Set(routeViews.map((rv) => rv.routeId));

    bookViews.forEach((bv) => {
      const b = bv.book;
      if (b.artist) {
        artistViewCounts[b.artist.id] = {
          name: b.artist.name,
          count: (artistViewCounts[b.artist.id]?.count || 0) + 1,
        };
      }
      if (b.book_type) {
        genreCounts[b.book_type] = (genreCounts[b.book_type] || 0) + 1;
      }
    });

    artistViews.forEach((av) => {
      const a = av.artist;
      artistViewCounts[a.id] = {
        name: a.name,
        count: (artistViewCounts[a.id]?.count || 0) + 2, // artist view weighted more
      };
    });

    // Determine Top Artist & Top Genre
    let topArtistId = '';
    let topArtistName = '';
    let maxArtistCount = 0;
    Object.entries(artistViewCounts).forEach(([id, info]) => {
      if (info.count > maxArtistCount) {
        maxArtistCount = info.count;
        topArtistId = id;
        topArtistName = info.name;
      }
    });

    let topGenre = '';
    let maxGenreCount = 0;
    Object.entries(genreCounts).forEach(([genre, count]) => {
      if (count > maxGenreCount) {
        maxGenreCount = count;
        topGenre = genre;
      }
    });

    // Create User Vector text representation for OpenRouter Embedding
    const userTextProfile = `Kullanıcı edebi tercihleri: En çok okuduğu yazar: ${topArtistName || 'Bilinmiyor'}, İlgilendiği edebi türler: ${Object.keys(genreCounts).join(', ') || 'Şiir, Roman'}.`;
    const userEmbedding = await getOpenRouterEmbedding(userTextProfile);

    // Fetch Candidate Items to Recommend
    const candidates: RecommendedItem[] = [];

    // 1. Candidate Books
    if (typeFilter === 'all' || typeFilter === 'books') {
      const candidateBooks = await prisma.book.findMany({
        where: {
          isPublished: true,
        },
        take: 30,
        include: { artist: true },
        orderBy: { createdAt: 'desc' },
      });

      for (const b of candidateBooks) {
        let score = 0.5;
        let badgeReason = 'İlginizi Çekebilir';

        // Newly added content boost
        const ageInDays = (Date.now() - new Date(b.createdAt).getTime()) / (1000 * 60 * 60 * 24);
        if (ageInDays <= 7) {
          score += 0.35;
          badgeReason = 'Yeni Edebi İçerik';
        }

        // Same top artist weight
        if (topArtistId && b.artistId === topArtistId) {
          score += 0.4;
          badgeReason = `${topArtistName} Okuduğunuz İçin`;
        } else if (artistViewCounts[b.artistId]) {
          score += 0.25;
          badgeReason = `${b.artist.name} İncelediğiniz İçin`;
        }

        // Same genre weight
        if (topGenre && b.book_type === topGenre) {
          score += 0.3;
          if (badgeReason === 'İlginizi Çekebilir') {
            badgeReason = `${topGenre} Türü Tutkunuz İçin`;
          }
        }

        // Interacted item score preservation (prevent disappearance)
        if (viewedBookIds.has(b.id)) {
          score += 0.2;
        }

        // Vector similarity boost if embedding is available
        if (userEmbedding) {
          const itemText = `Kitap: ${b.name}. Yazar: ${b.artist.name}. Tür: ${b.book_type || ''}. Özet: ${b.content_summary || b.content_info || ''}`;
          const itemEmbedding = await getOpenRouterEmbedding(itemText);
          if (itemEmbedding) {
            const sim = cosineSimilarity(userEmbedding, itemEmbedding);
            score += sim * 0.3;
          }
        }

        candidates.push({
          id: b.id,
          type: 'book',
          title: b.name,
          description: b.content_summary || b.content_info || 'Detaylı edebi eser incelemesi.',
          image: b.image,
          url: `/eser/${b.id}`,
          score,
          badgeReason,
          aiExplanation: topArtistName
            ? `${topArtistName} ve ${topGenre || 'edebi'} türündeki eserleri sık incelediğiniz için ${b.artist.name}'ın bu eserini seveceğinizi düşünüyoruz.`
            : `Geçmiş edebi incelemeleriniz doğrultusunda tarzınıza en uygun yapıtlar arasındadır.`,
          metadata: {
            artistName: b.artist.name,
            bookType: b.book_type || 'Eser',
            views: b.views,
          },
        });
      }
    }

    // 2. Candidate Artists
    if (typeFilter === 'all' || typeFilter === 'artists') {
      const candidateArtists = await prisma.artist.findMany({
        where: {
          isPublished: true,
        },
        take: 20,
        orderBy: { createdAt: 'desc' },
      });

      for (const a of candidateArtists) {
        let score = 0.4;
        let badgeReason = 'Keşfedin';

        const ageInDays = (Date.now() - new Date(a.createdAt).getTime()) / (1000 * 60 * 60 * 24);
        if (ageInDays <= 7) {
          score += 0.35;
          badgeReason = 'Yeni Eklenen Yazar';
        }

        if (topArtistName && a.name === topArtistName) {
          score += 0.45;
          badgeReason = 'Favori Yazarınız';
        } else if (topArtistName) {
          score += 0.2;
          badgeReason = `${topGenre || 'Edebiyat'} İlginize Özel`;
        }

        if (viewedArtistIds.has(a.id)) {
          score += 0.2;
        }

        candidates.push({
          id: a.id,
          type: 'artist',
          title: a.name,
          description: a.content_tr?.slice(0, 160) || 'Usta edebi şahsiyet.',
          image: a.image,
          url: `/sanatci/${a.id}`,
          score,
          badgeReason,
          aiExplanation: `İncelediğiniz edebi akım ve yazarlarla benzer döneme veya üsluba sahip değerli bir usta kalem.`,
          metadata: {
            views: a.views,
          },
        });
      }
    }

    // 3. Candidate Routes
    if (typeFilter === 'all' || typeFilter === 'routes') {
      const candidateRoutes = await prisma.route.findMany({
        take: 15,
        orderBy: { createdAt: 'desc' },
        include: { markers: true },
      });

      for (const r of candidateRoutes) {
        let score = 0.6;
        let badgeReason = 'Edebi Rota Önerisi';

        const ageInDays = (Date.now() - new Date(r.createdAt).getTime()) / (1000 * 60 * 60 * 24);
        if (ageInDays <= 7) {
          score += 0.3;
          badgeReason = 'Yeni Rota';
        }

        if (viewedRouteIds.has(r.id)) {
          score += 0.15;
        }

        candidates.push({
          id: r.id,
          type: 'route',
          title: r.title,
          description: r.description || 'Şehirde edebi adımlarla keşif rotası.',
          image: null,
          url: `/harita/rotalar/${r.id}`,
          score,
          badgeReason,
          aiExplanation: `Sevdiğiniz yazarların geçtiği tarihi ve kültürel mekânları içeren özel gezilebilir edebi harita rotası.`,
          metadata: {
            markerCount: r.markers.length,
            views: r.views,
          },
        });
      }
    }

    // 4. Candidate Collections
    if (typeFilter === 'all' || typeFilter === 'collections') {
      const candidateCollections = await prisma.collection.findMany({
        take: 15,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { name: true } } },
      });

      for (const c of candidateCollections) {
        let score = 0.55;
        let badgeReason = 'Özel Koleksiyon';

        const ageInDays = (Date.now() - new Date(c.createdAt).getTime()) / (1000 * 60 * 60 * 24);
        if (ageInDays <= 7) {
          score += 0.3;
          badgeReason = 'Yeni Koleksiyon';
        }

        if (viewedCollectionIds.has(c.id)) {
          score += 0.15;
        }

        candidates.push({
          id: c.id,
          type: 'collection',
          title: c.title,
          description: c.description || 'Özel hazırlanmış edebi eser derlemesi.',
          image: c.banner,
          url: `/koleksiyonlar/${c.id}`,
          score,
          badgeReason,
          aiExplanation: `Okuma alışkanlıklarınıza ve takip ettiğiniz türlere hitap eden seçkin içerikler barındıran edebi koleksiyon.`,
          metadata: {
            authorName: c.user?.name || 'Anonim',
            views: c.views,
          },
        });
      }
    }

    let sortedCandidates: RecommendedItem[] = [];

    if (typeFilter === 'all') {
      const topBooks = candidates.filter((c) => c.type === 'book').sort((a, b) => b.score - a.score).slice(0, 3);
      const topArtists = candidates.filter((c) => c.type === 'artist').sort((a, b) => b.score - a.score).slice(0, 3);
      const topRoutes = candidates.filter((c) => c.type === 'route').sort((a, b) => b.score - a.score).slice(0, 3);
      const topCollections = candidates.filter((c) => c.type === 'collection').sort((a, b) => b.score - a.score).slice(0, 3);
      sortedCandidates = [...topBooks, ...topArtists, ...topRoutes, ...topCollections];
    } else {
      const typeMap: Record<string, string> = {
        books: 'book',
        artists: 'artist',
        routes: 'route',
        collections: 'collection',
      };
      const targetType = typeMap[typeFilter] || typeFilter;
      sortedCandidates = candidates
        .filter((c) => c.type === targetType)
        .sort((a, b) => b.score - a.score)
        .slice(0, 3);
    }

    // Optional LLM enhancement for top recommendation explanations if OpenRouter key exists
    if (process.env.OPENROUTER_API_KEY && sortedCandidates.length > 0) {
      try {
        await enhanceExplanationsWithLLM(topArtistName, topGenre, sortedCandidates.slice(0, 3));
      } catch (e) {
        console.warn('LLM explanation enhancement skipped:', e);
      }
    }

    return {
      topGenre: topGenre || undefined,
      topArtist: topArtistName || undefined,
      totalInteractions,
      recommendations: sortedCandidates,
    };
  } catch (error) {
    console.error('Error generating user personalized recommendations:', error);
    const fallbackPopular = await getPopularRecommendations(limit, typeFilter);
    return {
      totalInteractions: 0,
      recommendations: fallbackPopular,
    };
  }
}

/**
 * Get recommendations similar to a specific item (for item detail pages)
 */
export async function getSimilarItemRecommendations(
  itemId: string,
  itemType: 'book' | 'artist',
  limit: number = 4
): Promise<RecommendedItem[]> {
  const recommendations: RecommendedItem[] = [];

  try {
    if (itemType === 'book') {
      const currentBook = await prisma.book.findUnique({
        where: { id: itemId },
        include: { artist: true },
      });

      if (!currentBook) return [];

      // Find books by same artist
      const sameArtistBooks = await prisma.book.findMany({
        where: {
          artistId: currentBook.artistId,
          id: { not: currentBook.id },
          isPublished: true,
        },
        take: 2,
        include: { artist: true },
      });

      sameArtistBooks.forEach((b) => {
        recommendations.push({
          id: b.id,
          type: 'book',
          title: b.name,
          description: b.content_summary || b.content_info || 'Aynı yazarın diğer eseri.',
          image: b.image,
          url: `/eser/${b.id}`,
          score: 0.95,
          badgeReason: `${currentBook.artist.name} Eseri`,
          aiExplanation: `'${currentBook.name}' kitabını inceliyorsunuz. Aynı yazarın kaleminden çıkan bu değerli eser de benzer üslubu taşımaktadır.`,
          metadata: {
            artistName: b.artist.name,
            bookType: b.book_type || 'Eser',
            views: b.views,
          },
        });
      });

      // Find books of same genre
      if (currentBook.book_type) {
        const sameGenreBooks = await prisma.book.findMany({
          where: {
            book_type: currentBook.book_type,
            id: { notIn: [currentBook.id, ...sameArtistBooks.map((b) => b.id)] },
            isPublished: true,
          },
          take: limit - recommendations.length,
          include: { artist: true },
          orderBy: { views: 'desc' },
        });

        sameGenreBooks.forEach((b) => {
          recommendations.push({
            id: b.id,
            type: 'book',
            title: b.name,
            description: b.content_summary || b.content_info || 'Benzer türdeki eser.',
            image: b.image,
            url: `/eser/${b.id}`,
            score: 0.85,
            badgeReason: `Benzer Tür (${currentBook.book_type})`,
            aiExplanation: `'${currentBook.name}' ile aynı edebi türde (${currentBook.book_type}) kaleme alınmış ve okurlar tarafından beğeni toplayan bir yapıt.`,
            metadata: {
              artistName: b.artist.name,
              bookType: b.book_type || 'Eser',
              views: b.views,
            },
          });
        });
      }
    } else if (itemType === 'artist') {
      const currentArtist = await prisma.artist.findUnique({
        where: { id: itemId },
        include: { books: { where: { isPublished: true }, take: 4 } },
      });

      if (!currentArtist) return [];

      // Find other artists
      const otherArtists = await prisma.artist.findMany({
        where: {
          id: { not: currentArtist.id },
          isPublished: true,
        },
        take: limit,
        orderBy: { views: 'desc' },
      });

      otherArtists.forEach((a) => {
        recommendations.push({
          id: a.id,
          type: 'artist',
          title: a.name,
          description: a.content_tr?.slice(0, 150) || 'Edebi şahsiyet.',
          image: a.image,
          url: `/sanatci/${a.id}`,
          score: 0.88,
          badgeReason: 'İlgili Sanatçı',
          aiExplanation: `${currentArtist.name} edebiyatını merak eden okurlar için benzer dönem ve temalarda eserler vermiş önemli bir usta kalem.`,
          metadata: {
            views: a.views,
          },
        });
      });
    }

    return recommendations.slice(0, limit);
  } catch (error) {
    console.error('Error fetching similar item recommendations:', error);
    return [];
  }
}

/**
 * Helper to call OpenRouter LLM for custom Turkish explanation tuning
 */
async function enhanceExplanationsWithLLM(
  topArtist: string,
  topGenre: string,
  items: RecommendedItem[]
) {
  if (!items || items.length === 0) return;

  const prompt = `Sen Edebi Haritam platformunun AI öneri uzmanısın.
Kullanıcı Profili: En çok ilgilendiği yazar "${topArtist || 'Türk Edebiyatı'}", en çok okuduğu tür "${topGenre || 'Şiir ve Roman'}".

Aşağıdaki önerilen içerikler için kullanıcıya hitap eden 1 cümlelik samimi, edebi ve ikna edici Türkçe açıklama üret.

İçerikler:
${items.map((item, idx) => `${idx + 1}. [${item.type}] ${item.title} (Yazar/Tür: ${item.metadata.artistName || item.metadata.bookType || ''})`).join('\n')}

Yanıtını sadece aşağıdaki JSON formatında döndür (başka açıklama ekleme):
[
  { "id": "1", "explanation": "Açıklama 1" },
  { "id": "2", "explanation": "Açıklama 2" }
]`;

  try {
    const completion = await openRouter.chat.send({
      chatGenerationParams: {
        model: FREE_CHAT_MODELS[0],
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
      },
    });

    const content = completion.choices[0]?.message?.content;
    if (content) {
      const jsonMatch = content.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        parsed.forEach((p: { id: string; explanation: string }, idx: number) => {
          if (items[idx] && p.explanation) {
            items[idx].aiExplanation = p.explanation;
          }
        });
      }
    }
  } catch (e) {
    // Fail silently to preserve robust performance
  }
}
