/**
 * Dinamik görüntülenme sayısı artırıcı utility fonksiyonu
 * Her kullanıcı 24 saatte bir görüntülenme verebilir
 */

type ViewType = 'artist' | 'book' | 'route' | 'collection';

export async function incrementView(type: ViewType, id: string): Promise<{ success: boolean; message?: string }> {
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
      return { success: true, message: data.message };
    } else {
      return { success: false, message: data.error };
    }
  } catch (error) {
    console.error('Görüntülenme sayısı artırılırken hata:', error);
    return { success: false, message: 'Bir hata oluştu' };
  }
}

/**
 * Direkt endpoint kullanımı için utility fonksiyonları
 */

export async function incrementArtistView(artistId: string): Promise<{ success: boolean; message?: string }> {
  try {
    const response = await fetch(`/api/artist/${artistId}/increment-views`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json();
    
    if (response.ok) {
      return { success: true, message: data.message };
    } else {
      return { success: false, message: data.error };
    }
  } catch (error) {
    console.error('Yazar görüntülenme sayısı artırılırken hata:', error);
    return { success: false, message: 'Bir hata oluştu' };
  }
}

export async function incrementBookView(bookId: string): Promise<{ success: boolean; message?: string }> {
  try {
    const response = await fetch(`/api/book/${bookId}/increment-views`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json();
    
    if (response.ok) {
      return { success: true, message: data.message };
    } else {
      return { success: false, message: data.error };
    }
  } catch (error) {
    console.error('Eser görüntülenme sayısı artırılırken hata:', error);
    return { success: false, message: 'Bir hata oluştu' };
  }
}

export async function incrementRouteView(routeId: string): Promise<{ success: boolean; message?: string }> {
  try {
    const response = await fetch(`/api/routes/${routeId}/increment-views`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json();
    
    if (response.ok) {
      return { success: true, message: data.message };
    } else {
      return { success: false, message: data.error };
    }
  } catch (error) {
    console.error('Rota görüntülenme sayısı artırılırken hata:', error);
    return { success: false, message: 'Bir hata oluştu' };
  }
}

export async function incrementCollectionView(collectionId: string): Promise<{ success: boolean; message?: string }> {
  try {
    const response = await fetch(`/api/collections/${collectionId}/increment-views`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json();
    
    if (response.ok) {
      return { success: true, message: data.message };
    } else {
      return { success: false, message: data.error };
    }
  } catch (error) {
    console.error('Koleksiyon görüntülenme sayısı artırılırken hata:', error);
    return { success: false, message: 'Bir hata oluştu' };
  }
}
