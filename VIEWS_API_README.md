# Dinamik Görüntülenme Sayısı Sistemi

Bu sistem, yazarlar, eserler, rotalar ve koleksiyonlar için 24 saatlik kısıtlamalı görüntülenme sayısı takibi sağlar.

## Özellikler

- **24 Saatlik Kısıtlama**: Her kullanıcı aynı içeriği 24 saatte sadece bir kez görüntüleyebilir
- **Çoklu İçerik Tipi Desteği**: Artist, Book, Route ve Collection
- **Güvenli API**: Oturum doğrulaması gereklidir
- **Transaction Güvenliği**: View kaydı ve sayaç artırımı tek transaction'da yapılır

## API Endpoints

### Genel Increment View API
```
POST /api/increment-view
```

Body:
```json
{
  "type": "artist|book|route|collection",
  "id": "content_id"
}
```

### İçerik Tipine Özel API'ler

#### Yazar Görüntülenme
```
POST /api/artist/{id}/increment-views
```

#### Eser Görüntülenme
```
POST /api/book/{id}/increment-views
```

#### Rota Görüntülenme
```
POST /api/routes/{id}/increment-views
```

#### Koleksiyon Görüntülenme
```
POST /api/collections/{id}/increment-views
```

## Kullanım

### React Component'te Kullanım

```tsx
import { incrementView, incrementArtistView } from '@/lib/view-utils';

// Genel kullanım
const handleView = async () => {
  const result = await incrementView('artist', 'artist-id');
  if (result.success) {
    console.log('Görüntülenme başarıyla kaydedildi');
  }
};

// Özel endpoint kullanımı
const handleArtistView = async () => {
  const result = await incrementArtistView('artist-id');
  if (result.success) {
    console.log('Yazar görüntülenme başarıyla kaydedildi');
  }
};
```

### useEffect ile Otomatik Görüntülenme Kaydı

```tsx
import { useEffect } from 'react';
import { incrementArtistView } from '@/lib/view-utils';

export default function ArtistPage({ params }: { params: { id: string } }) {
  useEffect(() => {
    const recordView = async () => {
      await incrementArtistView(params.id);
    };
    
    recordView();
  }, [params.id]);

  // Component content...
}
```

## Veritabanı Yapısı

### View Tracking Tabloları

#### ArtistView
```prisma
model ArtistView {
  id        String   @id @default(cuid())
  artistId  String
  userId    String
  viewedAt  DateTime @default(now())
  
  artist    Artist   @relation(fields: [artistId], references: [id], onDelete: Cascade)
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([artistId, userId, viewedAt])
}
```

#### BookView
```prisma
model BookView {
  id        String   @id @default(cuid())
  bookId    String
  userId    String
  viewedAt  DateTime @default(now())
  
  book      Book     @relation(fields: [bookId], references: [id], onDelete: Cascade)
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([bookId, userId, viewedAt])
}
```

### Ana Tablolarda View Sayaçları

Her içerik tablosunda `views` alanı:
```prisma
model Artist {
  // ... diğer alanlar
  views Int @default(0)
}

model Book {
  // ... diğer alanlar
  views Int @default(0)
}

model Route {
  // ... diğer alanlar
  views Int @default(0)
}

model Collection {
  // ... diğer alanlar
  views Int @default(0)
}
```

## Hata Yönetimi

API'ler aşağıdaki hata kodlarını döndürür:

- `400`: Geçersiz parametreler
- `401`: Oturum gerekli
- `404`: Kullanıcı bulunamadı
- `200`: Başarılı (24 saat içinde tekrar görüntülenme durumunda da)
- `500`: Server hatası

## Güvenlik

- Tüm API'ler NextAuth session kontrolü gerektirir
- 24 saatlik kısıtlama timestamp bazlı kontrol ile sağlanır
- Database transaction kullanarak veri tutarlılığı sağlanır
- Unique constraint ile duplicate view engellenir

## Performans

- Index'ler view tablosundaki lookup'ları optimize eder
- Transaction kullanımı ile atomik operasyonlar
- Tek API call'da hem kayıt hem increment
