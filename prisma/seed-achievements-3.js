const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const achievements = [
  {
    name: 'Haftalık Müdavim',
    description: 'Üst üste 7 gün giriş yaptın.',
    icon: 'Calendar',
    category: 'LOYALTY',
    rarity: 'RARE',
    points: 100,
    criteria: { type: 'LOGIN_STREAK', count: 7 },
  },
  {
    name: 'Aylık Ziyaretçi',
    description: 'Üst üste 30 gün giriş yaptın.',
    icon: 'Calendar',
    category: 'LOYALTY',
    rarity: 'EPIC',
    points: 500,
    criteria: { type: 'LOGIN_STREAK', count: 30 },
  },
  {
    name: 'Beta Öncüsü',
    description: 'Beta sürecinde aramıza katıldın.',
    icon: 'Award',
    category: 'SPECIAL',
    rarity: 'LEGENDARY',
    points: 250,
    criteria: { type: 'SPECIAL', id: 'BETA_TESTER' },
  }
];

async function main() {
  console.log('Start seeding loyalty achievements...');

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
