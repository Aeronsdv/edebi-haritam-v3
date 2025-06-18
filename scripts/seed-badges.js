const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function seedBadges() {
  const badges = [
    {
      name: 'Yazılımcı',
      description: 'Platformun teknik gelişimine katkıda bulunan yazılım geliştiricisi',
      icon: 'Code',
      color: 'bg-blue-500/15',
      textColor: 'text-blue-500'
    },
    {
      name: 'Tasarımcı',
      description: 'Platform tasarımı ve kullanıcı deneyimine katkıda bulunan tasarımcı',
      icon: 'Palette',
      color: 'bg-pink-500/15',
      textColor: 'text-pink-500'
    },
    {
      name: 'İçerik Editörü',
      description: 'Sanatçı ve eser içeriklerini düzenleyen ve geliştiren katkıcı',
      icon: 'Edit',
      color: 'bg-green-500/15',
      textColor: 'text-green-500'
    },
    {
      name: 'Harita Uzmanı',
      description: 'Coğrafi lokasyonlar ve rotalar konusunda uzman katkıcı',
      icon: 'MapPin',
      color: 'bg-orange-500/15',
      textColor: 'text-orange-500'
    },
    {
      name: 'Topluluk Lideri',
      description: 'Topluluk yönetimi ve etkileşimi konusunda lider rol üstlenen üye',
      icon: 'Users',
      color: 'bg-purple-500/15',
      textColor: 'text-purple-500'
    },
    {
      name: 'Araştırmacı',
      description: 'Edebi tarihe dair derinlemesine araştırma yapan akademik katkıcı',
      icon: 'BookOpen',
      color: 'bg-indigo-500/15',
      textColor: 'text-indigo-500'
    },
    {
      name: 'Beta Tester',
      description: 'Platform geliştirme sürecinde test ve geri bildirim sağlayan katkıcı',
      icon: 'Bug',
      color: 'bg-yellow-500/15',
      textColor: 'text-yellow-500'
    },    {
      name: 'Mentor',
      description: 'Yeni üyelere rehberlik eden deneyimli topluluk üyesi',
      icon: 'GraduationCap',
      color: 'bg-teal-500/15',
      textColor: 'text-teal-500'
    }
  ];

  for (const badge of badges) {
    await prisma.badge.upsert({
      where: { name: badge.name },
      update: badge,
      create: badge
    });
  }

  console.log('Badges seeded successfully!');
}

seedBadges()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
