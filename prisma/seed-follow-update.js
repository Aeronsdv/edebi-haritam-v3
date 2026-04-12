const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    try {
        // Find an admin user to be the author
        const adminUser = await prisma.user.findFirst({
            where: { isAdmin: true }
        });

        if (!adminUser) {
            console.log('Admin kullanıcısı bulunamadı, script iptal ediliyor.');
            return;
        }

        // Gönderilecek markdown içeriği
        const updateContent = `
# Yeni Takipleşme (Follow) Özelliği Yayında! 🎉

Edebi Haritam topluluğunun beklediği etkileşim özellikleri yavaş yavaş şekilleniyor. Bugünden itibaren sevdiğiniz, rotalarını ve koleksiyonlarını yakından takip etmek istediğiniz kullanıcıları doğrudan **takip edebilirsiniz!**

## Neler Yeni?

- **Hızlı Takip Sistemi:** Kullanıcı profillerinde, kullanıcı adı ve katılım tarihinin hemen altında yer alan modern ve kullanışlı buton üzerinden takipleşme işlemlerini anında gerçekleştirebilirsiniz.
- **Akıcı Animasyonlar (Blur Effects):** Takip et / Takibi bırak etkileşimleri sırasında Framer Motion teknolojisi sayesinde pürüzsüz ve bulanıklık (blur) efekti barındıran modern metin ve ikon geçişleri deneyimleyeceksiniz.
- **Takipçi İstatistikleri:** Profil sayfalarında ve kullanıcı listeleme ekranında artık "Takipçi" ve "Takip" sayıları kolay erişilebilir şekilde sergilenmektedir.
- **Anlık Bildirimler:** Birisi sizi takip etmeye başladığında anında platform içi bildirim alırsınız! Böylece kimin size katıldığını anında fark edebilirsiniz.

Bu adım, platform içi sosyal etkileşimi artırmak için attığımız ilk büyük adımlardan biri. Yakında haber akışları ve içerik paylaşımına dair daha fazla yenilik sizi bekliyor. Edebi maceralarınızı sevdiklerinizle paylaşmayı unutmayın!
`;

        // Yeni site update oluştur
        const newUpdate = await prisma.siteUpdate.create({
            data: {
                title: 'Yeni Takipleşme (Follow) Özelliği Yayında!',
                slug: 'yeni-takip-ozelligi',
                content: updateContent.trim(),
                excerpt: 'Kullanıcılar arası etkileşimi artırmak amacıyla yepyeni takipleşme özellikleri ve animasyonlu modern UI eklendi.',
                category: 'FEATURE',
                version: 'v3.1.0', // Veya uygun bir versiyon
                tags: 'sosyal,takipleşme,ui,güncelleme',
                isPublished: true,
                isPinned: false,
                publishedAt: new Date(),
                authorId: adminUser.id
            }
        });

        console.log('Güncelleme başarıyla eklendi:', newUpdate.title);

    } catch (error) {
        console.error('Hata:', error);
    } finally {
        await prisma.$disconnect();
    }
}

main();
