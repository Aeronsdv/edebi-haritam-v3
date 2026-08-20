import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { AchievementCategory, AchievementRarity } from '@prisma/client';

export const DEFAULT_PRESET_ACHIEVEMENTS = [
  // 🗺️ EXPLORATION (Keşif)
  {
    name: 'İlk Adım',
    description: 'Haritada ilk edebi mekanı veya yazarı görüntüle.',
    icon: 'Compass',
    category: 'EXPLORATION' as AchievementCategory,
    rarity: 'COMMON' as AchievementRarity,
    points: 10,
    criteria: { type: 'VIEW_ARTIST', count: 1 },
    isHidden: false,
  },
  {
    name: 'Edebi Seyyah',
    description: '10 farklı edebi mekanı veya yazarı görüntüleyerek keşfe başla.',
    icon: 'Map',
    category: 'EXPLORATION' as AchievementCategory,
    rarity: 'COMMON' as AchievementRarity,
    points: 25,
    criteria: { type: 'VIEW_ARTIST', count: 10 },
    isHidden: false,
  },
  {
    name: 'Harita Mimarı',
    description: 'Haritada ilk edebi rotanı oluşturarak topluluğa rehberlik et.',
    icon: 'MapPin',
    category: 'EXPLORATION' as AchievementCategory,
    rarity: 'RARE' as AchievementRarity,
    points: 40,
    criteria: { type: 'CREATE_ROUTE', count: 1 },
    isHidden: false,
  },
  {
    name: 'Usta Haritacı',
    description: 'Haritada 5 farklı edebi rota oluştur.',
    icon: 'Sparkles',
    category: 'EXPLORATION' as AchievementCategory,
    rarity: 'EPIC' as AchievementRarity,
    points: 80,
    criteria: { type: 'CREATE_ROUTE', count: 5 },
    isHidden: false,
  },
  {
    name: 'Koleksiyon Tutkusu',
    description: 'İlk edebi koleksiyonunu oluştur.',
    icon: 'BookOpen',
    category: 'EXPLORATION' as AchievementCategory,
    rarity: 'COMMON' as AchievementRarity,
    points: 20,
    criteria: { type: 'CREATE_COLLECTION', count: 1 },
    isHidden: false,
  },
  {
    name: 'Büyük Arşivci',
    description: '5 farklı edebi koleksiyon oluşturarak kütüphaneni zenginleştir.',
    icon: 'Crown',
    category: 'EXPLORATION' as AchievementCategory,
    rarity: 'EPIC' as AchievementRarity,
    points: 75,
    criteria: { type: 'CREATE_COLLECTION', count: 5 },
    isHidden: false,
  },

  // ✍️ CREATION (Yaratıcılık)
  {
    name: 'İlk Mürekkep',
    description: 'Kütüphanede ilk edebi eserini (şiir, hikaye vb.) yayınla.',
    icon: 'Palette',
    category: 'CREATION' as AchievementCategory,
    rarity: 'COMMON' as AchievementRarity,
    points: 20,
    criteria: { type: 'PUBLISH_LIBRARY_WORK', count: 1 },
    isHidden: false,
  },
  {
    name: 'Dizelerin Efendisi',
    description: 'Kütüphanede 5 farklı eser yayınla.',
    icon: 'Award',
    category: 'CREATION' as AchievementCategory,
    rarity: 'RARE' as AchievementRarity,
    points: 50,
    criteria: { type: 'PUBLISH_LIBRARY_WORK', count: 5 },
    isHidden: false,
  },
  {
    name: 'Seri Yazar',
    description: 'Kütüphane eserlerine toplam 10 bölüm ekle.',
    icon: 'Medal',
    category: 'CREATION' as AchievementCategory,
    rarity: 'EPIC' as AchievementRarity,
    points: 75,
    criteria: { type: 'PUBLISH_LIBRARY_ENTRY', count: 10 },
    isHidden: false,
  },
  {
    name: 'Kitap Kurdu',
    description: 'Kütüphaneden 25 farklı bölüm oku.',
    icon: 'BookOpen',
    category: 'CREATION' as AchievementCategory,
    rarity: 'RARE' as AchievementRarity,
    points: 40,
    criteria: { type: 'READ_LIBRARY_ENTRY', count: 25 },
    isHidden: false,
  },

  // 💬 SOCIAL (Sosyal & Kulüp)
  {
    name: 'Sesini Duyur',
    description: 'Topluluk akışında ilk gönderini paylaş.',
    icon: 'MessageCircle',
    category: 'SOCIAL' as AchievementCategory,
    rarity: 'COMMON' as AchievementRarity,
    points: 15,
    criteria: { type: 'CREATE_POST', count: 1 },
    isHidden: false,
  },
  {
    name: 'Gündem Yaratan',
    description: 'Toplulukta 10 gönderi paylaş.',
    icon: 'Flame',
    category: 'SOCIAL' as AchievementCategory,
    rarity: 'RARE' as AchievementRarity,
    points: 45,
    criteria: { type: 'CREATE_POST', count: 10 },
    isHidden: false,
  },
  {
    name: 'Fikir Paylaşımı',
    description: 'Topluluk gönderilerine 10 yorum bırak.',
    icon: 'Users',
    category: 'SOCIAL' as AchievementCategory,
    rarity: 'COMMON' as AchievementRarity,
    points: 25,
    criteria: { type: 'CREATE_COMMENT', count: 10 },
    isHidden: false,
  },
  {
    name: 'Kulüp Kurucusu',
    description: 'Yeni bir edebiyat kulübü kur.',
    icon: 'Shield',
    category: 'SOCIAL' as AchievementCategory,
    rarity: 'EPIC' as AchievementRarity,
    points: 80,
    criteria: { type: 'CREATE_CLUB', count: 1 },
    isHidden: false,
  },
  {
    name: 'Cemiyet İnsanı',
    description: 'Bir edebiyat kulübüne üye ol.',
    icon: 'Users',
    category: 'SOCIAL' as AchievementCategory,
    rarity: 'COMMON' as AchievementRarity,
    points: 20,
    criteria: { type: 'JOIN_CLUB', count: 1 },
    isHidden: false,
  },
  {
    name: 'Buluşma Tutkunu',
    description: '3 kulüp veya topluluk etkinliğine katıl.',
    icon: 'Calendar',
    category: 'SOCIAL' as AchievementCategory,
    rarity: 'RARE' as AchievementRarity,
    points: 50,
    criteria: { type: 'JOIN_EVENT', count: 3 },
    isHidden: false,
  },

  // 🔥 LOYALTY (Sadakat & Seriler)
  {
    name: 'Kıvılcım',
    description: '3 gün üst üste kesintisiz giriş yap.',
    icon: 'Zap',
    category: 'LOYALTY' as AchievementCategory,
    rarity: 'COMMON' as AchievementRarity,
    points: 20,
    criteria: { type: 'LOGIN_STREAK', count: 3 },
    isHidden: false,
  },
  {
    name: 'Sönmeyen Alev',
    description: '7 gün kesintisiz giriş serisi yakala.',
    icon: 'Flame',
    category: 'LOYALTY' as AchievementCategory,
    rarity: 'RARE' as AchievementRarity,
    points: 50,
    criteria: { type: 'LOGIN_STREAK', count: 7 },
    isHidden: false,
  },
  {
    name: 'Edebi Sadakat',
    description: '30 gün kesintisiz giriş serisi yakala.',
    icon: 'Crown',
    category: 'LOYALTY' as AchievementCategory,
    rarity: 'EPIC' as AchievementRarity,
    points: 120,
    criteria: { type: 'LOGIN_STREAK', count: 30 },
    isHidden: false,
  },
  {
    name: 'Asırlık Çınar',
    description: '100 gün kesintisiz giriş serisi yakala.',
    icon: 'Gem',
    category: 'LOYALTY' as AchievementCategory,
    rarity: 'LEGENDARY' as AchievementRarity,
    points: 250,
    criteria: { type: 'LOGIN_STREAK', count: 100 },
    isHidden: false,
  },
  {
    name: 'Hazine Avcısı',
    description: '7 kez Günlük Görev Sandığını aç.',
    icon: 'Star',
    category: 'LOYALTY' as AchievementCategory,
    rarity: 'RARE' as AchievementRarity,
    points: 50,
    criteria: { type: 'CLAIM_CHEST', count: 7 },
    isHidden: false,
  },

  // 👑 SPECIAL & QUIZ & EASTER EGGS
  {
    name: 'Edebiyat Çırağı',
    description: 'İlk edebiyat testini başarıyla tamamla.',
    icon: 'Target',
    category: 'SPECIAL' as AchievementCategory,
    rarity: 'COMMON' as AchievementRarity,
    points: 20,
    criteria: { type: 'QUIZ_COMPLETE', count: 1 },
    isHidden: false,
  },
  {
    name: 'Hatasız (Full Çeken)',
    description: 'Bir quizdeki tüm soruları eksiksiz doğru cevapla.',
    icon: 'Crown',
    category: 'SPECIAL' as AchievementCategory,
    rarity: 'EPIC' as AchievementRarity,
    points: 80,
    criteria: { type: 'QUIZ_PERFECT', count: 1 },
    isHidden: false,
  },
  {
    name: 'Dünya Şiir Günü Kaşifi',
    description: '21 Mart Dünya Şiir Günü\'nde platforma katılarak edebiyatı kutla.',
    icon: 'Sparkles',
    category: 'SPECIAL' as AchievementCategory,
    rarity: 'LEGENDARY' as AchievementRarity,
    points: 100,
    criteria: { type: 'SPECIAL', id: 'WORLD_POETRY_DAY' },
    isHidden: false,
  },
  {
    name: 'Gece Kuşu',
    description: 'Gece 00:00 - 05:00 saatleri arasında edebiyat yolculuğuna çık.',
    icon: 'Eye',
    category: 'SPECIAL' as AchievementCategory,
    rarity: 'RARE' as AchievementRarity,
    points: 40,
    criteria: { type: 'SPECIAL', id: 'NIGHT_OWL' },
    isHidden: true,
  },
  {
    name: 'Kayıp Sayfa',
    description: 'Sitede gizemli bir kayıp sayfaya (404) rastla.',
    icon: 'Compass',
    category: 'SPECIAL' as AchievementCategory,
    rarity: 'RARE' as AchievementRarity,
    points: 30,
    criteria: { type: 'SPECIAL', id: 'LOST_PAGE_404' },
    isHidden: true,
  },
  {
    name: 'Kusursuz Profil',
    description: 'Profilindeki fotoğraf, biyografi ve kapak resmini tamamla.',
    icon: 'Trophy',
    category: 'SPECIAL' as AchievementCategory,
    rarity: 'COMMON' as AchievementRarity,
    points: 30,
    criteria: { type: 'PROFILE_COMPLETE', count: 1 },
    isHidden: false,
  },
  {
    name: 'Beta Öncüsü',
    description: 'Edebi Haritam beta sürecine katılan ilk öncülerden ol.',
    icon: 'Award',
    category: 'SPECIAL' as AchievementCategory,
    rarity: 'LEGENDARY' as AchievementRarity,
    points: 150,
    criteria: { type: 'SPECIAL', id: 'BETA_TESTER' },
    isHidden: false,
  },
];

// POST - Varsayılan başarımları veritabanına aktar / senkronize et
export async function POST() {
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

    let createdCount = 0;
    let updatedCount = 0;

    for (const item of DEFAULT_PRESET_ACHIEVEMENTS) {
      const existing = await prisma.achievement.findUnique({
        where: { name: item.name },
      });

      if (existing) {
        await prisma.achievement.update({
          where: { id: existing.id },
          data: {
            description: item.description,
            icon: item.icon,
            category: item.category,
            rarity: item.rarity,
            points: item.points,
            criteria: item.criteria,
            isHidden: item.isHidden,
          },
        });
        updatedCount++;
      } else {
        await prisma.achievement.create({
          data: {
            name: item.name,
            description: item.description,
            icon: item.icon,
            category: item.category,
            rarity: item.rarity,
            points: item.points,
            criteria: item.criteria,
            isHidden: item.isHidden,
          },
        });
        createdCount++;
      }
    }

    return NextResponse.json({
      success: true,
      message: `${createdCount} yeni başarım oluşturuldu, ${updatedCount} başarım güncellendi.`,
      total: DEFAULT_PRESET_ACHIEVEMENTS.length,
      createdCount,
      updatedCount,
    });
  } catch (error) {
    console.error('Seed achievements error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
