import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import {
  getUserPersonalizedRecommendations,
  getPopularRecommendations,
  getSimilarItemRecommendations,
} from '@/lib/recommendation-engine';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '8', 10);
    const type = searchParams.get('type') || 'all';
    const itemId = searchParams.get('itemId');
    const itemType = searchParams.get('itemType') as 'book' | 'artist' | null;

    // 1. If itemId & itemType are provided, return similar item recommendations (for item detail pages)
    if (itemId && itemType) {
      const similarItems = await getSimilarItemRecommendations(itemId, itemType, limit);
      return NextResponse.json({
        success: true,
        mode: 'similar',
        recommendations: similarItems,
      });
    }

    // 2. Check user session
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;

    // 3. For guest users -> Return popular/trending content
    if (!userId) {
      const popularItems = await getPopularRecommendations(limit, type);
      return NextResponse.json({
        success: true,
        mode: 'popular',
        isGuest: true,
        summary: {
          totalInteractions: 0,
          recommendations: popularItems,
        },
      });
    }

    // 4. For authenticated users -> Return AI personalized recommendations
    const summary = await getUserPersonalizedRecommendations(userId, limit, type);
    return NextResponse.json({
      success: true,
      mode: 'personalized',
      isGuest: false,
      summary,
    });
  } catch (error) {
    console.error('Error in /api/ai/recommendations API route:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Öneri verileri oluşturulurken bir hata oluştu.',
      },
      { status: 500 }
    );
  }
}
