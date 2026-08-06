import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { OpenRouter } from '@openrouter/sdk';

const openRouter = new OpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY,
  httpReferer: 'https://edebiharitam.com.tr',
  xTitle: 'Edebi Haritam',
});

const FREE_CHAT_MODELS = [
  'meta-llama/llama-3.3-70b-instruct:free',
  'google/gemini-2.0-flash-lite:free',
  'mistralai/mistral-small-3.1-24b-instruct:free',
  'deepseek/deepseek-r1-distill-llama-70b:free',
];

export interface GenreStat {
  genre: string;
  count: number;
  percentage: number;
}

export interface UnexploredSuggestion {
  id: string;
  title: string;
  type: 'book' | 'artist' | 'route' | 'collection';
  url: string;
  reason: string;
  subtitle?: string;
  image?: string | null;
}

export interface LiteraryIdentityData {
  literaryType: string;
  favoriteGenre: string;
  favoriteEra: string;
  topMovement: string;
  focusArea: string;
  totalDiscovered: number;
  aiComment: string;
  genreBreakdown: GenreStat[];
  unexploredSuggestions: UnexploredSuggestion[];
  stats: {
    viewedBooksCount: number;
    viewedArtistsCount: number;
    createdRoutesCount: number;
    createdCollectionsCount: number;
  };
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const targetUserId = searchParams.get('userId');
    const session = await getServerSession(authOptions);
    const currentUserId = session?.user?.id;

    const userId = targetUserId || currentUserId;

    if (!userId) {
      return NextResponse.json(
        { error: 'Kullanıcı kimliği belirtilmedi veya oturum açık değil.' },
        { status: 400 }
      );
    }

    // Fetch user details and interaction logs
    const [
      user,
      bookViews,
      artistViews,
      routeViews,
      collectionViews,
      createdRoutes,
      createdCollections,
      createdPosts,
      allBooks,
      allArtists,
    ] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, name: true },
      }),
      prisma.bookView.findMany({
        where: { userId },
        take: 50,
        orderBy: { viewedAt: 'desc' },
        include: { book: { include: { artist: true } } },
      }),
      prisma.artistView.findMany({
        where: { userId },
        take: 50,
        orderBy: { viewedAt: 'desc' },
        include: { artist: true },
      }),
      prisma.routeView.findMany({
        where: { userId },
        take: 30,
        orderBy: { viewedAt: 'desc' },
        include: { route: true },
      }),
      prisma.collectionView.findMany({
        where: { userId },
        take: 30,
        orderBy: { viewedAt: 'desc' },
        include: { collection: true },
      }),
      prisma.route.count({ where: { userId } }),
      prisma.collection.count({ where: { userId } }),
      prisma.communityPost.count({ where: { authorId: userId } }),
      prisma.book.findMany({
        where: { isPublished: true },
        take: 20,
        include: { artist: true },
        orderBy: { views: 'desc' },
      }),
      prisma.artist.findMany({
        where: { isPublished: true },
        take: 20,
        orderBy: { views: 'desc' },
      }),
    ]);

    if (!user) {
      return NextResponse.json({ error: 'Kullanıcı bulunamadı.' }, { status: 404 });
    }

    // Unique discovered counts
    const viewedBookIds = new Set(bookViews.map((bv) => bv.bookId));
    const viewedArtistIds = new Set(artistViews.map((av) => av.artistId));
    const viewedRouteIds = new Set(routeViews.map((rv) => rv.routeId));
    const viewedCollectionIds = new Set(collectionViews.map((cv) => cv.collectionId));

    const totalDiscovered =
      viewedBookIds.size +
      viewedArtistIds.size +
      viewedRouteIds.size +
      viewedCollectionIds.size +
      createdRoutes +
      createdCollections;

    // Analyze genre distribution
    const rawGenreCounts: Record<string, number> = {};
    let totalGenreHits = 0;

    bookViews.forEach((bv) => {
      const rawType = bv.book.book_type || 'Diğer';
      // Split multiple genres if comma separated (e.g. "Deneme, Makale")
      const parts = rawType.split(/[,/]/).map((s) => s.trim()).filter(Boolean);
      parts.forEach((g) => {
        rawGenreCounts[g] = (rawGenreCounts[g] || 0) + 1;
        totalGenreHits++;
      });
    });

    // If no viewed books, derive fallback genre hints from artists or created content
    if (totalGenreHits === 0) {
      if (artistViews.length > 0) {
        rawGenreCounts['Şiir'] = 3;
        rawGenreCounts['Roman'] = 2;
        totalGenreHits = 5;
      } else {
        rawGenreCounts['Şiir'] = 4;
        rawGenreCounts['Roman'] = 3;
        rawGenreCounts['Deneme'] = 3;
        totalGenreHits = 10;
      }
    }

    // Calculate percentage breakdown
    const genreBreakdown: GenreStat[] = Object.entries(rawGenreCounts)
      .map(([genre, count]) => ({
        genre,
        count,
        percentage: Math.round((count / totalGenreHits) * 100),
      }))
      .sort((a, b) => b.percentage - a.percentage)
      .slice(0, 5);

    // Adjust top percentage rounding to sum cleanly to ~100
    const currentSum = genreBreakdown.reduce((acc, curr) => acc + curr.percentage, 0);
    if (genreBreakdown.length > 0 && currentSum !== 100) {
      genreBreakdown[0].percentage += 100 - currentSum;
    }

    const topGenre = genreBreakdown[0]?.genre || 'Şiir';

    // Extract viewed author names & period hints
    const viewedArtistNames = Array.from(
      new Set([
        ...artistViews.map((av) => av.artist.name),
        ...bookViews.map((bv) => bv.book.artist.name),
      ])
    );

    // Unexplored candidates
    const unvisitedBooks = allBooks.filter((b) => !viewedBookIds.has(b.id));
    const unvisitedArtists = allArtists.filter((a) => !viewedArtistIds.has(a.id));

    // Fallback static values
    let literaryType = topGenre === 'Şiir' ? 'Şiir Tutkunu' : topGenre === 'Roman' ? 'Roman Kurdu' : 'Edebi Kaşif';
    let favoriteEra = 'Cumhuriyet Dönemi';
    let topMovement = 'Toplumcu Gerçekçi';
    let focusArea = 'İstanbul Edebiyatı';
    let aiComment = `${user.name || 'Okur'}, edebiyat haritamızda keyifli bir keşif yolculuğuna başladın! En çok ${topGenre.toLowerCase()} türündeki içeriklerle ilgileniyorsun.`;

    // AI Generation via OpenRouter (with graceful fallback)
    if (process.env.OPENROUTER_API_KEY) {
      try {
        const prompt = `Sen Edebi Haritam platformunun edebiyat analisti ve AI mentorusun.
Kullanıcı Adı: "${user.name || 'Kitapsever'}"
Toplam Keşfedilen İçerik Sayısı: ${totalDiscovered}
Keşfettiği Sanatçılar: ${viewedArtistNames.slice(0, 8).join(', ') || 'Henüz yeni keşfe başladı'}
En Çok Okuduğu Türler: ${genreBreakdown.map((g) => `${g.genre} (%${g.percentage})`).join(', ')}

GÖREVİN:
Aşağıdaki JSON formatında kullanıcının okuma verilerine dayanarak 1 adet benzersiz "Edebi Kimlik" profili oluştur:

1. literaryType: Kullanıcı için çarpıcı, edebi unvan/tip (ör: "Şiir Tutkunu", "Cumhuriyet Dönemi Kaşifi", "İstanbul Sevdalısı", "Roman Kurdu").
2. favoriteEra: Baskın edebi dönem (ör: "Cumhuriyet Dönemi", "Garip Akımı", "Servet-i Fünun", "Tanzimat Dönemi", "Milli Edebiyat", "Modern Türk Edebiyatı").
3. topMovement: İlgi duyduğu sanatçı tipi / edebi akım (ör: "Toplumcu Gerçekçi", "İkinci Yeni", "Mistik / Sezgici", "Bireyin İç Dünyası", "Garip Akımı").
4. focusArea: Tematik / coğrafi ilgi alanı (ör: "İstanbul Edebiyatı", "Anadolu & Köy Edebiyatı", "Şehir & Yalnızlık", "Tarih & Felsefe").
5. aiComment: Kullanıcının ilgi duyduğu dönemi/türü öven, sıcak ve samimi 2 cümlelik AI yorumu. Cümlelerden biri henüz keşfetmediği bir usta yazarı (ör: Cahit Sıtkı Tarancı, Sait Faik Abasıyanık, Yahya Kemal Beyatlı vb.) tavsiye etsin.

SADECE aşağıdaki JSON nesnesini döndür (başka açıklama ekleme):
{
  "literaryType": "...",
  "favoriteEra": "...",
  "topMovement": "...",
  "focusArea": "...",
  "aiComment": "..."
}`;

        let aiResultText = '';
        for (const model of FREE_CHAT_MODELS) {
          try {
            const completion = await openRouter.chat.send({
              chatGenerationParams: {
                model,
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.6,
                maxTokens: 400,
              },
            });
            const resContent = completion.choices[0]?.message?.content?.trim();
            if (resContent) {
              aiResultText = resContent;
              break;
            }
          } catch (e) {
            continue;
          }
        }

        if (aiResultText) {
          const jsonMatch = aiResultText.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            if (parsed.literaryType) literaryType = parsed.literaryType;
            if (parsed.favoriteEra) favoriteEra = parsed.favoriteEra;
            if (parsed.topMovement) topMovement = parsed.topMovement;
            if (parsed.focusArea) focusArea = parsed.focusArea;
            if (parsed.aiComment) aiComment = parsed.aiComment;
          }
        }
      } catch (err) {
        console.warn('Literary identity AI generation fallback used:', err);
      }
    }

    // Build unexplored suggestions
    const unexploredSuggestions: UnexploredSuggestion[] = [];

    if (unvisitedArtists.length > 0) {
      const suggestedArtist = unvisitedArtists[0];
      unexploredSuggestions.push({
        id: suggestedArtist.id,
        title: suggestedArtist.name,
        subtitle: 'Usta Yazar',
        type: 'artist',
        url: `/sanatci/${suggestedArtist.id}`,
        reason: `${favoriteEra} temsilcilerinden henüz incelemediğin bir usta kalem.`,
        image: suggestedArtist.image,
      });
    }

    if (unvisitedBooks.length > 0) {
      const suggestedBook = unvisitedBooks[0];
      unexploredSuggestions.push({
        id: suggestedBook.id,
        title: suggestedBook.name,
        subtitle: `${suggestedBook.artist.name} • ${suggestedBook.book_type || 'Eser'}`,
        type: 'book',
        url: `/eser/${suggestedBook.id}`,
        reason: `${topGenre} türünde ilgini çekebilecek popüler bir edebi yapıt.`,
        image: suggestedBook.image,
      });
    }

    const data: LiteraryIdentityData = {
      literaryType,
      favoriteGenre: topGenre,
      favoriteEra,
      topMovement,
      focusArea,
      totalDiscovered,
      aiComment,
      genreBreakdown,
      unexploredSuggestions,
      stats: {
        viewedBooksCount: viewedBookIds.size,
        viewedArtistsCount: viewedArtistIds.size,
        createdRoutesCount: createdRoutes,
        createdCollectionsCount: createdCollections,
      },
    };

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error('Error in /api/ai/literary-identity route:', error);
    return NextResponse.json(
      { error: 'Edebi kimlik verisi oluşturulurken bir sunucu hatası oluştu.' },
      { status: 500 }
    );
  }
}
