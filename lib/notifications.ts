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

// Topluluk gönderisine yorum / yanıt yapıldığında bildirim gönder
export async function notifyPostComment({
  postId,
  postAuthorId,
  actorId,
  actorName,
  commentContent,
  parentCommentId,
  parentCommentAuthorId
}: {
  postId: string
  postAuthorId: string
  actorId: string
  actorName: string
  commentContent?: string | null
  parentCommentId?: string | null
  parentCommentAuthorId?: string | null
}) {
  try {
    const cleanContent = commentContent?.trim() || ''
    const snippet = cleanContent.length > 50 ? `${cleanContent.substring(0, 50)}...` : cleanContent

    // 1. Eğer bir yoruma yanıt verilmişse, o yorumun sahibine bildirim gönder
    if (parentCommentId && parentCommentAuthorId && parentCommentAuthorId !== actorId) {
      await createNotification({
        userId: parentCommentAuthorId,
        type: NotificationType.COMMENT_REPLIED,
        title: `${actorName} yorumunuza yanıt verdi`,
        message: snippet ? `${actorName}: "${snippet}"` : `${actorName} yorumunuza bir yanıt yazdı.`,
        url: `/topluluk/${postId}`
      })
    }

    // 2. Gönderi sahibine bildirim gönder (kendi gönderisi değilse ve ebeveyn yorum sahibi ile aynı değilse)
    if (postAuthorId !== actorId && postAuthorId !== parentCommentAuthorId) {
      await createNotification({
        userId: postAuthorId,
        type: NotificationType.POST_COMMENTED,
        title: `${actorName} gönderinize yorum yaptı`,
        message: snippet ? `${actorName}: "${snippet}"` : `${actorName} gönderinize bir yorum yazdı.`,
        url: `/topluluk/${postId}`
      })
    }
  } catch (error) {
    console.error('Error sending comment notification:', error)
  }
}

// Topluluk gönderisi beğenildiğinde bildirim gönder
export async function notifyPostLiked({
  postId,
  postAuthorId,
  actorId,
  actorName,
  postContent
}: {
  postId: string
  postAuthorId: string
  actorId: string
  actorName: string
  postContent?: string | null
}) {
  try {
    if (postAuthorId === actorId) return

    const cleanContent = postContent?.trim() || ''
    const snippet = cleanContent.length > 40 ? `"${cleanContent.substring(0, 40)}..."` : (cleanContent ? `"${cleanContent}"` : '')

    await createNotification({
      userId: postAuthorId,
      type: NotificationType.POST_LIKED,
      title: `${actorName} gönderinizi beğendi`,
      message: snippet ? `${actorName} ${snippet} gönderinizi beğendi.` : `${actorName} gönderinizi beğendi.`,
      url: `/topluluk/${postId}`
    })
  } catch (error) {
    console.error('Error sending post like notification:', error)
  }
}

// Topluluk gönderisi yeniden paylaşıldığında (repost) bildirim gönder
export async function notifyPostReposted({
  postId,
  postAuthorId,
  actorId,
  actorName,
  postContent
}: {
  postId: string
  postAuthorId: string
  actorId: string
  actorName: string
  postContent?: string | null
}) {
  try {
    if (postAuthorId === actorId) return

    const cleanContent = postContent?.trim() || ''
    const snippet = cleanContent.length > 40 ? `"${cleanContent.substring(0, 40)}..."` : (cleanContent ? `"${cleanContent}"` : '')

    await createNotification({
      userId: postAuthorId,
      type: NotificationType.POST_REPOSTED,
      title: `${actorName} gönderinizi yeniden paylaştı`,
      message: snippet ? `${actorName} ${snippet} gönderinizi yeniden paylaştı.` : `${actorName} gönderinizi yeniden paylaştı.`,
      url: `/topluluk/${postId}`
    })
  } catch (error) {
    console.error('Error sending post repost notification:', error)
  }
}

