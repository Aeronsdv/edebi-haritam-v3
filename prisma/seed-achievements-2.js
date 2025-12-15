const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const achievements = [
  {
    name: 'Rota Mimarı',
    description: '5 farklı rota oluşturdun.',
    icon: 'MapPin',
    category: 'CREATION',
    rarity: 'EPIC',
    points: 100,
    criteria: { type: 'CREATE_ROUTE', count: 5 },
  },
  {
    name: 'Küratör',
    description: '5 farklı koleksiyon oluşturdun.',
    icon: 'Library',
    category: 'CREATION',
    rarity: 'EPIC',
    points: 100,
    criteria: { type: 'CREATE_COLLECTION', count: 5 },
  },
  {
    name: 'Usta Kaşif',
    description: '50 farklı sanatçıyı inceledin.',
    icon: 'Users',
    category: 'EXPLORATION',
    rarity: 'EPIC',
    points: 150,
    criteria: { type: 'VIEW_ARTIST', count: 50 },
  },
  {
    name: 'Edebiyat Profesörü',
    description: '50 farklı eseri inceledin.',
    icon: 'BookOpen',
    category: 'EXPLORATION',
    rarity: 'EPIC',
    points: 150,
    criteria: { type: 'VIEW_BOOK', count: 50 },
  }
];

async function main() {
  console.log('Start seeding additional achievements...');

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
