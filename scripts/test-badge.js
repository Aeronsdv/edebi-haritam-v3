const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function testUserBadge() {
  // İlk kullanıcıyı bulalım
  const user = await prisma.user.findFirst();
  if (!user) {
    console.log('No users found');
    return;
  }

  // İlk badge'i bulalım
  const badge = await prisma.badge.findFirst({
    where: { name: 'Yazılımcı' }
  });
  
  if (!badge) {
    console.log('Badge not found');
    return;
  }

  // Kullanıcıya badge verelim
  try {
    const userBadge = await prisma.userBadge.create({
      data: {
        userId: user.id,
        badgeId: badge.id
      },
      include: {
        badge: true,
        user: {
          select: {
            name: true,
            email: true
          }
        }
      }
    });

    console.log('Badge granted successfully:', userBadge);
  } catch (error) {
    if (error.code === 'P2002') {
      console.log('User already has this badge');
    } else {
      console.error('Error:', error);
    }
  }

  // Tasarımcı badge'i de verelim
  const designerBadge = await prisma.badge.findFirst({
    where: { name: 'Tasarımcı' }
  });
  
  if (designerBadge) {
    try {
      const userBadge2 = await prisma.userBadge.create({
        data: {
          userId: user.id,
          badgeId: designerBadge.id
        }
      });
      console.log('Designer badge granted successfully');
    } catch (error) {
      if (error.code === 'P2002') {
        console.log('User already has designer badge');
      }
    }
  }
}

testUserBadge()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