// Topluluk yorumu beğenildiğinde bildirim gönder
export async function notifyCommentLiked({
  commentId,
  postId,
  commentAuthorId,
  actorId,
  actorName,
  commentContent
}: {
  commentId: string
  postId: string
  commentAuthorId: string
  actorId: string
  actorName: string
  commentContent?: string | null
}) {
  try {
    if (commentAuthorId === actorId) return

    const cleanContent = commentContent?.trim() || ''
    const snippet = cleanContent.length > 40 ? `"${cleanContent.substring(0, 40)}..."` : (cleanContent ? `"${cleanContent}"` : '')

    await createNotification({
      userId: commentAuthorId,
      type: NotificationType.COMMENT_LIKED,
      title: `${actorName} yorumunuzu beğendi`,
      message: snippet ? `${actorName} ${snippet} yorumunuzu beğendi.` : `${actorName} yorumunuzu beğendi.`,
      url: `/topluluk/${postId}`
    })
  } catch (error) {
    console.error('Error sending comment like notification:', error)
  }
}

// Topluluk yorumu yeniden paylaşıldığında bildirim gönder
export async function notifyCommentReposted({
  commentId,
  postId,
  commentAuthorId,
  actorId,
  actorName,
  commentContent
}: {
  commentId: string
  postId: string
  commentAuthorId: string
  actorId: string
  actorName: string
  commentContent?: string | null
}) {
  try {
    if (commentAuthorId === actorId) return

    const cleanContent = commentContent?.trim() || ''
    const snippet = cleanContent.length > 40 ? `"${cleanContent.substring(0, 40)}..."` : (cleanContent ? `"${cleanContent}"` : '')

    await createNotification({
      userId: commentAuthorId,
      type: NotificationType.COMMENT_REPOSTED,
      title: `${actorName} yorumunuzu yeniden paylaştı`,
      message: snippet ? `${actorName} ${snippet} yorumunuzu yeniden paylaştı.` : `${actorName} yorumunuzu yeniden paylaştı.`,
      url: `/topluluk/${postId}`
    })
  } catch (error) {
    console.error('Error sending comment repost notification:', error)
  }
}

// Gönderi veya yorumda kullanıcı etiketlendiğinde (@mention) bildirim gönder
export async function notifyMentionedUsers({
  content,
  postId,
  actorId,
  actorName,
  entityType = 'post'
}: {
  content?: string | null
  postId: string
  actorId: string
  actorName: string
  entityType?: 'post' | 'comment'
}) {
  if (!content) return

  try {
    const mentionRegex = /@([a-zA-Z0-9ığüşöçİĞÜŞÖÇ_.-]+)/g
    const matches = Array.from(content.matchAll(mentionRegex), (m) => m[1])
    const uniqueMentions = [...new Set(matches)].filter(Boolean)

    if (uniqueMentions.length === 0) return

    // Eşleşen kullanıcıları veritabanında ara
    const matchedUsers = await prisma.user.findMany({
      where: {
        id: { not: actorId },
        OR: uniqueMentions.flatMap((mention) => {
          const mentionWithSpaces = mention.replace(/_/g, ' ')
          return [
            { name: { contains: mention } },
            { name: { contains: mentionWithSpaces } },
            { email: { startsWith: mention } }
          ]
        })
      },
      select: { id: true, name: true, email: true }
    })

    if (matchedUsers.length === 0) return

    const uniqueTargetUserIds = [...new Set(matchedUsers.map((u) => u.id))].filter((id) => id !== actorId)
    if (uniqueTargetUserIds.length === 0) return

    const cleanContent = content.trim()
    const snippet = cleanContent.length > 50 ? `${cleanContent.substring(0, 50)}...` : cleanContent

    const title = entityType === 'comment'
      ? `${actorName} sizden bir yorumda bahsetti`
      : `${actorName} sizden bir gönderide bahsetti`

    const message = snippet
      ? `${actorName}: "${snippet}"`
      : `${actorName} bir ${entityType === 'comment' ? 'yorumda' : 'gönderide'} sizden bahsetti.`

    await createNotificationsForUsers({
      userIds: uniqueTargetUserIds,
      title,
      message,
      url: `/topluluk/${postId}`,
      type: NotificationType.USER_MENTIONED
    })
  } catch (error) {
    console.error('Error sending mention notifications:', error)
  }
}

