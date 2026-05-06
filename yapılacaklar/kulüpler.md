# KULÜP OLUŞTURMA

- Kulüp oluşturma sayfasını tasarla gereken ui ve backend entegrasyonlarını yap. Kulüp oluşturma başvurusu için gerekli olan bilgileri al.
- oluşturulan kulüpler admin panelinden onay beklesin. onaylanınca aktif olsun.
- oluşturulan başvuru takibi /topluluk/kulüpler/basvurular sayfasından takip edilsin. admin onaylayınca kulüp aktif olsun. reddedince reddedilsin. reddedince reddedilme sebebi yazılsın.


# KULÜP YÖNETİMİ (EĞER KULÜP BAŞKANI / YARDIMCISI İSE)

- kulüplerim sayfasından üyesi olduğu veya yönettiği kulüpler listelensin. ayrı ayrı
- sahibi olduğun kulüpleri buradan yönetebilmelisin. 
- kulüp ayarlarından kulübün adını, açıklamasını, logosunu, kapak fotoğrafını, kurallarını, başvuru kriterlerini, davetiye sistemini, sohbet odası ayarlarını, etkinlik ayarlarını, kütüphane ayarlarını, puan ayarlarını, üye ayarlarını, yönetici ayarlarını, yönetici atama ayarlarını, yönetici çıkarma ayarlarını, kulüp silme ayarlarını yapabilmelisin.


# KULÜP DETAY SAYFASI — `/kuluplerim/[id]` UI PLANI

> Bu sayfa, kulüp üyelerinin kulüplerini kullanacağı ana hub sayfasıdır.
> Rota: `app/(keşfet)/topluluk/(Klüpler)/kuluplerim/[id]/page.tsx`

---

## SAYFA YAPISI (Layout)

```
┌─────────────────────────────────────────────────────┐
│  KULÜP HEADER (Kapak + Logo + İsim + İstatistikler) │
├──────────┬──────────────────────────────┬───────────┤
│ SOL      │  ANA İÇERİK                 │ SAĞ       │
│ SIDEBAR  │  (Tab bazlı değişen içerik)  │ SIDEBAR   │
│ (Nav)    │                              │ (Bilgi)   │
└──────────┴──────────────────────────────┴───────────┘
```

---

## 1. KULÜP HEADER (Üst Banner)

