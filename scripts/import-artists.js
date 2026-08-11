const fs = require('fs');
const path = require('path');
const axios = require('axios');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Helper to determine file extension from URL or Content-Type
function getExtension(url, contentType) {
  if (contentType) {
    if (contentType.includes('jpeg') || contentType.includes('jpg')) return '.jpg';
    if (contentType.includes('png')) return '.png';
    if (contentType.includes('webp')) return '.webp';
    if (contentType.includes('gif')) return '.gif';
  }
  const match = url.match(/\.(jpg|jpeg|png|webp|gif)($|\?)/i);
  if (match) return `.${match[1].toLowerCase()}`;
  return '.jpg'; // default
}

// Download image, save to public/uploads, and register in Image table for Admin Management
async function downloadSaveAndRegisterImage({ url, filenamePrefix, entityId, entityType, purpose }) {
  if (!url || typeof url !== 'string' || url === 'Bulunamadı.' || !url.startsWith('http')) {
    return null;
  }

  try {
    const response = await axios({
      url,
      method: 'GET',
      responseType: 'arraybuffer',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8'
      },
      timeout: 15000
    });

    const contentType = response.headers['content-type'];
    const ext = getExtension(url, contentType);
    const fileName = `${filenamePrefix}${ext}`;
    const uploadsDir = path.join(__dirname, '../public/uploads');
    
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const filePath = path.join(uploadsDir, fileName);
    fs.writeFileSync(filePath, response.data);

    const imageUrl = `/uploads/${fileName}`;

    // Register or update in Prisma Image model (Admin Media Management)
    const existingImage = await prisma.image.findFirst({
      where: { url: imageUrl }
    });

    if (existingImage) {
      await prisma.image.update({
        where: { id: existingImage.id },
        data: {
          fileName,
          entityId,
          entityType,
          purpose,
          updatedAt: new Date()
        }
      });
    } else {
      await prisma.image.create({
        data: {
          url: imageUrl,
          fileName,
          entityId,
          entityType,
          purpose
        }
      });
    }

    console.log(`  [Görsel Yüklendi ve Admin Paneline Kaydedildi] ${imageUrl} (${purpose})`);
    return imageUrl;
  } catch (err) {
    console.warn(`  [Görsel İndirme Uyarısı] ${url} indirilemedi (${err.message}). Orijinal URL saklanıyor.`);
    return url; // Fallback to remote URL if download fails
  }
}

async function importArtistData(item) {
  const rawId = item.id || item.isim || 'artist_' + Date.now();
  // Sanitize ID for database key and file naming
  const artistId = String(rawId).trim().replace(/[\s\/\\]+/g, '_');
  const artistName = item.isim ? String(item.isim).trim() : artistId;

  console.log(`\n-----------------------------------`);
  console.log(`Processing artist: "${artistName}" (ID: ${artistId})`);

  // Download Icon (Profile Image) and Register in DB
  let localIcon = null;
  if (item.icon) {
    console.log(`Downloading profile icon...`);
    localIcon = await downloadSaveAndRegisterImage({
      url: item.icon,
      filenamePrefix: `artist_${artistId}_icon`,
      entityId: artistId,
      entityType: 'artist',
      purpose: 'profile'
    });
  }

  // Download Gallery Images and Register in DB
  const galleryUrls = [item.resim_1, item.resim_2, item.resim_3].filter(
    url => url && typeof url === 'string' && url !== 'Bulunamadı.'
  );

  const localGallery = [];
  for (let i = 0; i < galleryUrls.length; i++) {
    console.log(`Downloading gallery image ${i + 1}/${galleryUrls.length}...`);
    const savedPath = await downloadSaveAndRegisterImage({
      url: galleryUrls[i],
      filenamePrefix: `artist_${artistId}_gallery_${i + 1}`,
      entityId: artistId,
      entityType: 'artist',
      purpose: 'gallery'
    });
    if (savedPath) localGallery.push(savedPath);
  }

  // Process Sources (Kaynakça)
  const sources = [];
  for (let i = 1; i <= 5; i++) {
    const rawTitle = item[`kaynakca_${i}`];
    const rawPath = item[`kaynakca_${i}d`];

    if (rawTitle && typeof rawTitle === 'string' && rawTitle !== 'Bulunamadı.') {
      const title = rawTitle.trim();
      let url = title;

      if (rawPath && typeof rawPath === 'string' && rawPath !== 'Bulunamadı.') {
        const cleanPath = rawPath.trim();
        if (cleanPath.startsWith('http://') || cleanPath.startsWith('https://')) {
          url = cleanPath;
        } else if (cleanPath.startsWith('/')) {
          url = (title.startsWith('http') ? title : `https://${title}`) + cleanPath;
        } else {
          url = cleanPath;
        }
      } else {
        if (!url.startsWith('http://') && !url.startsWith('https://')) {
          url = `https://${url}`;
        }
      }

      sources.push({
        source: url,
        source_des: title
      });
    }
  }

  // Map to Artist database schema
  const artistData = {
    id: artistId,
    name: artistName,
    image: localIcon,
    gallery: localGallery.length > 0 ? localGallery : null,
    content_tr: item.tall_des_tr1 && item.tall_des_tr1 !== 'Bulunamadı.' ? item.tall_des_tr1 : null,
    content_en: item.tall_des_en1 && item.tall_des_en1 !== 'Bulunamadı.' ? item.tall_des_en1 : null,
    content_edb: item.edb_ks && item.edb_ks !== 'Bulunamadı.' ? item.edb_ks : (item.edb_ks_tr || null),
    content_edb_en: item.edb_ks_en && item.edb_ks_en !== 'Bulunamadı.' ? item.edb_ks_en : null,
    source: sources.length > 0 ? sources : null,
    isPublished: true,
    lastUpdateUser: { userId: 'system', userName: 'Sistem / Admin' }
  };

  // Save/Update in Database
  const upserted = await prisma.artist.upsert({
    where: { id: artistId },
    update: artistData,
    create: artistData
  });

  console.log(`✅ Artist successfully imported into Database: ${upserted.name} (${upserted.id})`);
  return upserted;
}

async function main() {
  const jsonPath = process.argv[2] || path.join(__dirname, '../ornek.json');
  if (!fs.existsSync(jsonPath)) {
    console.error(`Dosya bulunamadı: ${jsonPath}`);
    process.exit(1);
  }

  console.log(`Reading dataset from: ${jsonPath}`);
  const rawData = fs.readFileSync(jsonPath, 'utf-8');
  let data;
  try {
    data = JSON.parse(rawData);
  } catch (err) {
    console.warn(`[JSON Uyarısı] Doğrudan JSON ayrıştırma başarısız oldu (${err.message}). Otomatik düzeltme deneniyor...`);
    let trimmed = rawData.trim();
    if (!trimmed.startsWith('[')) trimmed = '[' + trimmed;
    if (!trimmed.endsWith(']')) trimmed = trimmed + ']';
    
    try {
      data = JSON.parse(trimmed);
      console.log(`[JSON Düzeltildi] Köşeli parantezler ([ ]) otomatik tamamlandı.`);
    } catch (err2) {
      console.error(`JSON Ayrıştırma Hatası: ${err.message}`);
      process.exit(1);
    }
  }

  const items = Array.isArray(data) ? data : [data];
  console.log(`Total ${items.length} artist(s) found in JSON dataset.`);

  for (const item of items) {
    await importArtistData(item);
  }

  console.log(`\n🎉 Import process completed successfully for ${items.length} artist(s)!`);
}

main()
  .catch(err => {
    console.error(`Import Error:`, err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
