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
