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

    console.log(`  [Kapak Görseli Yüklendi & Admin Paneline Kaydedildi] ${imageUrl}`);
    return imageUrl;
  } catch (err) {
    console.warn(`  [Görsel İndirme Uyarısı] ${url} indirilemedi (${err.message}). Orijinal URL saklanıyor.`);
    return url; // Fallback to remote URL if download fails
  }
}

async function findOrCreateArtist(authorNameRaw) {
  if (!authorNameRaw || authorNameRaw === 'Bulunamadı.') return null;
  
  const cleanName = authorNameRaw.replace(/\s+/g, ' ').trim();
  const sanitizedId = cleanName.replace(/[\s\/\\]+/g, '_');

  // 1. Direct ID match
  let artist = await prisma.artist.findUnique({ where: { id: sanitizedId } });
  if (artist) return artist;

  // 2. Direct Name match
  artist = await prisma.artist.findFirst({ where: { name: cleanName } });
  if (artist) return artist;

  // 3. Loose Name match
  const allArtists = await prisma.artist.findMany({ select: { id: true, name: true } });
  artist = allArtists.find(a => {
    const normA = a.name.replace(/\s+/g, ' ').toLowerCase();
    const normTarget = cleanName.toLowerCase();
    return normA === normTarget || normA.includes(normTarget) || normTarget.includes(normA);
  });

  if (artist) return artist;

  // 4. If not found, create a new artist so book relation doesn't fail
  console.log(`  [Sanatçı Bulunamadı, Yeni Oluşturuluyor] "${cleanName}" (ID: ${sanitizedId})`);
  return await prisma.artist.create({
    data: {
      id: sanitizedId,
      name: cleanName,
      isPublished: true,
      lastUpdateUser: { userId: 'system', userName: 'Sistem / Admin' }
    }
  });
}

async function importBookData(item) {
  const bookName = item.eserisim ? item.eserisim.replace(/\s+/g, ' ').trim() : 'İsimsiz Eser';
  const rawId = item.id || bookName || 'book_' + Date.now();
  const bookId = String(rawId).trim().replace(/[\s\/\\]+/g, '_');

  console.log(`\n-----------------------------------`);
  console.log(`Processing book: "${bookName}" (ID: ${bookId})`);

  // Match or create artist relation
  const artist = await findOrCreateArtist(item.eseryazar);
  if (!artist) {
    console.error(`❌ Skipped "${bookName}": Valid artist could not be found or created.`);
    return null;
  }
  console.log(`  Linked to Artist: "${artist.name}" (${artist.id})`);

  // Download Book Cover Image
  let localCover = null;
  if (item.eserimg) {
    console.log(`Downloading book cover image...`);
    localCover = await downloadSaveAndRegisterImage({
      url: item.eserimg,
      filenamePrefix: `book_${bookId}_cover`,
      entityId: bookId,
      entityType: 'book',
      purpose: 'cover'
    });
  }

  // Map to Book database schema
  const bookData = {
    id: bookId,
    name: bookName,
    image: localCover,
    content: item.esericerik && item.esericerik !== 'Bulunamadı.' ? item.esericerik.trim() : null,
    content_info: item.eserbilgi && item.eserbilgi !== 'Bulunamadı.' ? item.eserbilgi.trim() : null,
    content_summary: item.eserozet && item.eserozet !== 'Bulunamadı.' ? item.eserozet.trim() : null,
    content_section: item.eserkesit && item.eserkesit !== 'Bulunamadı.' ? item.eserkesit.trim() : null,
    content_critism: item.eserelestiri && item.eserelestiri !== 'Bulunamadı.' ? item.eserelestiri.trim() : null,
    content_edb: item.eseredb && item.eseredb !== 'Bulunamadı.' ? item.eseredb.trim() : null,
    book_type: item.esertur && item.esertur !== 'Bulunamadı.' ? item.esertur.trim() : null,
    book_date: item.esertarih && item.esertarih !== 'Bulunamadı.' ? String(item.esertarih).trim() : null,
    artistId: artist.id,
    isPublished: true,
    lastUpdateUser: { userId: 'system', userName: 'Sistem / Admin' }
  };

  // Upsert in Prisma Database
  const upserted = await prisma.book.upsert({
    where: { id: bookId },
    update: bookData,
    create: bookData
  });

  console.log(`✅ Book successfully imported into Database: ${upserted.name} (${upserted.id})`);
  return upserted;
}

async function main() {
  const jsonPath = process.argv[2] || path.join(__dirname, '../ornek.json');
  if (!fs.existsSync(jsonPath)) {
    console.error(`Dosya bulunamadı: ${jsonPath}`);
    process.exit(1);
  }

  console.log(`Reading book dataset from: ${jsonPath}`);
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
  console.log(`Total ${items.length} book(s) found in JSON dataset.`);

  for (const item of items) {
    await importBookData(item);
  }

  console.log(`\n🎉 Book import process completed successfully for ${items.length} book(s)!`);
}

main()
  .catch(err => {
    console.error(`Book Import Error:`, err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