// Kulüp sohbetinde mesaja yanıt verildiğinde bildirim gönder
export async function notifyClubMessageReply({
  clubId,
  clubName,
  actorId,
  actorName,
  targetUserId,
  replyContent,
}: {
  clubId: string
  clubName: string
  actorId: string
  actorName: string
  targetUserId: string
  replyContent?: string | null
}) {
  try {
    if (!targetUserId || targetUserId === actorId) return

    const cleanContent = replyContent?.trim() || ''
    const snippet = cleanContent.length > 50 ? `${cleanContent.substring(0, 50)}...` : cleanContent

    await createNotification({
      userId: targetUserId,
      type: NotificationType.COMMENT_REPLIED,
      title: `${actorName} ${clubName} kulübünde mesajınıza yanıt verdi`,
      message: snippet ? `${actorName}: "${snippet}"` : `${actorName} mesajınıza bir yanıt yazdı.`,
      url: `/topluluk/kuluplerim/${clubId}?tab=chat`
    })
  } catch (error) {
    console.error('Error sending club message reply notification:', error)
  }
}

// Kulüp sohbetinde @mention etiketlendiğinde kulüp üyelerine bildirim gönder
export async function notifyClubMentions({
  clubId,
  clubName,
  actorId,
  actorName,
  content,
  excludeUserIds = []
}: {
  clubId: string
  clubName: string
  actorId: string
  actorName: string
  content?: string | null
  excludeUserIds?: string[]
}) {
  if (!content) return

  try {
    // 1. Kulüp üyelerini ve rollerini al
    const club = await prisma.club.findUnique({
      where: { id: clubId },
      select: {
        owner: { select: { id: true, name: true, email: true } },
        vicePresident: { select: { id: true, name: true, email: true } },
        members: { select: { user: { select: { id: true, name: true, email: true } } } }
      }
    })

    if (!club) return

    const allMembers: { id: string; name: string | null; email: string | null }[] = []
    if (club.owner) allMembers.push(club.owner)
    if (club.vicePresident && club.vicePresident.id !== club.owner?.id) allMembers.push(club.vicePresident)
    club.members.forEach((m) => {
      if (m.user && !allMembers.some((u) => u.id === m.user.id)) {
        allMembers.push(m.user)
      }
    })

    const excluded = new Set([actorId, ...excludeUserIds])
    const candidateMembers = allMembers.filter((m) => !excluded.has(m.id))

    if (candidateMembers.length === 0) return

    const lowerContent = content.toLowerCase()
    const targetUserIds: string[] = []

    for (const member of candidateMembers) {
      const name = member.name?.trim().toLowerCase()
      const email = member.email?.trim().toLowerCase()

      if (name && (lowerContent.includes(`@${name}`) || (name.includes(' ') && lowerContent.includes(`@${name.replace(/\s+/g, '_')}`)))) {
        targetUserIds.push(member.id)
      } else if (email && lowerContent.includes(`@${email}`)) {
        targetUserIds.push(member.id)
      }
    }

    if (targetUserIds.length === 0) return

    const cleanContent = content.trim()
    const snippet = cleanContent.length > 50 ? `${cleanContent.substring(0, 50)}...` : cleanContent

    await createNotificationsForUsers({
      userIds: targetUserIds,
      title: `${actorName} sizi ${clubName} sohbetinde etiketledi`,
      message: snippet ? `${actorName}: "${snippet}"` : `${actorName} kulüp sohbetinde sizden bahsetti.`,
      url: `/topluluk/kuluplerim/${clubId}?tab=chat`,
      type: NotificationType.USER_MENTIONED
    })
  } catch (error) {
    console.error('Error sending club mention notifications:', error)
  }
}

