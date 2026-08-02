# 🤖 Edebi Haritam - Yapay Zeka Entegrasyon Fikirleri

Projenin mevcut yapısı, veritabanı şeması ve kullanıcı deneyimi analiz edilerek hazırlanmıştır.

---

## 📊 Mevcut AI Kullanımı

Şu anda projede **3 AI endpoint** bulunuyor:

| Endpoint | İşlev | Kullanım Yeri |
|----------|-------|---------------|
| `/api/ai` (route.ts) | Genel site asistanı (OpenRouter) | Edebi Asistan sayfası |
| `/api/ai/agent` | Sanatçı/eser bazlı soru-cevap | Sanatçı & eser detay sayfaları |
| `/api/ai/explore` | Sanatçı araştırma özeti | Sanatçı keşif |
| `/api/ai/summarize` | Genel içerik özetleme | Güncelleme/haber sayfaları |

---

## 🚀 Yeni AI Entegrasyon Fikirleri

### 1. 📚 Kitap/Eser Öneri Sistemi (Kişiselleştirilmiş)
**Nerede:** Ana sayfa, kullanıcı profili, eser detay sayfası
**Nasıl:** Kullanıcının `BookView`, `ArtistView`, `Collection` ve `UserStat` verilerini analiz ederek kişiselleştirilmiş kitap önerileri sun.

```
Kullanıcı X → Nazım Hikmet'i 5 kez görüntüledi → Şiir türünü seviyor
→ AI: "Nazım Hikmet seviyorsanız, Cemal Süreya ve Turgut Uyar'ın 
   şiirlerini de keşfetmelisiniz. İşte nedeni..."
```

> [!TIP]
> Bu özellik kullanıcı bağlılığını (retention) ciddi şekilde artırır. "Sizin İçin" bölümü olarak ana sayfaya eklenebilir.

**Zorluk:** ⭐⭐ Orta
**Etki:** ⭐⭐⭐⭐⭐ Çok Yüksek

---

### 2. ✍️ Topluluk Yazı Asistanı (Post Compose AI)
**Nerede:** Topluluk post oluşturma formu
**Nasıl:** Kullanıcı bir topluluk yazısı yazarken AI destekli yazı geliştirme, düzenleme ve zenginleştirme sunulur.

Özellikler:
- **Yazı İyileştirme:** "Bu metni daha edebi/akıcı yap"
- **Başlık Önerisi:** Yazı içeriğine göre 3-5 başlık önerisi
- **Etiket Önerisi:** İçerikten otomatik tag çıkarımı
- **Yazım Denetimi:** Türkçe gramer ve imla kontrolü
- **İçerik Zenginleştirme:** "Bu konuda daha fazla bilgi ekle"

```
[Metin kutusu] → [🤖 AI ile Geliştir] butonu → Dropdown:
  ├── ✨ Metni İyileştir
  ├── 📝 Başlık Öner
  ├── 🏷️ Etiket Öner
  ├── 📖 Alıntı Ekle (ilgili eserden)
  └── 🔍 Yazım Kontrolü
```

> [!IMPORTANT]
> Topluluk sayfası (`topluluk/page.tsx`) 158K boyutunda ve zaten çok zengin bir yapıya sahip. AI butonu mevcut post oluşturma formuna inline olarak eklenebilir.

**Zorluk:** ⭐⭐ Orta
**Etki:** ⭐⭐⭐⭐ Yüksek

---

