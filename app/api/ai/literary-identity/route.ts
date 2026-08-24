import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { OpenRouter } from '@openrouter/sdk';
import { LiteraryAnalyzer } from '@/lib/literary-analyzer';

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
      allBooks,
      allArtists,
    ] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, name: true },
      }),
      prisma.bookView.findMany({
        where: { userId },
        take: 100,
        orderBy: { viewedAt: 'desc' },
        include: {
          book: {
            include: {
              artist: {
                select: { id: true, name: true, content_tr: true, content_edb: true },
              },
            },
          },
        },
      }),
      prisma.artistView.findMany({
        where: { userId },
        take: 100,
        orderBy: { viewedAt: 'desc' },
        include: {
          artist: {
            select: { id: true, name: true, content_tr: true, content_edb: true },
          },
        },
      }),
      prisma.routeView.findMany({
        where: { userId },
        take: 50,
        orderBy: { viewedAt: 'desc' },
        include: {
          route: {
            include: {
              markers: {
                select: { id: true, title: true, description: true, category: true },
              },
            },
          },
        },
      }),
      prisma.collectionView.findMany({
        where: { userId },
        take: 50,
        orderBy: { viewedAt: 'desc' },
        include: {
          collection: {
            include: {
              artists: { select: { id: true, name: true } },
              books: { select: { id: true, name: true, book_type: true } },
            },
          },
        },
      }),
      prisma.route.findMany({
        where: { userId },
        include: {
          markers: {
            select: { id: true, title: true, description: true, category: true },
          },
        },
      }),
      prisma.collection.findMany({
        where: { userId },
        include: {
          artists: { select: { id: true, name: true } },
          books: { select: { id: true, name: true, book_type: true } },
        },
      }),
      prisma.book.findMany({
        where: { isPublished: true },
        take: 50,
        include: { artist: { select: { id: true, name: true } } },
        orderBy: { views: 'desc' },
      }),
      prisma.artist.findMany({
        where: { isPublished: true },
        take: 66,
        select: { id: true, name: true, image: true, views: true },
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
      createdRoutes.length +
      createdCollections.length;

    // Run the rich dynamic Literary Analyzer engine
    const analysis = LiteraryAnalyzer.analyze({
      userName: user.name || 'Kitapsever',
      bookViews,
      artistViews,
      collections: createdCollections,
      collectionViews,
      routes: createdRoutes,
      routeViews,
      allBooks,
      allArtists,
    });

    let {
      literaryType,
      favoriteGenre,
      favoriteEra,
      topMovement,
      focusArea,
      genreBreakdown,
      aiComment,
      unexploredSuggestions,
    } = analysis;

    // Optional OpenRouter AI Refinement (enhances commentary if available)
    if (process.env.OPENROUTER_API_KEY && analysis.dominantTraits.topArtists.length > 0) {
      try {
        const prompt = `Sen Edebi Haritam platformunun usta edebiyat analisti ve AI mentorusun.
Kullanıcı Adı: "${user.name || 'Okur'}"
Edebi Unvanı: "${literaryType}"
Favori Edebi Dönem: "${favoriteEra}"
Sanatçı Tipi / Akım: "${topMovement}"
En Sevdiği Tür: "${favoriteGenre}"
İlgi Alanı: "${focusArea}"
Sık İncelediği Sanatçılar: ${analysis.dominantTraits.topArtists.join(', ')}

GÖREVİN:
Kullanıcıya özel, 2 cümlelik son derece sıcak, derinlikli ve edebi bir değerlendirme yorumu (aiComment) yaz.
Cümlelerde kullanıcının sevdiği akıma, ustalara ve edebi dönemine samimi bir övgü yer alsın.

SADECE aşağıdaki JSON nesnesini döndür:
{
  "aiComment": "..."
}`;

        for (const model of FREE_CHAT_MODELS) {
          try {
            const completion = await Promise.race([
              openRouter.chat.send({
                chatGenerationParams: {
                  model,
                  messages: [{ role: 'user', content: prompt }],
                  temperature: 0.7,
                  maxTokens: 250,
                },
              }),
              new Promise<never>((_, reject) =>
                setTimeout(() => reject(new Error('Timeout')), 2500)
              ),
            ]);

            const resContent = (completion as any)?.choices?.[0]?.message?.content?.trim();
            if (resContent) {
              const jsonMatch = resContent.match(/\{[\s\S]*\}/);
              if (jsonMatch) {
                const parsed = JSON.parse(jsonMatch[0]);
                if (parsed.aiComment && parsed.aiComment.length > 20) {
                  aiComment = parsed.aiComment;
                  break;
                }
              }
            }
          } catch {
            continue;
          }
        }
      } catch {
        // Fallback to LiteraryAnalyzer's generated aiComment
      }
    }

    const data: LiteraryIdentityData = {
      literaryType,
      favoriteGenre,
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
        createdRoutesCount: createdRoutes.length,
        createdCollectionsCount: createdCollections.length,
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