// Kulüp etkinliği başladığında üyelere bildirim gönder
export async function notifyClubEventStarted({
  clubId,
  clubName,
  eventId,
  eventTitle,
  startedByUserId
}: {
  clubId: string
  clubName?: string
  eventId: string
  eventTitle: string
  startedByUserId?: string
}) {
  try {
    const club = await prisma.club.findUnique({
      where: { id: clubId },
      select: {
        name: true,
        ownerId: true,
        vicePresidentId: true,
        members: { select: { userId: true } }
      }
    })

    if (!club) return

    const displayName = clubName || club.name
    const allUserIds = [
      club.ownerId,
      club.vicePresidentId,
      ...club.members.map((m) => m.userId)
    ].filter((uid): uid is string => Boolean(uid))

    const uniqueUserIds = [...new Set(allUserIds)]
    if (uniqueUserIds.length === 0) return

    await createNotificationsForUsers({
      userIds: uniqueUserIds,
      title: `🎉 ${displayName}: "${eventTitle}" etkinliği başladı!`,
      message: `Etkinlik şu anda devam ediyor ve partileniyor! Katılmak ve sohbete dahil olmak için hemen tıkla.`,
      url: `/topluluk/kuluplerim/${clubId}?tab=events`,
      type: NotificationType.ADMIN
    })
  } catch (error) {
    console.error('Error sending club event started notifications:', error)
  }
}

// Kulüpte yeni eser çağrısı başlatıldığında tüm kulüp üyelerine bildirim gönder
export async function notifyClubSubmissionCallStarted({
  clubId,
  clubName,
  eventId,
  callTitle,
  category,
  deadline,
  startedByUserId
}: {
  clubId: string
  clubName?: string
  eventId?: string
  callTitle: string
  category?: string
  deadline?: Date | string | null
  startedByUserId?: string
}) {
  try {
    const club = await prisma.club.findUnique({
      where: { id: clubId },
      select: {
        name: true,
        ownerId: true,
        vicePresidentId: true,
        members: { select: { userId: true } }
      }
    })

    if (!club) return

    const displayName = clubName || club.name
    // Tüm kulüp üyeleri ve kurucusu dahil herkese bildirim gönderilir
    const allUserIds = [
      club.ownerId,
      club.vicePresidentId,
      ...club.members.map((m) => m.userId)
    ].filter((uid): uid is string => Boolean(uid))

    const uniqueUserIds = [...new Set(allUserIds)]
    if (uniqueUserIds.length === 0) return

    const deadlineInfo = deadline
      ? ` Son teslim tarihi: ${new Date(deadline).toLocaleDateString("tr-TR")}.`
      : ""

    await createNotificationsForUsers({
      userIds: uniqueUserIds,
      title: `📝 ${displayName}: Yeni Eser Çağrısı Açıldı!`,
      message: `"${callTitle}" için eser alımları başladı.${deadlineInfo} Eserini göndererek kulüp antolojisinde yerini al!`,
      url: `/topluluk/kuluplerim/${clubId}?tab=events`,
      type: NotificationType.ADMIN
    })
  } catch (error) {
    console.error('Error sending club submission call notifications:', error)
  }
}

// Topluluk etkinliği başladığında katılımcılara ve kullanıcılara bildirim gönder
export async function notifyCommunityEventStarted({
  eventId,
  eventTitle,
  startedByUserId
}: {
  eventId: string
  eventTitle: string
  startedByUserId?: string
}) {
  try {
    const event = await (prisma as any).communityEvent.findUnique({
      where: { id: eventId },
      select: {
        title: true,
        participants: { select: { userId: true } }
      }
    })

    if (!event) return

    const participantUserIds = event.participants
      .map((p: any) => p.userId)
      .filter((uid: string) => uid !== startedByUserId)

    const uniqueUserIds = [...new Set(participantUserIds)] as string[]

    // Eğer katılımcı varsa katılımcılara bildirim gönder
    if (uniqueUserIds.length > 0) {
      await createNotificationsForUsers({
        userIds: uniqueUserIds,
        title: `🎉 "${eventTitle || event.title}" etkinliği başladı!`,
        message: `Kayıtlı olduğunuz topluluk etkinliği şu anda partileniyor! Hemen katılmak için tıklayın.`,
        url: `/topluluk/etkinlikler`,
        type: NotificationType.ADMIN
      })
    }
  } catch (error) {
    console.error('Error sending community event started notifications:', error)
  }
}



