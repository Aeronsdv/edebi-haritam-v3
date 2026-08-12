const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

function getMarkerCategory(description) {
  if (!description || description === 'Bulunamadı.') return 'LIVING_PLACE';
  const desc = description.toLowerCase();
  if (desc.includes('eğitim al') || desc.includes('okud') || desc.includes('fakülte') || desc.includes('üniversite') || desc.includes('okul') || desc.includes('lise')) {
    if (desc.includes('öğretmen') || desc.includes('verdi')) return 'EDUCATION_GIVEN';
    return 'EDUCATION_RECEIVED';
  }
  if (desc.includes('eğitim ver') || desc.includes('öğretmen') || desc.includes('hoca')) return 'EDUCATION_GIVEN';
  if (desc.includes('çalış') || desc.includes('görev') || desc.includes('iş') || desc.includes('konservatuvar')) return 'WORKING_PLACE';
  if (desc.includes('defin') || desc.includes('mezar') || desc.includes('vefat') || desc.includes('ölüm') || desc.includes('kabir')) return 'BURIAL_PLACE';
  if (desc.includes('yaşa') || desc.includes('doğ') || desc.includes('ev') || desc.includes('ikamet')) return 'LIVING_PLACE';
  return 'LIVING_PLACE';
}

function parseGoogleMapsUrl(url) {
  if (!url || typeof url !== 'string' || url === 'Bulunamadı.') return null;
  
  // 1. Google Embed pb format (!2d... !3d...)
  const lngMatch = url.match(/!2d([0-9.-]+)/);
  const latMatch = url.match(/!3d([0-9.-]+)/);
  if (lngMatch && latMatch) {
    const lng = parseFloat(lngMatch[1]);
    const lat = parseFloat(latMatch[1]);
    if (!isNaN(lat) && !isNaN(lng)) {
      return { lat, lng };
    }
  }

  // 2. @lat,lng format
  const atMatch = url.match(/@([0-9.-]+),([0-9.-]+)/);
  if (atMatch) {
    const lat = parseFloat(atMatch[1]);
    const lng = parseFloat(atMatch[2]);
    if (!isNaN(lat) && !isNaN(lng)) {
      return { lat, lng };
    }
  }

  // 3. q=lat,lng or ll=lat,lng format
  const qMatch = url.match(/[?&](?:q|ll)=([0-9.-]+),([0-9.-]+)/);
  if (qMatch) {
    const lat = parseFloat(qMatch[1]);
    const lng = parseFloat(qMatch[2]);
    if (!isNaN(lat) && !isNaN(lng)) {
      return { lat, lng };
    }
  }

  return null;
}

function safeJsonParse(jsonPath) {
  let content = fs.readFileSync(jsonPath, 'utf8').trim();
  if (!content.startsWith('[') && !content.startsWith('{')) {
    content = '[' + content + ']';
  }
  try {
    return JSON.parse(content);
  } catch (e) {
    content = content.replace(/}\s*{/g, '},{');
    if (!content.startsWith('[')) content = '[' + content + ']';
    if (!content.endsWith(']')) content = content + ']';
    return JSON.parse(content);
  }
}

async function main() {
  const jsonFile = process.argv[2] || 'ornek.json';
  const filePath = path.isAbsolute(jsonFile) ? jsonFile : path.join(process.cwd(), jsonFile);

  if (!fs.existsSync(filePath)) {
    console.error(`File not found: ${filePath}`);
    process.exit(1);
  }

  // 1. DELETE ALL EXISTING MARKERS BEFORE RE-IMPORTING
  console.log('Deleting all existing markers from database...');
  const deleted = await prisma.marker.deleteMany({});
  console.log(`Deleted ${deleted.count} existing markers.`);

  console.log(`\nReading dataset for markers from: ${filePath}`);
  const parsedData = safeJsonParse(filePath);
  const rawYazarlar = Array.isArray(parsedData)
    ? parsedData
    : (parsedData.yazarlar || [parsedData]);

  console.log(`Found ${rawYazarlar.length} author records in dataset.`);

  let createdCount = 0;
  let skippedCount = 0;

  for (const yazar of rawYazarlar) {
    const rawName = (yazar.isim || yazar.id || '').trim();
    if (!rawName) continue;

    // Try matching artist in DB by ID or Name
    let artist = null;
    const possibleId = (yazar.id && yazar.id !== 'Bulunamadı.') ? yazar.id.trim() : rawName.replace(/\s+/g, '_');
    
    artist = await prisma.artist.findFirst({
      where: {
        OR: [
          { id: possibleId },
          { id: rawName },
          { name: rawName }
        ]
      }
    });

    if (!artist) {
      // Try fuzzy search by clean name
      const cleanName = rawName.replace(/\s+/g, ' ');
      artist = await prisma.artist.findFirst({
        where: { name: { contains: cleanName } }
      });
    }

    if (!artist) {
      console.warn(`[SKIP] No Artist found in DB for '${rawName}' (ID: ${yazar.id})`);
      skippedCount++;
      continue;
    }

    // Process all map_link1..map_link10 fields
    for (let i = 1; i <= 10; i++) {
      const linkKey = `map_link${i}`;
      const desKey = `mapdes${i}`;
      const linkUrl = yazar[linkKey];
      const desText = yazar[desKey];

      if (!linkUrl || linkUrl === 'Bulunamadı.') continue;

      const coords = parseGoogleMapsUrl(linkUrl);
      if (!coords) {
        console.warn(`[PARSE ERROR] Could not extract lat/lng for ${artist.name} (${linkKey}): ${linkUrl}`);
        continue;
      }

      const rawTitle = (desText && desText !== 'Bulunamadı.') ? desText.trim() : `Lokasyon ${i}`;
      
      // Ensure artist name is prefixed to title if not already included
      const title = rawTitle.toLowerCase().includes(artist.name.toLowerCase().trim())
        ? rawTitle
        : `${artist.name} - ${rawTitle}`;

      const category = getMarkerCategory(rawTitle);
      const description = `${artist.name} adlı sanatçının ${rawTitle.toLowerCase()} konumu.`;

      await prisma.marker.create({
        data: {
          title,
          description,
          lat: coords.lat,
          lng: coords.lng,
          category,
          artistId: artist.id,
          image: artist.image
        }
      });
      createdCount++;
      console.log(`[CREATED] ${title} (${coords.lat}, ${coords.lng}) [${category}]`);
    }
  }

  console.log(`\n==========================================`);
  console.log(`Marker Re-Import Complete!`);
  console.log(`Created: ${createdCount} markers`);
  console.log(`Skipped Artists: ${skippedCount}`);
  console.log(`==========================================\n`);
}

main()
  .catch((e) => {
    console.error('Error during marker import:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
