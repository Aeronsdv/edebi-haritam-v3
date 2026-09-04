import crypto from 'crypto'
import { prisma } from './prisma'
import { ClubInvitationType, NotificationType, ClubRole, Prisma } from '@prisma/client'
import { createNotification } from './notifications'
import { awardClubPointsTx } from './club-points'

export function generateInvitationToken(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(32).toString('hex')
  const tokenHash = hashInvitationToken(rawToken)
  return { rawToken, tokenHash }
}

export function hashInvitationToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex')
}

export interface CreateInvitationOptions {
  clubId: string
  creatorId: string
  type: ClubInvitationType
  targetUserId?: string | null
  maxUses?: number | null
  expiresInDays?: number
}

export async function createClubInvitation(options: CreateInvitationOptions) {
  const {
    clubId,
    creatorId,
    type,
    targetUserId,
    maxUses = type === ClubInvitationType.USER_SPECIFIC ? 1 : null,
    expiresInDays = type === ClubInvitationType.USER_SPECIFIC ? 7 : 30
  } = options

  if (!Number.isInteger(expiresInDays) || expiresInDays < 1 || expiresInDays > 365) {
    throw new Error('Davet süresi 1-365 gün arasında olmalıdır.')
  }
  if (maxUses !== null && (!Number.isInteger(maxUses) || maxUses < 1 || maxUses > 10000)) {
    throw new Error('Davet kullanım limiti 1-10000 arasında olmalıdır.')
  }

  const effectiveMaxUses = type === ClubInvitationType.USER_SPECIFIC ? 1 : maxUses

  // Validate club
  const club = await prisma.club.findUnique({
    where: { id: clubId },
    include: {
      _count: {
        select: { members: true }
      }
    }
  })

  if (!club || !club.isActive) {
    throw new Error('Kulüp aktif değil veya bulunamadı.')
  }

  if (club._count.members >= club.capacity) {
    throw new Error('Kulüp kapasitesi dolu.')
  }

  if (type === ClubInvitationType.USER_SPECIFIC) {
    if (!targetUserId) {
      throw new Error('Kişiye özel davet için hedef kullanıcı belirtilmelidir.')
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, isBanned: true, name: true }
    })

    if (!targetUser) {
      throw new Error('Hedef kullanıcı bulunamadı.')
    }
    if (targetUser.isBanned) {
      throw new Error('Yasaklı kullanıcılara davet gönderilemez.')
    }

    // Check if already a member
    const existingMember = await prisma.clubMember.findUnique({
      where: { clubId_userId: { clubId, userId: targetUserId } }
    })
    if (existingMember) {
      throw new Error('Kullanıcı zaten bu kulübün üyesidir.')
    }
  }

  const { rawToken, tokenHash } = generateInvitationToken()
  const expiresAt = new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000)

  const invitation = await prisma.clubInvitation.create({
    data: {
      clubId,
      creatorId,
      targetUserId: type === ClubInvitationType.USER_SPECIFIC ? targetUserId : null,
      type,
      tokenHash,
      maxUses: effectiveMaxUses,
      expiresAt
    }
  })

  // If user specific, notify them
  if (type === ClubInvitationType.USER_SPECIFIC && targetUserId) {
    createNotification({
      userId: targetUserId,
      type: NotificationType.CLUB_INVITATION_RECEIVED,
      title: 'Kulüp Daveti!',
      message: `${club.name} kulübüne davet edildiniz.`,
      url: `/topluluk/kulupler/davet/${rawToken}`
    }).catch(() => {})
  }

  return {
    invitation,
    rawToken,
    inviteUrl: `/topluluk/kulupler/davet/${rawToken}`
  }
}

