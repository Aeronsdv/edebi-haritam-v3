import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { NotificationType } from '@prisma/client'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

/**
 * YALNIZCA GELİŞTİRME: Giriş yapmış kullanıcıya her bildirim türünden birer
 * örnek oluşturur (POST) ya da bu örnekleri siler (DELETE).
 * Test kayıtları url'deki `dev-notif=1` işaretiyle ayırt edilir.
 */
const DEV_MARK = '?dev-notif=1'

const samples: { type: NotificationType; title: string; message: string; url: string }[] = [
  { type: 'BOOK_APPROVED', title: 'Eser önerin onaylandı', message: '“Kürk Mantolu Madonna” düzenlemen yayına alındı.', url: '/eserler' },
  { type: 'BOOK_REJECTED', title: 'Eser önerin reddedildi', message: 'Kaynak bilgisi eksik olduğu için düzenleme kabul edilmedi.', url: '/eserler' },
  { type: 'ARTIST_APPROVED', title: 'Sanatçı düzenlemen onaylandı', message: 'Ahmet Hamdi Tanpınar biyografisine katkın yayında.', url: '/sanatcilar' },
  { type: 'ARTIST_REJECTED', title: 'Sanatçı düzenlemen reddedildi', message: 'Doğum tarihi kaynakla uyuşmuyor.', url: '/sanatcilar' },
  { type: 'BADGE_EARNED', title: 'Yeni rozet: Kitap Kurdu', message: '50 eser inceledin ve yeni bir rozet kazandın.', url: '/kullanicilar' },
  { type: 'ACHIEVEMENT_UNLOCKED', title: 'Başarım açıldı', message: 'İlk rotanı tamamladın — “Gezgin Okur”.', url: '/kullanicilar' },
  { type: 'SUPPORT_RESPONSE', title: 'Destek ekibi yanıt verdi', message: 'Mesajın hakkında bir yanıt var, görüntülemek için dokun.', url: '/iletisim/mesajlarim' },
  { type: 'ADMIN', title: 'Yönetici duyurusu', message: 'Bu hafta sonu kısa bir bakım çalışması yapılacak.', url: '/guncellemeler' },
  { type: 'USER_FOLLOWED', title: 'Elif seni takip etmeye başladı', message: 'Profilini ziyaret edip geri takip edebilirsin.', url: '/kullanicilar' },
  { type: 'USER_REVIEWED', title: 'Profiline yorum yapıldı', message: 'Mert: “Önerilerin harika, teşekkürler!”', url: '/kullanicilar' },
  { type: 'USER_PUBLISHED', title: 'Takip ettiğin biri paylaştı', message: 'Zeynep yeni bir gönderi yayınladı: “Huzur üzerine notlar”.', url: '/topluluk' },
  { type: 'POST_LIKED', title: 'Gönderin beğenildi', message: 'Can ve 12 kişi daha gönderini beğendi.', url: '/topluluk' },
  { type: 'POST_COMMENTED', title: 'Gönderine yorum yapıldı', message: 'Deniz: “Bu alıntıyı ben de çok seviyorum.”', url: '/topluluk' },
  { type: 'POST_REPOSTED', title: 'Gönderin paylaşıldı', message: 'Ayşe gönderini kendi akışında paylaştı.', url: '/topluluk' },
  { type: 'COMMENT_REPLIED', title: 'Yorumuna yanıt geldi', message: 'Burak: “Katılıyorum, özellikle ikinci bölüm…”', url: '/topluluk' },
  { type: 'COMMENT_LIKED', title: 'Yorumun beğenildi', message: 'Selin yorumunu beğendi.', url: '/topluluk' },
  { type: 'COMMENT_REPOSTED', title: 'Yorumun paylaşıldı', message: 'Ozan yorumunu alıntılayarak paylaştı.', url: '/topluluk' },
  { type: 'USER_MENTIONED', title: 'Senden bahsedildi', message: '@sen — bu rotayı birlikte yürüyelim mi?', url: '/topluluk' },
  { type: 'CLUB_APPLICATION_RECEIVED', title: 'Kulübüne yeni başvuru', message: 'Ece “Tanpınar Okurları” kulübüne katılmak istiyor.', url: '/topluluk/kuluplerim' },
  { type: 'CLUB_APPLICATION_APPROVED', title: 'Kulüp başvurun onaylandı', message: '“Şiir Atölyesi” kulübüne hoş geldin!', url: '/topluluk/kuluplerim' },
  { type: 'CLUB_APPLICATION_REJECTED', title: 'Kulüp başvurun reddedildi', message: 'Kulüp şu an yeni üye kabul etmiyor.', url: '/topluluk/kulupler' },
  { type: 'CLUB_INVITATION_RECEIVED', title: 'Kulüp daveti', message: '“Beyoğlu Yürüyüşçüleri” seni kulübe davet etti.', url: '/topluluk/kulupler' },
  { type: 'CLUB_SUBMISSION_APPROVED', title: 'Kulüp gönderin onaylandı', message: 'Haftalık okuma notun kulüp akışında.', url: '/topluluk/kuluplerim' },
  { type: 'CLUB_SUBMISSION_REJECTED', title: 'Kulüp gönderin reddedildi', message: 'Gönderi kulüp kurallarına uymuyor.', url: '/topluluk/kuluplerim' },
  { type: 'CLUB_SUBMISSION_REVISION', title: 'Gönderin için düzeltme istendi', message: 'Yönetici kaynak eklemeni istedi.', url: '/topluluk/kuluplerim' },
  { type: 'CLUB_GOVERNANCE_WARNING', title: 'Kulüp yönetim uyarısı', message: 'Kulübün 30 gündür etkinlik düzenlemedi.', url: '/topluluk/kuluplerim' },
  { type: 'CLUB_ELECTION_STARTED', title: 'Kulüpte seçim başladı', message: 'Yeni kulüp başkanı için oy kullanabilirsin.', url: '/topluluk/kuluplerim' },
  { type: 'CLUB_HANDOVER_COMPLETED', title: 'Yönetim devri tamamlandı', message: 'Kulübün yeni başkanı Elif oldu.', url: '/topluluk/kuluplerim' },
  { type: 'CLUB_ROLE_UPDATED', title: 'Kulüp rolün güncellendi', message: 'Artık “Moderatör” rolündesin.', url: '/topluluk/kuluplerim' },
  { type: 'CLUB_POINTS_AWARDED', title: '+25 kulüp puanı', message: 'Etkinliğe katıldığın için puan kazandın.', url: '/topluluk/kuluplerim' },
]

