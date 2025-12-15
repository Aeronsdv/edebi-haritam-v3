'use client';

import { useState, useCallback } from 'react';
import { useAchievementToast } from './useAchievementToast';

type ViewType = 'artist' | 'book' | 'route' | 'collection';

interface ViewResult {
  success: boolean;
  message?: string;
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

      const data = await response.json();
      
      if (response.ok) {
        if (data.unlockedAchievements && Array.isArray(data.unlockedAchievements)) {
          data.unlockedAchievements.forEach((achievement: any) => {
            showAchievementToast(achievement);
          });
        }
        return { success: true, message: data.message };
      } else {
        setError(data.error);
        return { success: false, message: data.error };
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

  return {
    incrementView,
    incrementArtistView,
    incrementBookView,
    incrementRouteView,
    incrementCollectionView,
    loading,
    error
  };
}