export async function validateInvitation(rawToken: string, currentUserId?: string | null) {
  const tokenHash = hashInvitationToken(rawToken)

  const invitation = await prisma.clubInvitation.findUnique({
    where: { tokenHash },
    include: {
      club: {
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          logo: true,
          cover: true,
          category: true,
          capacity: true,
          isActive: true,
          _count: {
            select: { members: true }
          }
        }
      },
      creator: {
        select: {
          id: true,
          name: true,
          image: true
        }
      },
      targetUser: {
        select: {
          id: true,
          name: true
        }
      }
    }
  })

  if (!invitation) {
    return { valid: false, error: 'Geçersiz veya süresi dolmuş davet bağlantısı.' }
  }

  if (invitation.isRevoked) {
    return { valid: false, error: 'Bu davet bağlantısı iptal edilmiştir.' }
  }

  if (new Date() > invitation.expiresAt) {
    return { valid: false, error: 'Bu davetin geçerlilik süresi dolmuştur.' }
  }

  if (invitation.maxUses !== null && invitation.usedCount >= invitation.maxUses) {
    return { valid: false, error: 'Bu davet bağlantısının kullanım kotası dolmuştur.' }
  }

  if (!invitation.club.isActive) {
    return { valid: false, error: 'Kulüp şu anda aktif değildir.' }
  }

  if (invitation.club._count.members >= invitation.club.capacity) {
    return { valid: false, error: 'Kulübün üye kapasitesi dolmuştur.' }
  }

  if (invitation.type === ClubInvitationType.USER_SPECIFIC) {
    if (currentUserId && invitation.targetUserId !== currentUserId) {
      return { valid: false, error: 'Bu davet yalnızca belirtilen kullanıcıya özeldir.' }
    }
  }

  let alreadyMember = false
  if (currentUserId) {
    const member = await prisma.clubMember.findUnique({
      where: { clubId_userId: { clubId: invitation.clubId, userId: currentUserId } }
    })
    if (member) {
      alreadyMember = true
    }
  }

  return {
    valid: true,
    invitation,
    alreadyMember
  }
}

export async function acceptInvitation(rawToken: string, userId: string) {
  const validation = await validateInvitation(rawToken, userId)
  if (!validation.valid || !validation.invitation) {
    throw new Error(validation.error || 'Davet kabul edilemedi.')
  }

  if (validation.alreadyMember) {
    throw new Error('Zaten bu kulübün üyesisiniz.')
  }

  const invitation = validation.invitation

  // Check user ban
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, isBanned: true }
  })
  if (!user || user.isBanned) {
    throw new Error('Hesabınız askıya alındığı için kulübe katılamazsınız.')
  }

  return await prisma.$transaction(async (tx) => {
    const freshInvitation = await tx.clubInvitation.findUnique({
      where: { id: invitation.id },
      include: { club: { select: { capacity: true, isActive: true, _count: { select: { members: true } } } } }
    })

    if (
      !freshInvitation ||
      freshInvitation.isRevoked ||
      !freshInvitation.club.isActive ||
      new Date() > freshInvitation.expiresAt ||
      (freshInvitation.maxUses !== null && freshInvitation.usedCount >= freshInvitation.maxUses) ||
      freshInvitation.club._count.members >= freshInvitation.club.capacity ||
      (freshInvitation.type === ClubInvitationType.USER_SPECIFIC && freshInvitation.targetUserId !== userId)
    ) {
      throw new Error('Davet artık geçerli değil veya kulüp kapasitesi dolu.')
    }

    const existingMember = await tx.clubMember.findUnique({
      where: { clubId_userId: { clubId: freshInvitation.clubId, userId } },
      select: { id: true }
    })
    if (existingMember) throw new Error('Zaten bu kulübün üyesisiniz.')

    // 1. Create membership
    const member = await tx.clubMember.create({
      data: {
        clubId: freshInvitation.clubId,
        userId,
        role: ClubRole.MEMBER,
        points: 0
      }
    })

    // 2. Increment invitation usedCount
    await tx.clubInvitation.update({
      where: { id: freshInvitation.id },
      data: { usedCount: { increment: 1 } }
    })

    // 3. Award member join point
    await awardClubPointsTx(tx, {
      clubId: invitation.clubId,
      userId,
      points: 5,
      source: 'MEMBER_JOIN',
      reason: 'Kulübe yeni üye katılımı (Davet ile)',
      sourceKey: `inv_join_${freshInvitation.id}_${userId}`
    })

    return member
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
}

export const acceptClubInvitation = acceptInvitation
