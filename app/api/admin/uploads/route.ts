import { NextRequest, NextResponse } from 'next/server';
import { logAdminAction } from "@/lib/admin-log";
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import fs from 'fs/promises';
import path from 'path';

// GET - Tüm görselleri getir + orphan tespiti
export async function GET() {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user?.email) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const user = await prisma.user.findUnique({
            where: { email: session.user.email },
            select: { isAdmin: true },
        });

        if (!user?.isAdmin) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        // Tüm görselleri çek
        const images = await prisma.image.findMany({
            orderBy: { createdAt: 'desc' },
        });

        // Orphan tespiti: entity'lerin hâlâ var olup olmadığını kontrol et
        const entityChecks = new Map<string, Set<string>>();
        for (const img of images) {
            const normalizedType = img.entityType.toLowerCase();
            if (!entityChecks.has(normalizedType)) {
                entityChecks.set(normalizedType, new Set());
            }
            entityChecks.get(normalizedType)!.add(img.entityId);
        }

        const existingEntities = new Set<string>();

        // Her entity türü için kontrol - case-insensitive
        const checkEntity = async (type: string, finder: (ids: string[]) => Promise<{ id: string }[]>) => {
            const ids = entityChecks.get(type) || new Set<string>();
            if (ids.size > 0) {
                const found = await finder(Array.from(ids));
                found.forEach((e) => existingEntities.add(`${type}:${e.id}`));
            }
        };

        await checkEntity('artist', (ids) => prisma.artist.findMany({ where: { id: { in: ids } }, select: { id: true } }));
        await checkEntity('book', (ids) => prisma.book.findMany({ where: { id: { in: ids } }, select: { id: true } }));
        await checkEntity('marker', (ids) => prisma.marker.findMany({ where: { id: { in: ids } }, select: { id: true } }));
        await checkEntity('news', async (ids) => {
            // News görselleri entityId olarak slug kullanıyor, bu yüzden hem id hem slug ile kontrol et
            const byId = await prisma.news.findMany({ where: { id: { in: ids } }, select: { id: true } });
            const foundIds = new Set(byId.map(n => n.id));
            const remainingIds = ids.filter(id => !foundIds.has(id));
            if (remainingIds.length > 0) {
                const bySlug = await prisma.news.findMany({ where: { slug: { in: remainingIds } }, select: { slug: true } });
                // slug ile bulunanları da entityId olarak döndür
                return [...byId, ...bySlug.map(n => ({ id: n.slug }))];
            }
            return byId;
        });
        await checkEntity('user', (ids) => prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true } }));
        await checkEntity('community_post', (ids) => (prisma as any).communityPost.findMany({ where: { id: { in: ids } }, select: { id: true } }));
        await checkEntity('club', async (ids) => {
            const byId = await prisma.club.findMany({ where: { id: { in: ids } }, select: { id: true } });
            const foundIds = new Set(byId.map(c => c.id));
            const remainingIds = ids.filter(id => !foundIds.has(id));
            if (remainingIds.length > 0) {
                const bySlug = await prisma.club.findMany({ where: { slug: { in: remainingIds } }, select: { slug: true } });
                return [...byId, ...bySlug.map(c => ({ id: c.slug }))];
            }
            return byId;
        });
        await checkEntity('badge', (ids) => (prisma as any).badge.findMany({ where: { id: { in: ids } }, select: { id: true } }));
        await checkEntity('route', (ids) => prisma.route.findMany({ where: { id: { in: ids } }, select: { id: true } }));
        await checkEntity('collection', (ids) => prisma.collection.findMany({ where: { id: { in: ids } }, select: { id: true } }));

        // Stale tespiti: aynı entityId+entityType+purpose kombinasyonunda
        // birden fazla görsel varsa en yenisi hariç diğerleri stale
        // NOT: gallery gibi birden fazla görsel içermesi gereken purpose'lar hariç tutuluyor
        const multiImagePurposes = ['gallery', 'galeri', 'slider', 'carousel'];
        const groupedImages = new Map<string, typeof images>();
        for (const img of images) {
            // Çoklu görsel içeren purpose'ları stale kontrolünden hariç tut
            if (multiImagePurposes.includes(img.purpose.toLowerCase())) continue;
            const key = `${img.entityType.toLowerCase()}:${img.entityId}:${img.purpose.toLowerCase()}`;
            if (!groupedImages.has(key)) {
                groupedImages.set(key, []);
            }
            groupedImages.get(key)!.push(img);
        }

        const staleIds = new Set<string>();
        for (const [, group] of groupedImages) {
            if (group.length > 1) {
                // createdAt'e göre sırala, en yeniyi tut, diğerlerini stale yap
                const sorted = group.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
                for (let i = 1; i < sorted.length; i++) {
                    staleIds.add(sorted[i].id);
                }
            }
        }

        // Gallery stale tespiti: Artist'in gallery JSON array'inde
        // artık referans edilmeyen görselleri stale olarak işaretle
        const galleryImages = images.filter(
            (img) => img.entityType.toLowerCase() === 'artist' && multiImagePurposes.includes(img.purpose.toLowerCase())
        );
        if (galleryImages.length > 0) {
            const galleryArtistIds = [...new Set(galleryImages.map((img) => img.entityId))];
            const artists = await prisma.artist.findMany({
                where: { id: { in: galleryArtistIds } },
                select: { id: true, gallery: true },
            });

            const artistGalleryMap = new Map<string, string[]>();
            for (const artist of artists) {
                const gallery = Array.isArray(artist.gallery) ? (artist.gallery as string[]) : [];
                artistGalleryMap.set(artist.id, gallery);
            }

            for (const img of galleryImages) {
                const artistGallery = artistGalleryMap.get(img.entityId);
                // Artist yoksa zaten orphan olarak işaretlenir, burada sadece gallery kontrolü
                if (artistGallery && !artistGallery.includes(img.url)) {
                    staleIds.add(img.id);
                }
            }
        }

        // Dosya boyutlarını kontrol et
        const uploadDir = path.resolve(process.cwd(), 'public', 'uploads');
        const imagesWithMeta = await Promise.all(
            images.map(async (img) => {
                let fileSize = 0;
                let fileExists = false;
                try {
                    const safeFileName = path.basename(img.fileName);
                    const filePath = path.resolve(uploadDir, safeFileName);
                    
                    if (filePath.startsWith(uploadDir)) {
                        const stat = await fs.stat(filePath);
                        fileSize = stat.size;
                        fileExists = true;
                    }
                } catch {
                    fileExists = false;
                }

                const isOrphan = !existingEntities.has(`${img.entityType.toLowerCase()}:${img.entityId}`);
                const isStale = staleIds.has(img.id);

                return {
                    ...img,
                    fileSize,
                    fileExists,
                    isOrphan,
                    isStale,
                };
            })
        );

        // İstatistikler
        const totalSize = imagesWithMeta.reduce((sum, img) => sum + img.fileSize, 0);
        const entityTypes = [...new Set(images.map((img) => img.entityType))];
        const purposes = [...new Set(images.map((img) => img.purpose))];
        const orphanCount = imagesWithMeta.filter((img) => img.isOrphan).length;
        const staleCount = imagesWithMeta.filter((img) => img.isStale).length;
        const missingFileCount = imagesWithMeta.filter((img) => !img.fileExists).length;

        // Entity bazlı gruplama
        const entityGroups: Record<string, number> = {};
        for (const img of images) {
            const key = img.entityType.toLowerCase();
            entityGroups[key] = (entityGroups[key] || 0) + 1;
        }

        return NextResponse.json({
            images: imagesWithMeta,
            stats: {
                total: images.length,
                totalSize,
                entityTypes,
                purposes,
                orphanCount,
                staleCount,
                missingFileCount,
                entityGroups,
            },
        });
    } catch (error) {
        console.error('Error fetching images:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

// DELETE - Toplu silme
export async function DELETE(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user?.email) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const user = await prisma.user.findUnique({
            where: { email: session.user.email },
            select: { isAdmin: true },
        });

        if (!user?.isAdmin) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        const { ids } = await request.json();

        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return NextResponse.json({ error: 'IDs are required' }, { status: 400 });
        }

        // Silinecek görselleri bul
        const imagesToDelete = await prisma.image.findMany({
            where: { id: { in: ids } },
        });

        // Fiziksel dosyaları sil
        const uploadDir = path.resolve(process.cwd(), 'public', 'uploads');
        const deleteResults = await Promise.allSettled(
            imagesToDelete.map(async (img) => {
                try {
                    const safeFileName = path.basename(img.fileName);
                    const filePath = path.resolve(uploadDir, safeFileName);

                    // Güvenlik kontrolü: dosya yolunun uploads klasörünün dışına çıkmadığından emin olalım
                    if (!filePath.startsWith(uploadDir)) {
                        return { id: img.id, success: false, error: 'Güvenlik ihlali: Geçersiz dosya yolu' };
                    }

                    await fs.unlink(filePath);
                    return { id: img.id, success: true };
                } catch {
                    // Dosya zaten diskte yoksa devam et
                    return { id: img.id, success: true, note: 'File not found' };
                }
            })
        );

        // DB kayıtlarını sil
        await prisma.image.deleteMany({
            where: { id: { in: ids } },
        });

        await logAdminAction(request, { action: 'ADMIN_UPLOAD_DELETE', entityType: 'UPLOAD', entityName: `${ids.length} dosya silindi`, metadata: { ids } });
        return NextResponse.json({
            success: true,
            deleted: imagesToDelete.length,
            details: deleteResults,
        });
    } catch (error) {
        console.error('Error deleting images:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
