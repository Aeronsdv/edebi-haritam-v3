const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const achievements = [
  {
    name: 'İlk Adım',
    description: 'İlk sanatçıyı inceledin.',
    icon: 'Users',
    category: 'EXPLORATION',
    rarity: 'COMMON',
    points: 10,
    criteria: { type: 'VIEW_ARTIST', count: 1 },
  },
  {
    name: 'Kitap Kurdu Başlangıç',
    description: 'İlk eserini inceledin.',
    icon: 'BookOpen',
    category: 'EXPLORATION',
    rarity: 'COMMON',
    points: 10,
    criteria: { type: 'VIEW_BOOK', count: 1 },
  },
  {
    name: 'Sanat Aşığı',
    description: '10 farklı sanatçıyı inceledin.',
    icon: 'Palette',
    category: 'EXPLORATION',
    rarity: 'RARE',
    points: 50,
    criteria: { type: 'VIEW_ARTIST', count: 10 },
  },
  {
    name: 'Edebiyat Kaşifi',
    description: '10 farklı eseri inceledin.',
    icon: 'BookOpen',
    category: 'EXPLORATION',
    rarity: 'RARE',
    points: 50,
    criteria: { type: 'VIEW_BOOK', count: 10 },
  },
  {
    name: 'Rota Ustası',
    description: 'İlk rotanı oluşturdun.',
    icon: 'MapPin',
    category: 'CREATION',
    rarity: 'RARE',
    points: 50,
    criteria: { type: 'CREATE_ROUTE', count: 1 },
  },
  {
    name: 'Koleksiyoncu',
    description: 'İlk koleksiyonunu oluşturdun.',
    icon: 'Library',
    category: 'CREATION',
    rarity: 'RARE',
    points: 50,
    criteria: { type: 'CREATE_COLLECTION', count: 1 },
  },
  {
    name: 'Sadık Okuyucu',
    description: 'Üst üste 3 gün giriş yaptın.',
    icon: 'Calendar',
    category: 'LOYALTY',
    rarity: 'RARE',
    points: 30,
    criteria: { type: 'LOGIN_STREAK', count: 3 },
  },
  {
    name: 'Beta Öncüsü',
    description: 'Beta sürecinde aramıza katıldın.',
    icon: 'Award',
    category: 'SPECIAL',
    rarity: 'EPIC',
    points: 100,
    criteria: { type: 'SPECIAL', id: 'BETA_TESTER' },
  },
];

async function main() {
  console.log('Start seeding achievements...');

  for (const achievement of achievements) {
    const existing = await prisma.achievement.findUnique({
      where: { name: achievement.name },
    });

    if (!existing) {
      await prisma.achievement.create({
        data: achievement,
      });
      console.log(`Created achievement: ${achievement.name}`);
    } else {
      await prisma.achievement.update({
        where: { name: achievement.name },
        data: achievement,
      });
      console.log(`Updated achievement: ${achievement.name}`);
    }
  }

  console.log('Seeding finished.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
