const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const admin = await prisma.user.findFirst({
    where: { isAdmin: true }
  });

  if (!admin) {
    console.error('❌ Admin kullanıcı bulunamadı!');
    return;
  }

  const slug = 'seviye-sistemi-yeniden-tasarlandi';

  const existing = await prisma.siteUpdate.findUnique({ where: { slug } });
  if (existing) {
    console.log('⚠️  Bu güncelleme zaten mevcut, atlanıyor.');
    return;
  }

  await prisma.siteUpdate.create({
    data: {
      title: '⚔️ Seviye & Puan Sistemi Yeniden Tasarlandı',
      slug,
      excerpt: 'Kullanıcı istatistik ekranındaki score ve başarım puanları artık birbirinden bağımsız. Seviye sistemi katlanarak zorlaşıyor.',
      content: `# ⚔️ Seviye & Puan Sistemi Yeniden Tasarlandı

Kullanıcı profilindeki istatistik ve seviye sistemi bu güncellemeyle köklü biçimde değiştirildi. Hem daha adil hem de daha anlamlı bir ilerleme deneyimi sunmak için üç ayrı iyileştirme yapıldı.

---

## 🔀 Score ve Başarım Puanı Ayrıldı

Daha önce bir başarım kazanıldığında hem **score** hem de **achievementScore** aynı anda artıyordu. Artık bu iki değer tamamen bağımsız:

- **Score** → Edit onayları, içerik katkıları gibi aktif katılımla kazanılır.
- **Başarım Puanı** → Yalnızca başarımlar açıldığında artar.
- **Seviye & XP** → İkisinin toplamından hesaplanır.

Bu sayede editöryel katkıda bulunan kullanıcılar ile pasif başarım toplayanlar arasındaki fark anlamlı hâle geldi.

---

## 📈 Katlanmalı Seviye Sistemi

Eski sistem her 100 puana bir seviye veriyordu; bu da sistemi aşırı kolay kılıyordu. Yeni sistemde her seviye bir öncekinden **%30 daha fazla XP** gerektiriyor:

| Seviye | Gereken Toplam XP |
|--------|-------------------|
| 2      | 120               |
| 3      | 276               |
| 4      | 479               |
| 5      | 743               |
| 6      | 1.086             |
| 7      | 1.532             |

Tüm mevcut başarımlar tamamlandığında yaklaşık **seviye 6** ulaşılabilir. Daha yüksek seviyelere çıkmak için başarımların ötesinde aktif katkı gerekiyor.

---

## ✏️ Edit Red Cezası Azaltıldı

Bir kullanıcının düzenlemesi reddedildiğinde kesilen puan miktarı güncellendi:

- **Eskiden:** Onay puanının **1/5'i** kesiliyordu.  
- **Artık:** Onay puanının **1/2'si** kesilir.

Bu değişiklik, reddedilen düzenlemelerin kullanıcıları fazla caydırmaması amacıyla yapıldı.

---

Görüş ve önerilerinizi [iletişim](/iletisim) sayfasından bize iletebilirsiniz.`,
      category: 'IMPROVEMENT',
      version: 'v1.3.0',
      tags: 'seviye,puan,başarım,xp,denge,güncelleme',
      isPublished: true,
      isPinned: false,
      publishedAt: new Date(),
      authorId: admin.id
    }
  });

  console.log('✅ Güncelleme yazısı eklendi.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
