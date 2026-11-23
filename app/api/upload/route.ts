// app/api/upload/route.ts
import { NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import { prisma } from '@/lib/prisma';
import { requireBrowserSession } from "@/lib/api-gateway/session";

// Klasör oluşturma fonksiyonu
async function ensureDirectoryExists(dirPath: string) {
  try {
    await fs.promises.access(dirPath);
  } catch {
    // Klasör yoksa oluştur
    await mkdir(dirPath, { recursive: true });
  }
}

export async function POST(request: Request) {
  const authCheck = await requireBrowserSession();
  if (authCheck.error) return authCheck.error;

  try {
    const formData = await request.formData();
    const image = formData.get('image') as File;
    const entityId = formData.get('entityId') as string;
    const entityType = formData.get('entityType') as string;
    const purpose = formData.get('purpose') as string;

    if (!image || !entityId || !entityType || !purpose) {
      return NextResponse.json({ 
        success: false, 
        error: 'Eksik bilgi: resim, entityId, entityType ve purpose gerekli' 
      }, { status: 400 });
    }

    // Dosya boyutunu kontrol et (örn: 5MB)
    const MAX_SIZE = 5 * 1024 * 1024; // 5MB
    if (image.size > MAX_SIZE) {
      return NextResponse.json({ success: false, error: 'Dosya boyutu çok büyük (max 5MB)' }, { status: 400 });
    }

    // Dosya uzantısını kontrol et
    const fileBuffer = await image.arrayBuffer();
    const buffer = Buffer.from(fileBuffer);
    const fileName = image.name;
    const fileExt = path.extname(fileName).toLowerCase();
    
    // İzin verilen uzantılar
    const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
    if (!allowedExtensions.includes(fileExt)) {
      return NextResponse.json({ success: false, error: 'Geçersiz dosya formatı' }, { status: 400 });
    }

    // Benzersiz dosya adı oluştur
    const uniqueFileName = `${uuidv4()}${fileExt}`;
    
    // Klasör yolu
    const uploadDir = path.join(process.cwd(), 'public', 'uploads');
    
    // Klasörün var olduğundan emin ol
    await ensureDirectoryExists(uploadDir);
    
    // Dosyayı kaydet
    await writeFile(path.join(uploadDir, uniqueFileName), buffer);
      // URL'yi oluştur
    const imageUrl = `/uploads/${uniqueFileName}`;

    // Prisma ile resim bilgilerini kaydet
    const savedImage = await prisma.image.create({
      data: {
        url: imageUrl,
        fileName: uniqueFileName,
        entityId,
        entityType,
        purpose
      }
    });

    return NextResponse.json({ 
      success: true, 
      url: imageUrl,
      image: savedImage 
    });
  } catch (error) {
    console.error('Resim yükleme hatası:', error);
    return NextResponse.json({ success: false, error: 'Sunucu hatası: ' + (error as Error).message }, { status: 500 });
  }
}