### 3. 🗺️ Akıllı Rota Planlayıcı
**Nerede:** Harita sayfası, rota oluşturma
**Nasıl:** Kullanıcı bir şehir veya tema seçer, AI o bölgedeki sanatçı noktalarını (Marker'lar) analiz ederek optimal bir edebi gezi rotası önerir.

```
Kullanıcı: "İstanbul'da bir günlük edebi gezi planla"
AI: 
  1. 🏠 Orhan Kemal Müzesi (Beyoğlu) - Sabah 10:00
  2. 📚 Yapı Kredi Kültür Sanat (Beyoğlu) - 11:30
  3. 🪦 Yahya Kemal Beyatlı Anıt Mezarı - 14:00
  4. 🏛️ Ahmet Hamdi Tanpınar Edebiyat Müze Kütüphanesi - 16:00
  → [Bu Rotayı Kaydet] butonu
```

> [!TIP]
> Mevcut `Marker` modeli zaten `lat`, `lng`, `category` ve `artist` relation'ına sahip. Bu veriler AI'ya verilerek akıllı rota oluşturulabilir.

**Zorluk:** ⭐⭐⭐ Orta-Yüksek
**Etki:** ⭐⭐⭐⭐⭐ Çok Yüksek

---

### 4. 📖 Eser Karşılaştırma & Analiz Aracı
**Nerede:** Eser detay sayfası, yeni bir "Karşılaştır" sayfası
**Nasıl:** İki veya daha fazla eseri seçip AI ile karşılaştırmak. Tematik, dönemsel, edebi akım açısından analiz.

```
[Eser 1: İnce Memed] vs [Eser 2: Kuyucaklı Yusuf]

AI Analizi:
┌─────────────────────┬──────────────────┬──────────────────┐
│ Kriter              │ İnce Memed       │ Kuyucaklı Yusuf  │
├─────────────────────┼──────────────────┼──────────────────┤
│ Dönem               │ 1955             │ 1937             │
│ Tema                │ Toplumsal adalet │ Bireyin yalnızlığı│
│ Edebi Akım          │ Toplumcu Gerçekçi│ Toplumcu Gerçekçi│
│ Anlatım Tekniği     │ Destansı         │ Psikolojik       │
└─────────────────────┴──────────────────┴──────────────────┘
```

**Zorluk:** ⭐⭐ Orta
**Etki:** ⭐⭐⭐⭐ Yüksek

---

### 5. 🎓 AI Edebi Quiz / Bilgi Yarışması
**Nerede:** Yeni bir sayfada veya günlük görev sistemiyle entegre
**Nasıl:** Mevcut `UserDailyTask` modeli ve veritabanındaki sanatçı/eser bilgilerini kullanarak AI tarafından üretilen quizler.

```
📝 Günlük Edebi Quiz (AI Üretimli)

Soru 1: "Vatan Yahut Silistre" adlı eserin yazarı kimdir?
  a) Namık Kemal ✅
  b) Ziya Paşa
  c) Şinasi
  d) Ahmet Mithat Efendi

AI Açıklama: "Namık Kemal, Tanzimat döneminin en önemli 
tiyatro yazarlarından biridir. Bu eser, vatan sevgisini 
konu alan ilk tiyatro eserlerinden biridir."
```

> [!NOTE]
> `UserDailyTask` modeli zaten mevcut. Quiz tamamlama bir günlük görev olarak entegre edilebilir ve `UserStat.score` ile puan sistemi bağlanabilir.

**Zorluk:** ⭐⭐ Orta
**Etki:** ⭐⭐⭐⭐ Yüksek (Engagement artışı)

---

### 6. 🔍 Doğal Dil ile Gelişmiş Arama
**Nerede:** Navbar arama çubuğu
**Nasıl:** Mevcut arama fonksiyonunu AI ile geliştirerek doğal dil sorguları desteklenir.

```
Mevcut: "Yahya Kemal" → Sadece isim eşleşmesi
AI ile: "Cumhuriyet dönemi İstanbul şairleri" → Anlamsal arama
AI ile: "En çok okunan romanlar" → Trend analizi
AI ile: "Realizm akımı eserleri" → Kategori bazlı akıllı filtreleme
```

**Zorluk:** ⭐⭐⭐ Orta-Yüksek
**Etki:** ⭐⭐⭐⭐⭐ Çok Yüksek

---

### 7. 📊 Kullanıcı Okuma Profili & İstatistik Analizi
**Nerede:** Kullanıcı profil sayfası (UserProfileTabs)
**Nasıl:** Kullanıcının görüntüleme geçmişi, koleksiyonları ve etkileşimlerini AI analiz ederek bir "Edebi Kimlik" oluşturur.

```
🎭 Senin Edebi Kimliğin

📖 En sevdiğin tür: Şiir (%45) > Roman (%30) > Deneme (%25)
🕰️ Favori dönem: Cumhuriyet Dönemi
✍️ En çok takip ettiğin sanatçı tipi: Toplumcu Gerçekçi
🌍 İlgi alanın: İstanbul edebiyatı
📊 Toplam keşfettiğin eser: 47
🏆 Edebi Tip: "Şiir Tutkunu" 

AI Yorumu: "Cumhuriyet dönemi şiirine ilgi duyuyorsun. 
Cahit Sıtkı Tarancı'nın eserlerini henüz keşfetmemişsin, 
beğenebilirsin!"
```

**Zorluk:** ⭐⭐ Orta
**Etki:** ⭐⭐⭐⭐⭐ Çok Yüksek (Kullanıcı bağlılığı)

---

### 8. 💬 Kulüp Sohbet AI Moderatörü
**Nerede:** Kulüp sohbet bölümü (ClubMessage)
**Nasıl:** Kulüp sohbetlerinde bir AI moderatör botu olarak çalışır.

Özellikler:
- Tartışma konusu önerisi: "Bu hafta Sabahattin Ali'nin 'İçimizdeki Şeytan'ını tartışalım mı?"
- Özet çıkarma: Uzun sohbetlerin özetini çıkarma
- Bilgi doğrulama: Sohbette geçen edebi bilgileri doğrulama
- Sorulara yanıt: "@bot Bu eserin ilk basım tarihi nedir?"

**Zorluk:** ⭐⭐⭐ Orta-Yüksek
**Etki:** ⭐⭐⭐ Orta

---

### 9. 🖼️ Sanatçı Görsel Zaman Çizelgesi Üretimi
**Nerede:** Sanatçı detay sayfası
**Nasıl:** Sanatçının biyografisini AI analiz ederek interaktif bir zaman çizelgesi üretir.

```
Sanatçı: Orhan Veli Kanık

1914 ──── Doğum (İstanbul)
1936 ──── Ankara Üniversitesi mezuniyet
1941 ──── "Garip" manifestosu yayınlanır ⭐
1946 ──── "Vazgeçemediğim" yayınlanır
1950 ──── Vefat (İstanbul)

[AI tarafından content_tr'den çıkarılmış]
```

**Zorluk:** ⭐⭐ Orta
**Etki:** ⭐⭐⭐⭐ Yüksek

---

### 10. 📝 Otomatik İçerik Zenginleştirme (Admin Tool)
**Nerede:** Admin paneli, sanatçı/eser düzenleme sayfaları
**Nasıl:** Yeni eklenen sanatçı veya eserin eksik alanlarını AI ile otomatik doldurmak.

```
Yeni Sanatçı eklendi: "Cahit Sıtkı Tarancı"
  content_tr: ✅ Dolu
  content_edb: ❌ Boş → [🤖 AI ile Oluştur]
  content_en: ❌ Boş → [🤖 AI ile Çevir]

AI → content_edb alanını otomatik oluşturur
AI → content_tr'yi İngilizce'ye çevirir
```

> [!IMPORTANT]
> Bu, admin ve içerik editörleri için büyük bir verimlilik artışı sağlar. `ArtistEdit` ve `BookEdit` workflow'una entegre edilebilir.

**Zorluk:** ⭐⭐ Orta
**Etki:** ⭐⭐⭐⭐⭐ Çok Yüksek (İçerik üretim hızı)

---

### 12. 🏆 Akıllı Koleksiyon Oluşturucu
**Nerede:** Koleksiyon oluşturma sayfası
**Nasıl:** Kullanıcı bir tema/konu belirtir, AI otomatik olarak veritabanından eserler ve sanatçılar seçerek bir koleksiyon önerir.

```
Kullanıcı: "Anadolu'yu anlatan romanlar"

AI Önerisi:
📚 "Anadolu'nun Sesi" Koleksiyonu
├── Yaşar Kemal - İnce Memed
├── Fakir Baykurt - Yılanların Öcü
├── Kemal Tahir - Devlet Ana
├── Orhan Kemal - Murtaza
└── + 5 eser daha

[Bu Koleksiyonu Oluştur] [Düzenle]
```

**Zorluk:** ⭐⭐ Orta
**Etki:** ⭐⭐⭐⭐ Yüksek

---

### 13. 📱 Kütüphane Eser Geri Bildirim AI'ı
**Nerede:** Kulüp/Topluluk kütüphanesi (ClubLibraryEntry, CommunityLibraryEntry)
**Nasıl:** Kullanıcıların yazdığı şiir, hikaye, deneme gibi edebi eserlere AI'dan yapıcı geri bildirim almak.

```
📝 Yazdığın Şiir: "Sonbahar Yaprakları"

🤖 AI Geri Bildirimi:
━━━━━━━━━━━━━━━━━━━━━━━
📊 Genel Değerlendirme: 7.5/10

✅ Güçlü Yönler:
- İmge kullanımı etkileyici
- Ritim tutarlı

💡 Öneriler:
- 3. dizede hece ölçüsü bozulmuş
- Son kıtada daha güçlü bir kapanış olabilir
- "yaprak" metaforu daha özgün şekilde geliştirilebilir

📚 İlham Kaynağı:
Cahit Sıtkı Tarancı'nın "Otuz Beş Yaş" şiirinde 
benzer temaları nasıl işlediğine bakabilirsin.
```

> [!WARNING]
> AI geri bildirimi "öğretici ve yapıcı" olmalı, "yıkıcı" olmamalı. System prompt'ta buna dikkat edilmeli.

**Zorluk:** ⭐⭐ Orta
**Etki:** ⭐⭐⭐⭐⭐ Çok Yüksek (Yaratıcı topluluk)

---

### 14. 🔔 Akıllı Bildirim Kişiselleştirme
**Nerede:** Bildirim sistemi (Notification model)
**Nasıl:** Kullanıcının ilgi alanlarına göre AI tarafından kişiselleştirilmiş bildirimler gönderilir.

```
Mevcut: "Yeni eser eklendi: Saatleri Ayarlama Enstitüsü"
AI ile: "Ahmet Hamdi Tanpınar seviyorsun! Yeni eklenen 
'Saatleri Ayarlama Enstitüsü' eseri tam senlik! 📚"
```

**Zorluk:** ⭐ Düşük
**Etki:** ⭐⭐⭐ Orta

---

## 📋 Öncelik Sıralaması

| # | Özellik | Zorluk | Etki | Öncelik |
|---|---------|--------|------|---------|
| 1 | 📚 Kitap Öneri Sistemi | ⭐⭐ | ⭐⭐⭐⭐⭐ | 🔴 Kritik |
| 2 | ✍️ Topluluk Yazı Asistanı | ⭐⭐ | ⭐⭐⭐⭐ | 🔴 Kritik |
| 3 | 📝 Kütüphane Geri Bildirim AI | ⭐⭐ | ⭐⭐⭐⭐⭐ | 🔴 Kritik |
| 4 | 📊 Edebi Kimlik / Okuma Profili | ⭐⭐ | ⭐⭐⭐⭐⭐ | 🟡 Yüksek |
| 5 | 🗺️ Akıllı Rota Planlayıcı | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ | 🟡 Yüksek |
| 6 | 📖 Eser Karşılaştırma | ⭐⭐ | ⭐⭐⭐⭐ | 🟡 Yüksek |
| 7 | 🔍 Doğal Dil Arama | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ | 🟡 Yüksek |
| 8 | 🎓 AI Quiz Sistemi | ⭐⭐ | ⭐⭐⭐⭐ | 🟢 Orta |
| 9 | 📝 Otomatik İçerik Zenginleştirme | ⭐⭐ | ⭐⭐⭐⭐⭐ | 🟢 Orta |
| 10 | 🏆 Akıllı Koleksiyon Oluşturucu | ⭐⭐ | ⭐⭐⭐⭐ | 🟢 Orta |
| 11 | 🖼️ Zaman Çizelgesi Üretimi | ⭐⭐ | ⭐⭐⭐⭐ | 🔵 Düşük |
| 12 | 💬 Kulüp AI Moderatör | ⭐⭐⭐ | ⭐⭐⭐ | 🔵 Düşük |
| 13 | 🌐 Çok Dilli Çeviri | ⭐⭐ | ⭐⭐⭐ | 🔵 Düşük |
| 14 | 🔔 Akıllı Bildirim | ⭐ | ⭐⭐⭐ | 🔵 Düşük |

---

## 🏗️ Teknik Uygulama Notları

### Mevcut Altyapı Avantajları
- ✅ OpenRouter SDK zaten entegre (free model fallback mekanizması mevcut)
- ✅ Gemini API zaten entegre
- ✅ `SiteDataService` ve `WebSearchService` hazır
- ✅ Zengin veritabanı şeması (view tracking, kullanıcı istatistikleri, aktivite logları)
- ✅ `UserStat` modeli ile puan sistemi mevcut

### API Maliyet Yönetimi
- Çoğu özellik mevcut **free OpenRouter modelleri** ile çalışabilir
- Karmaşık analizler (öneri sistemi, karşılaştırma) için Gemini Flash kullanılabilir
- Sonuçlar cache'lenebilir (Redis veya veritabanında)
- Rate limiting uygulanmalı (günlük AI kullanım limiti per kullanıcı)

### Hangi özellikleri önce yapmak istersiniz?