- **Kapak Fotoğrafı**: Tam genişlikte gradient veya cover image (h-48, rounded-3xl)
- **Logo**: Kapak üzerinde sol alta taşan 80x80 rounded-2xl avatar
- **Kulüp Adı + Kategori Badge**: Logo yanında
- **İstatistik Chips**: Üye sayısı, Kulüp Puanı, Rütbe (Elmas/Altın/Gümüş/Bronz), Kuruluş Tarihi
- **Kullanıcı Rolü Badge**: Kullanıcının bu kulüpteki rolü (Başkan/Yardımcı/Moderatör/Üye)
- **Aksiyon Butonları** (sağ üst):
  - Yöneticiyse → "Yönet" butonu (`/kuluplerim/yonet/[id]`'ye link)
  - "Kulüpten Ayrıl" butonu (onay dialog'lu)

---

## 2. SOL SIDEBAR (Navigasyon)

StickyBox ile sabit. Mevcut tasarım diline uygun (rounded-3xl, bg-black/5 dark:bg-white/5).

- **Genel Bakış** (varsayılan tab)
- **Sohbet Odası** 💬
- **Etkinlikler** 📅
- **Üyeler** 👥
- **Kütüphane** 📚
- **Liderlik Tablosu** 🏆
- **Kurallar & Bilgi** ℹ️
- **Ayarlar** ⚙️ (sadece yöneticilere görünür)

Alt kısımda:
- "Kulüplerime Dön" linki
- "Kulüp Keşfet" linki

---

## 3. TAB İÇERİKLERİ

### 3.1 — GENEL BAKIŞ (Ana Sayfa / Dashboard)

Kulübün özet bilgilerini gösteren landing tab.

**Bileşenler:**
- **Hoşgeldin Kartı**: "Merhaba {username}, {kulüpAdı} kulübüne hoş geldin!" + kullanıcının rolü + kişisel puan
- **Hızlı İstatistikler Grid** (2x2 veya 4 sütun):
  - Toplam Üye Sayısı
  - Kulüp Puanı
  - Senin Puanın
  - Aktif Etkinlik Sayısı
- **Son Aktiviteler Feed** (son 5-10 aktivite):
  - "Ahmet kulübe katıldı"
  - "Yeni etkinlik oluşturuldu: Şiir Akşamı"
  - "Kütüphaneye yeni eser eklendi"
  - Her aktivite: avatar + isim + aksiyon + zaman (relative time)
- **Yaklaşan Etkinlikler** (sonraki 3 etkinlik kartı)
- **Duyuru Paneli**: Başkanın sabitleyebildiği duyuru kartı (varsa)

---

### 3.2 — SOHBET ODASI 💬

Kulüp içi gerçek zamanlı mesajlaşma alanı.

**Bileşenler:**
- **Mesaj Listesi**: Sohbet baloncukları (avatar + isim + mesaj + saat)
- **Mesaj Giriş Alanı**: Textarea + Gönder butonu (alt kısımda sabit)
- **Rol Rozetleri**: Mesaj yanında kullanıcı rolü gösterimi (Başkan 👑, Yardımcı 🛡️)
- **Mesaj Aksiyonları**: Beğen, Yanıtla (moderatörler için: Sil)

> NOT: İlk aşamada basit mesajlaşma. Sonra WebSocket ile real-time yapılabilir.

---

### 3.3 — ETKİNLİKLER 📅

Kulüp etkinliklerini listeleyen ve katılma imkanı sunan tab.

**Bileşenler:**
- **Etkinlik Kartları**: 
  - Etkinlik adı, açıklama, tarih/saat, konum (online/fiziksel)
  - Katılımcı sayısı / kontenjan
  - Durum badge: "Yaklaşan", "Devam Eden", "Tamamlandı"
  - "Katıl" / "Katılımı İptal Et" butonu
- **Filtre Tabları**: Tümü | Yaklaşan | Tamamlanan
- **Etkinlik Oluştur Butonu** (sadece başkan/yardımcı): Modal veya ayrı form
  - Etkinlik türleri: Okuma Kulübü, Şiir Akşamı, Yazarlık Atölyesi, Kitap Tartışması, Yarışma
- **Boş Durum**: "Henüz etkinlik yok" + açıklayıcı mesaj

---

### 3.4 — ÜYELER 👥

Tüm kulüp üyelerinin listelendiği tab.

**Bileşenler:**
- **Üye Kartları Grid** (3 sütun):
  - Avatar, İsim, Rol badge, Puan, Katılım tarihi
  - Profil linkine yönlendirme
- **Arama Çubuğu**: İsme göre üye arama
- **Filtre**: Tümü | Yöneticiler | Üyeler
- **Yönetici Kartları** (üstte öne çıkan):
  - Başkan ve Yardımcı ayrı highlighted kartlarda

---

### 3.5 — KÜTÜPHANE 📚

Kulübün ortak eser koleksiyonu.

**Bileşenler:**
- **Eser Kartları**: Kitap kapağı, ad, yazar, ekleyen üye, eklenme tarihi
- **Kategori Filtreleri**: Şiir, Roman, Öykü, Deneme vb.
- **"Eser Öner" Butonu**: Üyeler eser önerebilir (moderasyon sonrası eklenir)
- **Okuma Listesi**: Bu ay okunacak kitaplar (başkan tarafından belirlenir)
- **Kulüp Yayınları**: Kulüp adına yayınlanan derlemeler (şiir kitabı vb.)

---

### 3.6 — LİDERLİK TABLOSU 🏆

Üyelerin puan sıralamasını gösteren tab.

**Bileşenler:**
- **Top 3 Podyum**: İlk 3 üye özel büyük kartlarda (altın/gümüş/bronz)
- **Sıralama Listesi**: Tüm üyeler puan sırasıyla
  - Sıra, Avatar, İsim, Puan, Rütbe rozeti, Trend (↑↓)
- **Kişisel Durum Kartı**: "Sen X. sıradasın — Y puan ile Z rütbesindesin"
- **Puan Kazanma Yolları**: Bilgilendirme kartı (etkinliklere katıl, sohbette aktif ol, görev tamamla)

---

### 3.7 — KURALLAR & BİLGİ ℹ️

Kulüp hakkında statik bilgilerin gösterildiği tab.

**Bileşenler:**
- **Kulüp Açıklaması**: Uzun açıklama metni
- **Kurallar Listesi**: Numaralı kurallar (markdown render)
- **Kulüp Bilgileri**: Kuruluş tarihi, Gizlilik durumu, Kapasite, Kategori
- **Yönetim Kadrosu**: Başkan + Yardımcı bilgi kartları
- **Rozetler/Başarılar**: Kulübün kazandığı rozetler

---

## 4. SAĞ SIDEBAR (Bilgi Paneli)

StickyBox ile sabit.

- **Kişisel Durum Kartı**:
  - Kullanıcının puanı, rütbesi, katılım tarihi
  - İlerleme çubuğu (bir sonraki rütbeye kalan puan)
- **Aktif Üyeler** (online göstergesi — sonraki fazda):
  - Son aktif 5 üyenin avatarları
- **Hızlı Eylemler**:
  - Sohbete Git
  - Etkinliklere Bak
  - Eser Öner
- **Kulüp Rozeti**: Kulüp seviye rozeti görseli

---

## 5. ÖNCELİK SIRASI (Geliştirme Fazları)

### Faz 1 — MVP (Öncelikli)
1. Sayfa yapısı + Header + Sol/Sağ sidebar
2. Genel Bakış tab'ı (istatistikler + son aktiviteler)
3. Üyeler tab'ı
4. Kurallar & Bilgi tab'ı
5. API: `/api/clubs/[id]` — kulüp detay endpoint'i

### Faz 2 — İletişim
6. Sohbet Odası (basit mesajlaşma — DB-based polling)
7. Etkinlikler tab'ı + etkinlik CRUD

### Faz 3 — Zenginleştirme
8. Kütüphane tab'ı
9. Liderlik Tablosu
10. Puan sistemi entegrasyonu
11. Duyuru sistemi

### Faz 4 — İleri Özellikler
12. Real-time sohbet (WebSocket)
13. Bildirim entegrasyonu
14. Kulüp rozet/başarı sistemi
15. Başkan seçimi mekanizması

---

## 6. GEREKLİ API ENDPOINT'LERİ

| Endpoint | Method | Açıklama |
|---|---|---|
| `/api/clubs/[id]` | GET | Kulüp detay + üyeler + istatistikler |
| `/api/clubs/[id]/messages` | GET/POST | Sohbet mesajları |
| `/api/clubs/[id]/events` | GET/POST | Etkinlik CRUD |
| `/api/clubs/[id]/events/[eventId]/join` | POST | Etkinliğe katıl/ayrıl |
| `/api/clubs/[id]/library` | GET/POST | Kütüphane CRUD |
| `/api/clubs/[id]/leaderboard` | GET | Puan sıralaması |
| `/api/clubs/[id]/leave` | POST | Kulüpten ayrıl |
| `/api/clubs/[id]/activity` | GET | Son aktivite feed |

---

## 7. GEREKLİ PRİSMA SCHEMA GÜNCELLEMELERİ

- `ClubMessage` modeli (sohbet için)
- `ClubEvent` modeli (etkinlikler için)
- `ClubEventParticipant` modeli (etkinlik katılımı)
- `ClubLibraryItem` modeli (kütüphane)
- `ClubActivity` modeli (aktivite log)
- `ClubAnnouncement` modeli (duyurular)

---

# GENEL ÖZELLİKLER

- 
















# KULÜPLER İÇİN YAPILACAKLAR

- Kulüplerin kendi içlerinde sohbet odaları olcak. 
- kulüplerde puan sistemi olacak. kazandıkları puanla özel profil rütbeleri kazanacaklar. üyelerin profilinde kulüp rozeti gözükecek.
- kulüpler yaptıkları görevlerden kazandıkları rozetleri kulüp ana sayfasında sergileyebilecek.
- kulüpler yaptıkları etkinlikler ve görevlere göre puan kazanacak.
- hangisinde iletişim fazla ise o kadar puan katsayısı artacak.
- düşük puanlı kulüplerin yöneticileri 1 uyarıdan sonra değiştirilecek.
- eğer başkan 1 ay boyunca hiç aktif olmazsa veya etkinlik açmazsa, yardımcıyı başkan yap başkanı düşür. kulüp puanı belli bir seviyenin altına düşerse kullanıcılara "Yeni Başkan Seçimi Başlat" seçeneği sunulacak ve yeni başkan seçilecek.
- kulüplerin kendilerinen özel başvuru sayfaları olacak. dilerseler kriterlerle kullanıcı alımı yapabilirler. davetiye sistemi ile de kullanıcı alabilirler. bu başvuru sayfaları hem admin panelinden yönetilecek hemde kulüp yöneticileri tarafından ayrı sayfada yönetilecek.
- başkan çeşitli etkinlikler oluşturabilir mesela kütüphaneye seçmeler şiir kitabı yayınlayacağız bana şiirlerini gönder gibi. başkanda bu şiirleri seçip kütüphaneden kulüp adına bir şiir kitabı yayınlayabilir
- kulüp sıralamaları olacak.  