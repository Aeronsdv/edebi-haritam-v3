const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const admin = await prisma.user.findFirst({
    where: { isAdmin: true }
  });

  if (!admin) {
    console.error("Admin user not found. Can't post update.");
    process.exit(1);
  }

  const markdownContent = `
Uzun bir aradan sonra kullanıcı profilleri ve etkileşimleri için kapsamlı bir güncellemeyi yayına alıyoruz. Edebi Haritam deneyiminizi çok daha iyi bir boyuta taşıyacak yenilikler şu şekilde:

### Neler Değişti?

- **Modern Profil Arayüzü:** Kullanıcı profil sayfası güncellendi. Banner tasarımı, avatar konumlandırması ve rozet görünümleri ile çok daha estetik ve interaktif bir arayüze geçildi. (Artık yöneticilerin profil fotoğraflarında altın görünümlü kral tacı var! 👑)
- **👥 Takipleşme Sistemi:** Artık ilginizi çeken edebiyatseverleri, öğretmenleri veya editörleri takip edebilirsiniz! Yeni nesil içeriklerini anında keşfetmek için takip etmeyi unutmayın.
- **⭐ Kullanıcı Değerlendirmeleri:** Diğer kullanıcıların profillerine özel yorumlarınızı bırakabilir, 1-5 arası yıldız verip fikirlerinizi açıkça paylaşabilirsiniz. Edebiyatı birlikte paylaşıyoruz, birlikte yorumluyoruz!
- **🔔 Gelişmiş Bildirimler:** Birisi sizi takip ettiğinde ya da profilinize bir değerlendirme bıraktığında artık anında bildirim alacaksınız.
- **Hata Giderimleri:** Mobilde taşan butonların ve profilde içeri doğru büyüyüp sıkışan nesnelerin düzeltilmesi sağlandı.

Yenilenen profil sayfanızı gidip hemen inceleyin ve ilk takipleşmelerinize başlayın!
  `;

  await prisma.siteUpdate.create({
    data: {
      title: 'Edebi Haritam v3.2 - Profil ve Etkileşim Güncellemesi',
      slug: 'edebi-haritam-profil-ve-etkilesim-guncellemesi',
      content: markdownContent.trim(),
      excerpt: 'Yeni modern profil tasarımları, kullanıcı değerlerndirmeleri, yıldız bırakma özelliği ve yepyeni takipleşme sistemi eklendi!',
      category: 'FEATURE',
      version: 'v3.2.0',
      tags: 'profil,takipleşme,değerlendirme,tasarım',
      isPublished: true,
      publishedAt: new Date(),
      authorId: admin.id
    }
  });

  console.log("Update posted successfully!");
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