async function guard() {
  if (process.env.NODE_ENV !== 'development') {
    return { error: NextResponse.json({ error: 'Not found' }, { status: 404 }) }
  }
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return { error: NextResponse.json({ error: 'Giriş yapmalısınız' }, { status: 401 }) }
  }
  return { userId: session.user.id }
}

export async function POST() {
  const g = await guard()
  if ('error' in g) return g.error

  const now = Date.now()
  const hour = 3600_000
  // Gruplamayı test etmek için zamanları yay: bugün, dün, bu hafta, daha eski
  const offsets = [0.02, 0.3, 1, 2, 3, 5, 8, 12, 20, 26, 30, 40, 50, 60, 75, 90, 110, 130, 160, 200, 260, 320, 400, 500, 600, 700, 800, 900, 1000, 1200]

  await prisma.notification.createMany({
    data: samples.map((s, i) => ({
      userId: g.userId,
      type: s.type,
      title: s.title,
      message: s.message,
      url: s.url + DEV_MARK,
      isRead: i % 3 === 2, // bir kısmı okunmuş görünsün
      createdAt: new Date(now - (offsets[i] ?? i * 40) * hour),
    })),
  })

  return NextResponse.json({ created: samples.length })
}

export async function DELETE() {
  const g = await guard()
  if ('error' in g) return g.error

  const res = await prisma.notification.deleteMany({
    where: { userId: g.userId, url: { endsWith: DEV_MARK } },
  })
  return NextResponse.json({ deleted: res.count })
}
