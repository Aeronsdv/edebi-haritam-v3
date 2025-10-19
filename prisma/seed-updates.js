const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Demo veri seeding işlemi
async function main() {
  // Admin kullanıcısını bul (ilk admin kullanıcı)
  const admin = await prisma.user.findFirst({
    where: { isAdmin: true }
  });

  if (!admin) {
    console.error('❌ Admin kullanıcı bulunamadı! Önce admin kullanıcı oluşturun.');
    return;
  }

  // Örnek güncellemeler
  const updates = [
    {
      title: "🎉 Güncelleme Sistemi Yayında!",
      slug: "guncelleme-sistemi-yayinda",
      content: `# 🎉 Güncelleme Sistemi Yayında!

Edebi Haritam'a yeni bir özellik ekledik! Artık tüm site güncellemelerini, yeni özellikleri ve değişiklikleri bu sayfadan takip edebileceksiniz.

## ✨ Yeni Özellikler

- 📅 İnteraktif takvim görünümü
- 🤖 AI destekli içerik özetleme
- 📱 Mobil uyumlu tasarım
- 🎨 Kategori bazlı renkli etiketler
- 📊 Günlük güncelleme göstergeleri

## 🔍 Nasıl Kullanılır?

1. Takvimden bir gün seçin
2. O güne ait güncellemeleri görüntüleyin
3. Detaylı bilgi için güncellemeye tıklayın
4. AI özetleme ile hızlıca göz atın

## 🚀 Neler Geliyor?

- RSS feed desteği
- E-posta bildirimleri
- Arama ve filtreleme
- Ve çok daha fazlası!

Görüş ve önerilerinizi [iletişim](/iletisim) sayfasından bize iletebilirsiniz.`,
      excerpt: "Edebi Haritam'a yepyeni bir güncelleme sistemi eklendi! Artık tüm yenilikler ve değişiklikler çok daha organize.",
      category: "FEATURE",
      version: "v1.0.0",
      tags: "yenilik,güncelleme,sistem,ai,takvim",
      isPublished: true,
      isPinned: true,
      views: 0,
      publishedAt: new Date(),
      authorId: admin.id
    },
    {
      title: "🔍 Harita Arayüzü İyileştirildi",
      slug: "harita-arayuzu-iyilestirildi",
      content: `# 🔍 Harita Arayüzü İyileştirmeleri

Harita arayüzümüzde performans ve kullanıcı deneyimini artıracak önemli değişiklikler yaptık.

## 🚀 İyileştirmeler

### Performans
- İşaretçi yükleme hızı %40 artırıldı
- Harita zoom işlemleri optimize edildi
- Bellek kullanımı azaltıldı

### Kullanıcı Deneyimi
- İşaretçi bilgi pencereleri yenilendi
- Konum seçici daha hassas hale getirildi
- Mobil görünüm iyileştirildi

### Erişilebilirlik
- Ekran okuyucu desteği geliştirildi
- Klavye navigasyonu eklendi
- Kontrast oranları artırıldı

## 📊 Performans Metrikleri
- Sayfa yüklenme: 2.3s → 1.8s
- İşaretçi render: 800ms → 450ms
- İlk etkileşim: 1.5s → 1.1s`,
      excerpt: "Harita arayüzünde performans ve kullanıcı deneyimini artıracak önemli iyileştirmeler yapıldı.",
      category: "IMPROVEMENT",
      version: "v1.0.1",
      tags: "harita,performans,iyileştirme,ux",
      isPublished: true,
      isPinned: false,
      views: 0,
      publishedAt: new Date(),
      authorId: admin.id
    },
    {
      title: "🐛 Safari'deki Harita Hatası Düzeltildi",
      slug: "safari-harita-hatasi-duzeltildi",
      content: `# 🐛 Safari Tarayıcısı Harita Hatası Düzeltildi

Safari tarayıcısında haritanın bazen yüklenmeme sorununu düzelttik.

## 🔍 Hata Detayları
- Safari 17+ versiyonlarında haritanın yüklenmeme sorunu
- Beyaz ekran görünme problemi
- Console hataları

## ✅ Yapılan Düzeltmeler
1. Leaflet kütüphanesi güncellendi
2. Safari-specific CSS düzeltmeleri
3. Event listener memory leak çözüldü

## 🧪 Test Edilen Versiyonlar
- Safari 17.0
- Safari 16.5
- iOS Safari 16.5
- iPadOS Safari 16.5`,
      excerpt: "Safari tarayıcısında haritanın düzgün yüklenmeme sorunu giderildi.",
      category: "BUGFIX",
      version: "v1.0.2",
      tags: "hata,safari,harita,düzeltme",
      isPublished: true,
      isPinned: false,
      views: 0,
      publishedAt: new Date(),
      authorId: admin.id
    }
  ];

  // Güncellemeleri veritabanına ekle
  for (const update of updates) {
    await prisma.siteUpdate.create({
      data: update
    });
  }

  console.log('✅ Örnek güncellemeler başarıyla eklendi!');
}

// Seed işlemini çalıştır
main()
  .catch((e) => {
    console.error('Seeding hatası:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });