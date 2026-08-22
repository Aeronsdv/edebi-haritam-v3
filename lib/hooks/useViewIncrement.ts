'use client';

import { useState, useCallback } from 'react';
import { useAchievementToast } from './useAchievementToast';

type ViewType = 'artist' | 'book' | 'route' | 'collection' | 'quiz' | 'marker';

interface ViewResult {
  success: boolean;
  message?: string;
  alreadyCompleted?: boolean;
}

export function useViewIncrement() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { showAchievementToast } = useAchievementToast();

  const incrementView = useCallback(async (type: ViewType, id: string): Promise<ViewResult> => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/increment-view`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ type, id }),
      });

      const text = await response.text();
      let data: any = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = {};
      }
      
      if (response.ok) {
        if (data.unlockedAchievements && Array.isArray(data.unlockedAchievements)) {
          data.unlockedAchievements.forEach((achievement: any) => {
            showAchievementToast(achievement);
          });
        }
        return { success: true, message: data.message, alreadyCompleted: data.alreadyCompleted };
      } else {
        setError(data.error || 'İşlem gerçekleştirilemedi');
        return { success: false, message: data.error, alreadyCompleted: data.alreadyCompleted };
      }
    } catch (err) {
      const errorMessage = 'Görüntülenme sayısı artırılırken hata oluştu';
      setError(errorMessage);
      return { success: false, message: errorMessage };
    } finally {
      setLoading(false);
    }
  }, [showAchievementToast]);

  const incrementArtistView = useCallback(async (artistId: string): Promise<ViewResult> => {
    return incrementView('artist', artistId);
  }, [incrementView]);

  const incrementBookView = useCallback(async (bookId: string): Promise<ViewResult> => {
    return incrementView('book', bookId);
  }, [incrementView]);

  const incrementRouteView = useCallback(async (routeId: string): Promise<ViewResult> => {
    return incrementView('route', routeId);
  }, [incrementView]);

  const incrementCollectionView = useCallback(async (collectionId: string): Promise<ViewResult> => {
    return incrementView('collection', collectionId);
  }, [incrementView]);

  const incrementQuizView = useCallback(async (): Promise<ViewResult> => {
    return incrementView('quiz', 'daily-quiz');
  }, [incrementView]);

  const incrementMarkerView = useCallback(async (markerId: string): Promise<ViewResult> => {
    return incrementView('marker', markerId);
  }, [incrementView]);

  return {
    incrementView,
    incrementArtistView,
    incrementBookView,
    incrementRouteView,
    incrementCollectionView,
    incrementQuizView,
    incrementMarkerView,
    loading,
    error
  };
}
