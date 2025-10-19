# 🚀 Site Güncellemeleri Sistemi

## Genel Bakış

Edebi Haritam için geliştirilen modern, changelog tarzı güncelleme sistemi. Güncellemeleri takvim görünümünde gösterir ve AI destekli özetleme özelliği sunar.

## ✨ Özellikler

### 📅 İnteraktif Takvim
- Günlük güncelleme göstergeleri (nokta işaretçiler)
- Seçili gün vurgulama
- Aylık/yıllık gezinme
- Responsive tasarım (PC ve mobil)

### 📋 Güncelleme Listesi
- Kategori bazlı renkli etiketler
- Görüntülenme sayısı
- Öne çıkan güncellemeler (pinned)
- Versiyon numarası desteği
- Etiket sistemi

### 🤖 AI Özetleme
- Dinamik içerik özetleme
- Farklı içerik türleri için özelleştirilmiş prompt'lar
- Kopyala/yapıştır özelliği
- OpenRouter API entegrasyonu

### 📝 Markdown Desteği
- Tam markdown render
- Code block'lar için syntax highlighting
- GitHub Flavored Markdown (GFM)
- Responsive görünüm

## 📂 Dosya Yapısı

```
app/
├── api/
│   ├── ai/
│   │   └── summarize/
│   │       └── route.ts          # AI özetleme API
│   └── updates/
│       ├── route.ts               # CRUD işlemleri
│       ├── [slug]/
│       │   └── route.ts           # Tekil güncelleme
│       └── calendar/
│           └── route.ts           # Takvim verileri
│
├── (keşfet)/
│   └── guncellemeler/
│       ├── page.tsx               # Ana sayfa (takvim + liste)
│       └── [slug]/
│           └── page.tsx           # Detay sayfası
│
components/
└── updates/
    ├── UpdateCalendar.tsx         # Takvim component'i
    └── UpdateList.tsx             # Liste component'i
```

## 🗄️ Veritabanı Modelleri

### SiteUpdate
- `id`: Benzersiz ID
- `title`: Başlık
- `slug`: URL dostu slug
- `content`: Markdown içerik
- `excerpt`: Kısa özet
- `category`: Kategori (FEATURE, BUGFIX, vb.)
- `version`: Versiyon numarası (opsiyonel)
- `tags`: Etiketler (virgülle ayrılmış)
- `isPinned`: Öne çıkan mı?
- `isPublished`: Yayında mı?
- `views`: Görüntülenme sayısı
- `publishedAt`: Yayın tarihi
- `authorId`: Yazar ID

### SiteUpdateView
- Görüntülenme takibi
- Benzersiz kullanıcı/tarih kombinasyonu

### UpdateCategory Enum
- `FEATURE`: Yeni Özellik
- `BUGFIX`: Hata Düzeltme
- `IMPROVEMENT`: İyileştirme
- `DESIGN`: Tasarım
- `PERFORMANCE`: Performans
- `SECURITY`: Güvenlik
- `CONTENT`: İçerik
- `OTHER`: Diğer

## 🔧 API Endpoints

### GET /api/updates
Güncellemeleri listele

**Query Parametreleri:**
- `date`: YYYY-MM-DD (belirli bir gün)
- `month`: YYYY-MM (belirli bir ay)
- `year`: YYYY (belirli bir yıl)
- `category`: Kategori filtresi
- `slug`: Tek güncelleme
- `limit`: Sonuç limiti (default: 50)
- `pinned`: Sadece öne çıkanlar

**Örnek:**
```
GET /api/updates?date=2025-01-15
GET /api/updates?month=2025-01
GET /api/updates?category=FEATURE
GET /api/updates?slug=yeni-ozellik-eklendi
```

### POST /api/updates
Yeni güncelleme oluştur (sadece admin)

**Body:**
```json
{
  "title": "Yeni Özellik Eklendi",
  "content": "# Detaylı açıklama...",
  "excerpt": "Kısa özet",
  "category": "FEATURE",
  "version": "v1.2.0",
  "tags": "özellik,yeni,harita",
  "isPublished": true,
  "isPinned": false
}
```

### GET /api/updates/calendar
Takvim verileri

**Query Parametreleri:**
- `month`: YYYY-MM (zorunlu)
- `year`: YYYY (zorunlu)

**Yanıt:**
```json
{
  "calendar": {
    "2025-01-15": [{ güncelleme objesi }],
    "2025-01-16": [{ güncelleme objesi }]
  },
  "summary": {
    "2025-01-15": 3,
    "2025-01-16": 1
  },
  "stats": {
    "totalUpdates": 4,
    "daysWithUpdates": 2,
    "categories": { "FEATURE": 2, "BUGFIX": 2 },
    "pinnedCount": 1
  }
}
```

