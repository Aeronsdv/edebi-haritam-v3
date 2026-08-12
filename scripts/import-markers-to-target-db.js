const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

async function main() {
  const jsonPath = path.join(__dirname, 'markers_export.json');

  if (!fs.existsSync(jsonPath)) {
    console.error(`❌ Dosya bulunamadı: ${jsonPath}`);
    process.exit(1);
  }

  console.log('📥 Marker verileri okunuyor...');
  const rawData = fs.readFileSync(jsonPath, 'utf-8');
  const markers = JSON.parse(rawData);

  console.log(`🚀 Toplam ${markers.length} marker hedef veritabanına aktarılıyor...`);

  let count = 0;
  for (const item of markers) {
    // Artist ilişkisi varsa ve hedef DB'de yoksa artistId'yi null yapalım ki hata vermesin
    let validArtistId = item.artistId;
    if (validArtistId) {
      const artistExists = await prisma.artist.findUnique({
        where: { id: validArtistId },
      });
      if (!artistExists) {
        validArtistId = null;
      }
    }

    await prisma.marker.upsert({
      where: { id: item.id },
      update: {
        title: item.title,
        description: item.description,
        lat: item.lat,
        lng: item.lng,
        category: item.category,
        image: item.image,
        artistId: validArtistId,
      },
      create: {
        id: item.id,
        title: item.title,
        description: item.description,
        lat: item.lat,
        lng: item.lng,
        category: item.category,
        image: item.image,
        artistId: validArtistId,
        createdAt: item.createdAt ? new Date(item.createdAt) : undefined,
        updatedAt: item.updatedAt ? new Date(item.updatedAt) : undefined,
      },
    });
    count++;
  }

  console.log(`✅ ${count} marker hedef veritabanına aktarıldı!`);
}

main()
  .catch((e) => {
    console.error('❌ Hata oluştu:', e);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
