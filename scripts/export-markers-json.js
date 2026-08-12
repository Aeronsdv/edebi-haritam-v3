const { PrismaClient } = require('@prisma/client');
const fs = require('fs');

const prisma = new PrismaClient();

async function main() {
  console.log('📦 Marker verileri dışa aktarılıyor...');
  
  const markers = await prisma.marker.findMany({
    select: {
      id: true,
      title: true,
      description: true,
      lat: true,
      lng: true,
      category: true,
      image: true,
      artistId: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  const fileName = 'markers_export.json';
  fs.writeFileSync(fileName, JSON.stringify(markers, null, 2), 'utf-8');

  console.log(`✅ Toplam ${markers.length} marker başarıyla '${fileName}' dosyasına aktarıldı!`);
}

main()
  .catch((e) => {
    console.error('❌ Hata oluştu:', e);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
