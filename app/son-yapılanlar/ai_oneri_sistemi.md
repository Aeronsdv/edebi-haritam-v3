# 📅 Son Yapılanlar Raporu: Kişiselleştirilmiş AI Öneri Sistemi

**Tarih:** 30 Temmuz 2026  
**Geliştiren:** AI Asistan (Edebi Haritam V3)  
**Kategori:** Yapay Zeka Entegrasyonu / Kullanıcı Deneyimi (Retention & Engagement)  

---

## 📝 Yapılan İşlemlerin Detaylı Özeti

Bu güncellemede, Edebi Haritam V3 platformunda kullanıcıların okuma ve inceleme alışkanlıklarını analiz ederek kişiselleştirilmiş edebi eser, sanatçı, koleksiyon ve rota tavsiyeleri sunan **Kişiselleştirilmiş Yapay Zeka (AI) Öneri Sistemi** geliştirilmiş ve sitemize entegre edilmiştir.

### 1. Hibrit Öneri Algoritması & Vektör Benzerliği (Embedding Engine)
- Kullanıcıların site içerisindeki etkleşim kayıtları (`BookView`, `ArtistView`, `CollectionView`, `RouteView` ve `UserStat`) veritabanından çekilerek ağırlık matrisleri hesaplandı.
- **OpenRouter Text Embedding API** (`https://openrouter.ai/api/v1/embeddings`) entegre edilerek `nvidia/nemotron-3-embed-1b` ve `openai/text-embedding-3-small` ücretsiz modelleri üzerinden metin vektörleri (embedding) oluşturuldu.
- Vektörler arasındaki anlamsal bağıntıyı ölçmek için **Cosine Similarity** (Kosinüs Benzerliği) algoritması yazıldı.
- API kotası dolduğunda veya ağ erişimi kesildiğinde sistemin aksamaması için **Sezgisel Tür & Yazar Bağıntı Fallback** algoritması eklendi.
- **OpenRouter Chat Completion API** (`gemini-2.0-flash-lite:free`, `llama-3.3-70b-instruct:free`) kullanılarak her öneri için kullanıcıya hitap eden samimi Türkçe AI gerekçe cümleleri (`aiExplanation`) ve etiketler (`badgeReason` - örn: *"Nazım Hikmet okuduğunuz için"*) üretildi.

### 2. Merkezi Yapay Zeka API Endpoint'i
- Tüm AI endpoint'lerinin tek bir klasör altında toplanması kuralına uygun olarak **`app/api/ai/recommendations/route.ts`** konumunda yeni bir `GET` endpoint'i yazıldı.
- Oturum açmış kullanıcılar için kişiselleştirilmiş AI önerileri, giriş yapmamış misafir (guest) kullanıcılar içinse sitenin en çok okunan popüler ve trend içerikleri sunuldu.

### 3. Kullanıcı Arayüzü (UI) & Sayfa Entegrasyonları
- **Ana Sayfa ("Sizin İçin Öneriler")**: `app/page.tsx` sayfasına Sanatçılar bölümünün hemen altına glassmorphism tasarımlı, kategori filtre sekmeli (Tümü, Eserler, Sanatçılar, Koleksiyonlar, Rotalar) ve *"AI Neden Önerdi?"* modalına sahip `SizinIcinSection` bileşeni eklendi. ("Tümü" sekmesi aktifken her kategoriden dengeli 3'er içerik (3 Eser, 3 Sanatçı, 3 Rota, 3 Koleksiyon), özel bir kategori sekmesi seçildiğinde ise o kategoriden maks 3 içerik gösterilir).
- **Kullanıcı Profili ("Edebi Öneri Radarınız")**: `app/(keşfet)/kullanicilar/[id]/page.tsx` ve `UserProfileTabs` bileşenine kullanıcının odak sanatçısını, baskın edebi türünü ve kişisel önerilerini sergileyen `🤖 AI Önerileri` sekmesi eklendi. (Gizlilik gereği sadece kullanıcının kendi profilinde (`isOwnProfile === true`) görünür, başka profillerde görünmez).
- **Eser & Sanatçı Detay Sayfaları**: `eser/[id]` ve `sanatci/[id]` detay sayfalarının en alt bölümüne *"Bu İçeriği İnceleyenler İçin AI Önerileri"* (`RecommendedSimilarContent`) bileşeni eklendi.

---

## 📂 Dosya Değişiklik Listesi

### 🆕 Eklenen (Yeni Oluşturulan) Dosyalar
1. `lib/recommendation-engine.ts` - Vektörel embedding, Cosine Similarity, profil çıkarımı ve LLM gerekçe üretici motoru.
2. `app/api/ai/recommendations/route.ts` - Öneri verilerini sunan Next.js API endpoint'i.
3. `components/SizinIcinSection.tsx` - Ana sayfa "Sizin İçin Öneriler" arayüz bileşeni ve AI gerekçe modalı.
4. `components/PersonalizedRecommendationsTab.tsx` - Kullanıcı profili AI öneri radarı ve sekme bileşeni.
5. `components/RecommendedSimilarContent.tsx` - Eser ve sanatçı detay sayfaları benzer içerik öneri bileşeni.
6. `app/son-yapılanlar/ai_oneri_sistemi.md` - Yapılan tüm işlemlerin detaylı değişiklik raporu (Bu dosya).

### ✏️ Değiştirilen (Modifiye Edilen) Dosyalar
1. `app/page.tsx` - Sanatçılar bölümünün altına `<SizinIcinSection />` entegre edildi.
2. `components/UserProfileTabs.tsx` - Profil sekmelerine 5. sekme olarak `AI Önerileri` eklendi.
3. `app/(keşfet)/kullanicilar/[id]/page.tsx` - Profil sayfasına `<PersonalizedRecommendationsTab />` prop olarak iletildi.
4. `app/(araştırmaya başla)/(eserler)/eser/[id]/page.tsx` - Eser detay sayfasının altına `<RecommendedSimilarContent />` eklendi.
5. `app/(araştırmaya başla)/(sanatçılar)/sanatci/[id]/page.tsx` - Sanatçı detay sayfasının altına `<RecommendedSimilarContent />` eklendi.

### 🗑️ Silinen Dosyalar
- *Yok (Herhangi bir dosya silinmemiştir).*
