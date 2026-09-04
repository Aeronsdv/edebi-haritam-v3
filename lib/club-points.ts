import { prisma } from './prisma'
import { ClubPointSource, Prisma, NotificationType } from '@prisma/client'
import { createNotification } from './notifications'

export interface AwardClubPointsOptions {
  clubId: string
  userId?: string | null
  points: number
  clubPoints?: number
  source: ClubPointSource
  reason?: string
  sourceKey?: string | null
  metadata?: Record<string, any> | null
  awardUserStat?: boolean // whether to also update UserStat.score / communityScore
}

export async function awardClubPointsTx(
  tx: any,
  options: AwardClubPointsOptions
) {
  const {
    clubId,
    userId,
    points,
    clubPoints = points,
    source,
    reason = "Kulüp puanı kazanımı",
    sourceKey,
    metadata,
    awardUserStat = true
  } = options

  if (!points || points === 0) {
    return null
  }

  let ledger: any = null

  // Idempotency check if sourceKey is provided. Cancelled records are
  // reactivated so a legitimate leave/rejoin flow does not violate @@unique.
  if (sourceKey) {
    const existing = await tx.clubPointLedger.findUnique({
      where: { sourceKey }
    })
    if (existing && !existing.isCancelled) {
      return existing
    }
    if (existing) {
      ledger = await tx.clubPointLedger.update({
        where: { id: existing.id },
        data: {
          clubId,
          userId: userId || null,
          source,
          points,
          reason,
          metadata: JSON.stringify({ ...(metadata || {}), clubPoints, awardUserStat }),
          isCancelled: false,
          cancelledAt: null,
          cancelReason: null
        }
      })
    }
  }

  // 1. Create Ledger entry
  if (!ledger) {
    ledger = await tx.clubPointLedger.create({
      data: {
        clubId,
        userId: userId || null,
        source,
        points,
        reason,
        sourceKey: sourceKey || null,
        metadata: JSON.stringify({ ...(metadata || {}), clubPoints, awardUserStat })
      }
    })
  }

  // 2. Increment Club cached points
  await tx.club.update({
    where: { id: clubId },
    data: { points: { increment: clubPoints } }
  })

  // 3. If userId is provided, update Member points & optionally UserStat
  if (userId) {
    await tx.clubMember.update({
      where: { clubId_userId: { clubId, userId } },
      data: { points: { increment: points } }
    })

    if (awardUserStat) {
      await tx.userStat.upsert({
        where: { id: userId },
        update: {
          communityScore: { increment: points },
          score: { increment: points }
        },
        create: {
          id: userId,
          communityScore: points,
          score: points
        }
      })
    }

    // Fire notification (safely inside tx to prevent SQLite database lock errors)
    try {
      const club = await tx.club.findUnique({
        where: { id: clubId },
        select: { name: true }
      })
      if (tx.notification?.create) {
        await tx.notification.create({
          data: {
            userId,
            type: NotificationType.CLUB_POINTS_AWARDED,
            title: 'Kulüp Puanı Kazanıldı!',
            message: `${club?.name || 'Kulüp'} içerisinde +${points} katkı puanı kazandınız: ${reason}`,
            url: `/topluluk/kuluplerim/yonet/${clubId}`
          }
        }).catch(() => {})
      } else {
        createNotification({
          userId,
          type: NotificationType.CLUB_POINTS_AWARDED,
          title: 'Kulüp Puanı Kazanıldı!',
          message: `${club?.name || 'Kulüp'} içerisinde +${points} katkı puanı kazandınız: ${reason}`,
          url: `/topluluk/kuluplerim/yonet/${clubId}`
        }).catch(() => {})
      }
    } catch {
      // notification failure shouldn't rollback point transaction
    }
  }

  return ledger
}

export async function cancelClubPointsTx(
  tx: any,
  ledgerIdOrKey: string,
  cancelReason: string
) {
  let ledger = await tx.clubPointLedger.findUnique({
    where: { id: ledgerIdOrKey }
  })

  if (!ledger) {
    ledger = await tx.clubPointLedger.findFirst({
      where: { sourceKey: ledgerIdOrKey, isCancelled: false }
    })
  }

  if (!ledger || ledger.isCancelled) {
    return null
  }

  // Mark ledger as cancelled
  const updatedLedger = await tx.clubPointLedger.update({
    where: { id: ledger.id },
    data: {
      isCancelled: true,
      cancelledAt: new Date(),
      cancelReason
    }
  })

  let clubPoints = ledger.points
  let shouldReverseUserStat = true
  if (ledger.metadata) {
    try {
      const parsed = JSON.parse(ledger.metadata)
      if (typeof parsed.clubPoints === 'number' && Number.isFinite(parsed.clubPoints)) {
        clubPoints = parsed.clubPoints
      }
      shouldReverseUserStat = parsed.awardUserStat !== false
    } catch {}
  }

  // Decrement Club points
  const club = await tx.club.findUnique({
    where: { id: ledger.clubId },
    select: { points: true }
  })
  if (club) {
    const newClubPoints = Math.max(0, club.points - clubPoints)
    await tx.club.update({
      where: { id: ledger.clubId },
      data: { points: newClubPoints }
    })
  }

  // Decrement Member points if userId
  if (ledger.userId) {
    const member = await tx.clubMember.findUnique({
      where: { clubId_userId: { clubId: ledger.clubId, userId: ledger.userId } },
      select: { points: true }
    })
    if (member) {
      const newMemberPoints = Math.max(0, member.points - ledger.points)
      await tx.clubMember.update({
        where: { clubId_userId: { clubId: ledger.clubId, userId: ledger.userId } },
        data: { points: newMemberPoints }
      })
    }

    if (shouldReverseUserStat) {
      const userStat = await tx.userStat.findUnique({
        where: { id: ledger.userId },
        select: { score: true, communityScore: true }
      })
      if (userStat) {
        await tx.userStat.update({
          where: { id: ledger.userId },
          data: {
            score: Math.max(0, userStat.score - ledger.points),
            communityScore: Math.max(0, userStat.communityScore - ledger.points)
          }
        })
      }
    }
  }

  return updatedLedger
}

export async function getClubPointsLast30Days(clubId: string): Promise<number> {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  const result = await prisma.clubPointLedger.aggregate({
    where: {
      clubId,
      isCancelled: false,
      createdAt: { gte: thirtyDaysAgo }
    },
    _sum: {
      points: true
    }
  })
  return result._sum.points || 0
}