### POST /api/ai/summarize
İçerik özetleme (dinamik)

**Body:**
```json
{
  "content": "Uzun markdown içerik...",
  "maxLength": 200,
  "context": "güncelleme"
}
```

**Context Türleri:**
- `güncelleme`: Site güncellemeleri
- `haber`: Haber içerikleri
- `makale`: Makale içerikleri
- `eser`: Edebi eser açıklamaları
- `sanatçı`: Sanatçı biyografileri
- `genel`: Genel içerik

## 🎨 Kullanım

### Yeni Güncelleme Ekleme

1. Admin olarak giriş yapın
2. POST isteği gönderin:
```javascript
const response = await fetch('/api/updates', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    title: 'Yeni Güncelleme',
    content: '# Detay\n\nBu bir güncelleme...',
    category: 'FEATURE',
    isPublished: true
  })
});
```

### Component Kullanımı

```tsx
// Takvim
import { UpdateCalendar } from '@/components/updates/UpdateCalendar';

function MyPage() {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  
  return (
    <UpdateCalendar
      onDateSelect={setSelectedDate}
      selectedDate={selectedDate}
    />
  );
}

// Liste
import { UpdateList } from '@/components/updates/UpdateList';

function MyPage() {
  return <UpdateList selectedDate={null} limit={20} />;
}
```

### AI Özetleme Kullanımı

```javascript
const response = await fetch('/api/ai/summarize', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    content: 'Uzun içerik...',
    maxLength: 150,
    context: 'güncelleme'
  })
});

const { summary } = await response.json();
```

## 🎯 Özellik Detayları

### Responsive Tasarım
- **Desktop (lg+)**: Takvim sol, liste sağda
- **Mobile**: Toggle ile takvim/liste geçişi
- **Tablet**: Optimize edilmiş görünüm

### Kategori Renkleri
- 🟢 FEATURE: Yeşil
- 🔴 BUGFIX: Kırmızı
- 🔵 IMPROVEMENT: Mavi
- 🟣 DESIGN: Mor
- 🟡 PERFORMANCE: Sarı
- 🟠 SECURITY: Turuncu
- 🩷 CONTENT: Pembe
- ⚪ OTHER: Gri

### Öne Çıkan Güncellemeler
- Pin ikonu ile gösterilir
- Listenin en üstünde gösterilir
- Turuncu renk vurgusu

## 🔐 Yetkilendirme

- Güncelleme oluşturma: **Sadece Admin**
- Güncelleme düzenleme: **Sadece Admin**
- Güncelleme silme: **Sadece Admin**
- Görüntüleme: **Herkes**

## 📊 İstatistikler

Takvim görünümünde:
- Toplam güncelleme sayısı
- Aktif gün sayısı
- Kategori dağılımı
- Öne çıkan güncelleme sayısı

## 🚀 Gelecek Özellikler

- [ ] RSS feed desteği
- [ ] E-posta bildirimleri
- [ ] Arama ve filtreleme
- [ ] Güncelleme taslakları
- [ ] Çoklu dil desteği
- [ ] Export (PDF, Markdown)
- [ ] Güncelleme şablonları
- [ ] Kategori bazlı abonelik

## 💡 İpuçları

1. **Markdown Yazımı**: GitHub Flavored Markdown desteklenir
2. **Slug Oluşturma**: Otomatik olarak Türkçe karakterler dönüştürülür
3. **Özetleme**: Uzun içerikler için AI özetleme kullanın
4. **Kategoriler**: Doğru kategori seçimi filtrelemeyi kolaylaştırır
5. **Etiketler**: Virgülle ayırarak çoklu etiket ekleyin
6. **Versiyon**: Semantic versioning kullanın (v1.2.3)

## 🐛 Sorun Giderme

**Prisma hatası**: `npx prisma generate` çalıştırın
**API 500 hatası**: Konsol loglarını kontrol edin
**Takvim yüklenmiyor**: Browser console'u kontrol edin
**AI özetleme çalışmıyor**: OPENROUTER_API_KEY environment variable'ını kontrol edin

## 📝 Notlar

- SQLite veritabanı kullanılıyor
- Next.js 15 App Router
- TypeScript
- Tailwind CSS
- Radix UI components
- React Markdown

---

**Geliştirici:** Edebi Haritam Ekibi  
**Versiyon:** 1.0.0  
**Tarih:** Ekim 2025
