import { prisma } from './prisma'
import { NotificationType } from '@prisma/client'

export async function createNotification({
  userId,
  type,
  title,
  message,
  url
}: {
  userId: string
  type: NotificationType
  title: string
  message: string
  url?: string
}) {
  try {
    await prisma.notification.create({
      data: {
        userId,
        type,
        title,
        message,
        url
      }
    })
  } catch (error) {
    console.error('Error creating notification:', error)
  }
}

export async function createNotificationsForUsers({
  userIds,
  title,
  message,
  url,
  type = NotificationType.ADMIN
}: {
  userIds: string[]
  title: string
  message: string
  url?: string
  type?: NotificationType
}) {
  const uniqueUserIds = [...new Set(userIds)].filter(Boolean)
  if (uniqueUserIds.length === 0) return

  try {
    await prisma.notification.createMany({
      data: uniqueUserIds.map((userId) => ({
        userId,
        type,
        title,
        message,
        url
      }))
    })
  } catch (error) {
    console.error('Error creating notifications:', error)
  }
}

export async function notifyClubMembers({
  clubId,
  excludeUserIds = [],
  title,
  message,
  url
}: {
  clubId: string
  excludeUserIds?: string[]
  title: string
  message: string
  url?: string
}) {
  try {
    const club = await prisma.club.findUnique({
      where: { id: clubId },
      select: {
        ownerId: true,
        vicePresidentId: true,
        members: { select: { userId: true } }
      }
    })

    if (!club) return

    const excluded = new Set(excludeUserIds)
    const userIds = [
      club.ownerId,
      club.vicePresidentId,
      ...club.members.map((member) => member.userId)
    ].filter((userId): userId is string => !!userId && !excluded.has(userId))

    await createNotificationsForUsers({ userIds, title, message, url })
  } catch (error) {
    console.error('Error notifying club members:', error)
  }
}

// Kullanıcıya düzenleme işlemi ile ilgili bildirim gönder
export async function sendEditNotification({
  userId,
  type,
  entityName,
  entityId,
  isApproved
}: {
  userId: string
  type: 'book' | 'artist'
  entityName: string
  entityId: string
  isApproved: boolean
}) {
  const notificationType = isApproved
    ? (type === 'book' ? NotificationType.BOOK_APPROVED : NotificationType.ARTIST_APPROVED)
    : (type === 'book' ? NotificationType.BOOK_REJECTED : NotificationType.ARTIST_REJECTED)

  const title = isApproved
    ? `${type === 'book' ? 'Eser' : 'Sanatçı'} düzenlemeniz onaylandı`
    : `${type === 'book' ? 'Eser' : 'Sanatçı'} düzenlemeniz reddedildi`

  const message = isApproved
    ? `"${entityName}" için yaptığınız düzenleme onaylandı ve yayına alındı.`
    : `"${entityName}" için yaptığınız düzenleme reddedildi. Detaylar için tıklayın.`

  const url = `/${type === 'book' ? 'eserler' : 'sanatcilar'}/${entityId}`

  await createNotification({
    userId,
    type: notificationType,
    title,
    message,
    url
  })
}

// Kullanıcıya rozet verildiğinde bildirim gönder
export async function sendBadgeNotification({
  userId,
  badgeName
}: {
  userId: string
  badgeName: string
}) {
  await createNotification({
    userId,
    type: NotificationType.BADGE_EARNED,
    title: 'Yeni rozet kazandınız!',
    message: `Tebrikler! "${badgeName}" rozetini kazandınız.`,
    url: '/profil'
  })
}

// Destek mesajı yanıtlandığında bildirim gönder
export async function sendContactReplyNotification({
  userId,
  contactId,
  contactTitle
}: {
  userId: string
  contactId: string
  contactTitle: string
}) {
  await createNotification({
    userId,
    type: NotificationType.SUPPORT_RESPONSE,
    title: 'Destek mesajınıza yanıt verildi',
    message: `"${contactTitle}" başlıklı destek mesajınıza yanıt verildi.`,
    url: `/iletisim/mesajlarim/${contactId}`
  })
}

// Takip edilen kullanıcı bir içerik paylaştığında takipçilerine bildirim gönder
export async function notifyFollowersAboutPublish({
  creatorId,
  creatorName,
  entityType,
  entityTitle,
  url
}: {
  creatorId: string
  creatorName: string
  entityType: 'collection' | 'route' | 'post' | 'event' | 'library_entry'
  entityTitle: string
  url: string
}) {
  try {
    // 1. Takipçilerin listesini al
    const follows = await prisma.follow.findMany({
      where: { followingId: creatorId },
      select: { followerId: true }
    })
    
    const followerIds = follows.map(f => f.followerId)
    if (followerIds.length === 0) return

    // 2. Paylaşım tipine göre mesaj hazırla
    let entityTypeName = 'bir içerik'
    if (entityType === 'collection') entityTypeName = 'yeni bir koleksiyon'
    else if (entityType === 'route') entityTypeName = 'yeni bir rota'
    else if (entityType === 'post') entityTypeName = 'yeni bir gönderi'
    else if (entityType === 'event') entityTypeName = 'yeni bir etkinlik'
    else if (entityType === 'library_entry') entityTypeName = 'kütüphaneye yeni bir içerik'

    const title = `${creatorName} yeni bir paylaşım yaptı!`
    const message = `Takip ettiğiniz ${creatorName}, "${entityTitle}" adında ${entityTypeName} yayınladı.`

    // 3. Bildirimleri oluştur
    await createNotificationsForUsers({
      userIds: followerIds,
      title,
      message,
      url,
      type: NotificationType.USER_PUBLISHED
    })
  } catch (error) {
    console.error('Error sending publications notifications to followers:', error)
  }
}
