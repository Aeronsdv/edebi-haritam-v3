import { prisma } from './prisma'
import {
  ClubRole,
  GovernanceCaseStatus,
  ElectionStage,
  NotificationType,
  Prisma
} from '@prisma/client'
import { createNotification, createNotificationsForUsers } from './notifications'
import { getClubPointsLast30Days } from './club-points'

export interface AuditClubOptions {
  clubId: string
  force?: boolean
}

export async function getClubGovernanceSettings(clubId: string) {
  let settings = await prisma.clubGovernanceSettings.findUnique({
    where: { clubId }
  })
  if (!settings) {
    settings = await prisma.clubGovernanceSettings.create({
      data: {
        clubId,
        activityWindowDays: 30,
        activityMinPoints: 25,
        minClubAgeDays: 60,
        gracePeriodDays: 14,
        petitionRatio: 0.2,
        petitionMinMembers: 3,
        petitionMaxMembers: 10,
        confidenceVoteHours: 72,
        confidenceQuorum: 0.25,
        nominationDays: 2,
        votingDays: 5,
        autoHandoverEnabled: false
      }
    })
  }
  return settings
}

export async function auditClubGovernance(clubId: string) {
  const club = await prisma.club.findUnique({
    where: { id: clubId },
    include: {
      owner: {
        include: {
          userStats: true
        }
      },
      vicePresident: true,
      members: true
    }
  })

  if (!club || !club.isActive) {
    return { status: 'SKIPPED', reason: 'Kulüp aktif değil veya bulunamadı.' }
  }

  const settings = await getClubGovernanceSettings(clubId)

  // 1. Club Age Check
  const clubAgeDays = (Date.now() - new Date(club.createdAt).getTime()) / (1000 * 60 * 60 * 24)
  if (clubAgeDays < settings.minClubAgeDays) {
    return { status: 'SKIPPED', reason: `Kulüp henüz ${settings.minClubAgeDays} günlük değil (${Math.floor(clubAgeDays)} gün).` }
  }

  // 2. 30-Day Activity Points Check
  const last30DaysPoints = await getClubPointsLast30Days(clubId)

  // 3. President Inactivity Check (no login in 30 days OR no event created in 30 days)
  const thirtyDaysAgo = new Date(Date.now() - settings.activityWindowDays * 24 * 60 * 60 * 1000)
  
  // Last login
  const lastLogin = club.owner.userStats?.[0]?.lastLoginDate
  const isLoginInactive = !lastLogin || new Date(lastLogin) < thirtyDaysAgo

  // Events created by president in 30 days
  const eventsCreatedInWindow = await prisma.clubEvent.count({
    where: {
      clubId,
      creatorId: club.ownerId,
      createdAt: { gte: thirtyDaysAgo }
    }
  })
  const isEventInactive = eventsCreatedInWindow === 0

  const isPresidentInactive = isLoginInactive || isEventInactive
  const isPointsDeficient = last30DaysPoints < settings.activityMinPoints

  // Check existing active case
  const activeCase = await prisma.clubGovernanceCase.findFirst({
    where: {
      clubId,
      status: {
        in: [
          GovernanceCaseStatus.OPEN_WARNING,
          GovernanceCaseStatus.PETITION_PENDING,
          GovernanceCaseStatus.VOTE_IN_PROGRESS,
          GovernanceCaseStatus.ELECTION_IN_PROGRESS
        ]
      }
    },
    orderBy: { createdAt: 'desc' }
  })

  // Case 1: Club is active and president is active -> Resolve if open warning
  if (!isPresidentInactive && !isPointsDeficient) {
    if (activeCase && activeCase.status === GovernanceCaseStatus.OPEN_WARNING) {
      await prisma.clubGovernanceCase.update({
        where: { id: activeCase.id },
        data: {
          status: GovernanceCaseStatus.RESOLVED,
          resolvedAt: new Date(),
          summary: 'Kulüp ve başkan aktivite kriterlerini yeniden karşıladı.'
        }
      })
      return { status: 'RESOLVED', caseId: activeCase.id }
    }
    return { status: 'HEALTHY', message: 'Kulüp ve başkan aktif.' }
  }

  // Case 2: Inactivity detected but no active case -> Open Warning
  if (!activeCase) {
    const reasons: string[] = []
    if (isPointsDeficient) reasons.push(`Son 30 günde ${last30DaysPoints}/${settings.activityMinPoints} puan toplandı`)
    if (isLoginInactive) reasons.push('Başkan son 30 günde platforma giriş yapmadı')
    if (isEventInactive) reasons.push('Başkan son 30 günde hiçbir etkinlik oluşturmadı')
    const reasonText = reasons.join('; ')

    const deadlineAt = new Date(Date.now() + settings.gracePeriodDays * 24 * 60 * 60 * 1000)

    const newCase = await prisma.clubGovernanceCase.create({
      data: {
        clubId,
        status: GovernanceCaseStatus.OPEN_WARNING,
        reason: reasonText,
        warningSentAt: new Date(),
        deadlineAt,
        summary: `14 günlük uyarı süreci başlatıldı. Son tarih: ${deadlineAt.toLocaleDateString('tr-TR')}`
      }
    })

    // Notify President
    createNotification({
      userId: club.ownerId,
      type: NotificationType.CLUB_GOVERNANCE_WARNING,
      title: 'Kulüp Yönetimi Uyarısı',
      message: `${club.name} kulübü aktivite eşiğinin altında kaldı. 14 gün içinde etkinlik veya etkileşim sağlanmazsa yönetim süreci başlatılabilir.`,
      url: `/topluluk/kuluplerim/yonet/${clubId}?tab=governance`
    }).catch(() => {})

    // Notify Vice President if any
    if (club.vicePresidentId) {
      createNotification({
        userId: club.vicePresidentId,
        type: NotificationType.CLUB_GOVERNANCE_WARNING,
        title: 'Kulüp Yönetimi Uyarısı (Bilgilendirme)',
        message: `${club.name} kulübü aktivite uyarısı aldı. 14 günlük telafi süreci başladı.`,
        url: `/topluluk/kuluplerim/yonet/${clubId}?tab=governance`
      }).catch(() => {})
    }

    return { status: 'WARNING_ISSUED', caseId: newCase.id }
  }

  // Case 3: Case is in OPEN_WARNING and deadline has passed
  if (activeCase.status === GovernanceCaseStatus.OPEN_WARNING && new Date() >= activeCase.deadlineAt) {
    // If observation mode is on, we move to PETITION_PENDING
    await prisma.clubGovernanceCase.update({
      where: { id: activeCase.id },
      data: {
        status: GovernanceCaseStatus.PETITION_PENDING,
        summary: '14 günlük telafi süresi doldu. Üye imza / destek süreci açıldı.'
      }
    })

    // Notify all members
    const memberIds = club.members.map(m => m.userId)
    createNotificationsForUsers({
      userIds: memberIds,
      type: NotificationType.CLUB_GOVERNANCE_WARNING,
      title: 'Kulüp Yönetim Hareketi Başlatılabilir',
      message: `${club.name} kulübünde yönetim devri talebi için üye destek süreci açıldı.`,
      url: `/topluluk/kuluplerim/yonet/${clubId}?tab=governance`
    }).catch(() => {})

    return { status: 'PETITION_OPENED', caseId: activeCase.id }
  }

  return { status: 'IN_PROGRESS', activeCase }
}

export async function getActiveMemberCount(clubId: string): Promise<number> {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)

  // Members who earned points or joined in the last 30 days
  const recentPointUsers = await prisma.clubPointLedger.findMany({
    where: {
      clubId,
      isCancelled: false,
      createdAt: { gte: thirtyDaysAgo },
      userId: { not: null }
    },
    select: { userId: true },
    distinct: ['userId']
  })

  const recentJoinedUsers = await prisma.clubMember.findMany({
    where: {
      clubId,
      joinedAt: { gte: thirtyDaysAgo }
    },
    select: { userId: true }
  })

  const activeUserSet = new Set<string>()
  recentPointUsers.forEach(u => u.userId && activeUserSet.add(u.userId))
  recentJoinedUsers.forEach(u => activeUserSet.add(u.userId))

  // Min active members count is at least total members if small
  const totalMembers = await prisma.clubMember.count({ where: { clubId } })
  return Math.max(activeUserSet.size, Math.min(totalMembers, 5))
}

export async function calculatePetitionThreshold(clubId: string) {
  const settings = await getClubGovernanceSettings(clubId)
  const activeCount = await getActiveMemberCount(clubId)
  const target = Math.round(activeCount * settings.petitionRatio)
  return Math.min(settings.petitionMaxMembers, Math.max(settings.petitionMinMembers, target))
}

export async function signPetition(caseId: string, userId: string, reason?: string) {
  const governanceCase = await prisma.clubGovernanceCase.findUnique({
    where: { id: caseId },
    include: {
      club: {
        include: {
          members: true
        }
      },
      petitions: true
    }
  })

  if (!governanceCase) {
    throw new Error('Yönetim süreci bulunamadı.')
  }

  if (governanceCase.status !== GovernanceCaseStatus.PETITION_PENDING) {
    throw new Error('Bu süreç şu anda imza toplamaya açık değildir.')
  }

  const isMember = governanceCase.club.members.some(m => m.userId === userId)
  if (!isMember) {
    throw new Error('Yalnızca kulüp üyeleri destek imzası verebilir.')
  }

  // Already signed?
  const existingPetition = governanceCase.petitions.find(p => p.userId === userId)
  if (existingPetition) {
    throw new Error('Zaten imza verdiniz.')
  }

  // Add petition
  await prisma.clubElectionPetition.create({
    data: {
      caseId,
      userId,
      reason: reason || null
    }
  })

  const requiredCount = await calculatePetitionThreshold(governanceCase.clubId)
  const newCount = governanceCase.petitions.length + 1

  if (newCount >= requiredCount) {
    // Threshold reached -> launch confidence vote if VP exists, otherwise general election
    const settings = await getClubGovernanceSettings(governanceCase.clubId)
    const vpId = governanceCase.club.vicePresidentId

    if (vpId) {
      // VP Confidence Vote
      const votingEndsAt = new Date(Date.now() + settings.confidenceVoteHours * 60 * 60 * 1000)
      const election = await prisma.clubElection.create({
        data: {
          clubId: governanceCase.clubId,
          caseId,
          isConfidenceVote: true,
          targetUserId: vpId,
          stage: ElectionStage.VOTING,
          votingEndsAt
        }
      })

      await prisma.clubGovernanceCase.update({
        where: { id: caseId },
        data: {
          status: GovernanceCaseStatus.VOTE_IN_PROGRESS,
          summary: `Yeterli imza toplandı (${newCount}/${requiredCount}). Başkan Yardımcısı için güven oylaması başlatıldı.`
        }
      })

      const memberIds = governanceCase.club.members.map(m => m.userId)
      createNotificationsForUsers({
        userIds: memberIds,
        type: NotificationType.CLUB_ELECTION_STARTED,
        title: 'Başkan Yardımcısı Güven Oylaması Başladı',
        message: `${governanceCase.club.name} kulübünde 72 saatlik güven oylaması başladı. Oyunuzu kullanabilirsiniz.`,
        url: `/topluluk/kuluplerim/yonet/${governanceCase.clubId}?tab=governance`
      }).catch(() => {})

      return { election, type: 'CONFIDENCE_VOTE' }
    } else {
      // General Election
      const nominationEndsAt = new Date(Date.now() + settings.nominationDays * 24 * 60 * 60 * 1000)
      const votingEndsAt = new Date(Date.now() + (settings.nominationDays + settings.votingDays) * 24 * 60 * 60 * 1000)

      const election = await prisma.clubElection.create({
        data: {
          clubId: governanceCase.clubId,
          caseId,
          isConfidenceVote: false,
          stage: ElectionStage.NOMINATION,
          nominationEndsAt,
          votingEndsAt
        }
      })

      await prisma.clubGovernanceCase.update({
        where: { id: caseId },
        data: {
          status: GovernanceCaseStatus.ELECTION_IN_PROGRESS,
          summary: `Yeterli imza toplandı (${newCount}/${requiredCount}). Genel seçim adaylık süreci başlatıldı.`
        }
      })

      const memberIds = governanceCase.club.members.map(m => m.userId)
      createNotificationsForUsers({
        userIds: memberIds,
        type: NotificationType.CLUB_ELECTION_STARTED,
        title: 'Kulüp Başkanlığı Seçimi Başladı',
        message: `${governanceCase.club.name} kulübünde adaylık süreci başladı. 2 gün içinde aday olabilirsiniz.`,
        url: `/topluluk/kuluplerim/yonet/${governanceCase.clubId}?tab=governance`
      }).catch(() => {})

      return { election, type: 'GENERAL_ELECTION' }
    }
  }

  return { signed: true, current: newCount, target: requiredCount }
}

export async function concludeElection(electionId: string) {
  const election = await prisma.clubElection.findUnique({
    where: { id: electionId },
    include: {
      club: {
        include: {
          members: true
        }
      },
      candidates: {
        include: {
          user: true,
          votes: true
        }
      },
      votes: true
    }
  })

  if (!election || election.stage === ElectionStage.COMPLETED || election.stage === ElectionStage.CANCELLED) {
    return
  }

  if (election.stage !== ElectionStage.VOTING || new Date() < election.votingEndsAt) {
    throw new Error('Oylama süresi dolmadan seçim sonuçlandırılamaz.')
  }

  const settings = await getClubGovernanceSettings(election.clubId)
  const totalEligible = await getActiveMemberCount(election.clubId)

  // 1. Confidence Vote Resolution
  if (election.isConfidenceVote) {
    const totalVotes = election.votes.length
    const yesVotes = election.votes.filter(v => v.isYes === true).length
    const quorumReached = (totalVotes / Math.max(1, totalEligible)) >= settings.confidenceQuorum
    const passed = quorumReached && (yesVotes > totalVotes / 2)

    if (passed && election.targetUserId) {
      if (settings.autoHandoverEnabled) {
        await performAtomicHandover({
          clubId: election.clubId,
          newPresidentId: election.targetUserId,
          transitionReason: 'CONFIDENCE_VOTE',
          caseId: election.caseId,
          electionId: election.id
        })
      } else if (election.caseId) {
        await prisma.clubGovernanceCase.update({
          where: { id: election.caseId },
          data: { summary: 'Güven oylaması kabul edildi. Otomatik devir kapalı olduğu için admin onayı bekleniyor.' }
        })
      }

      await prisma.clubElection.update({
        where: { id: electionId },
        data: {
          stage: ElectionStage.COMPLETED,
          winnerId: election.targetUserId,
          resultSummary: settings.autoHandoverEnabled
            ? `Güven oylaması başarıyla sonuçlandı (${yesVotes}/${totalVotes} Evet). Başkan Yardımcısı görevi devraldı.`
            : `Güven oylaması kabul edildi (${yesVotes}/${totalVotes} Evet). Yönetim devri admin onayı bekliyor.`
        }
      })
    } else {
      // Failed confidence vote -> Launch General Election
      const nominationEndsAt = new Date(Date.now() + settings.nominationDays * 24 * 60 * 60 * 1000)
      const votingEndsAt = new Date(Date.now() + (settings.nominationDays + settings.votingDays) * 24 * 60 * 60 * 1000)

      await prisma.clubElection.update({
        where: { id: electionId },
        data: {
          stage: ElectionStage.CANCELLED,
          resultSummary: `Güven oylaması yetersayı (${quorumReached ? 'sağlandı' : 'sağlanamadı'}) veya çoğunluk (${yesVotes}/${totalVotes}) sağlanamadığı için genel seçime geçiliyor.`
        }
      })

      await prisma.clubElection.create({
        data: {
          clubId: election.clubId,
          caseId: election.caseId,
          isConfidenceVote: false,
          stage: ElectionStage.NOMINATION,
          nominationEndsAt,
          votingEndsAt
        }
      })

      if (election.caseId) {
        await prisma.clubGovernanceCase.update({
          where: { id: election.caseId },
          data: {
            status: GovernanceCaseStatus.ELECTION_IN_PROGRESS,
            summary: 'Güven oylaması yetersiz kaldı. Genel başkanlık seçimi başlatıldı.'
          }
        })
      }
    }
    return
  }

  // 2. General Election Resolution
  if (!election.candidates || election.candidates.length === 0) {
    await prisma.clubElection.update({
      where: { id: electionId },
      data: {
        stage: ElectionStage.COMPLETED,
        resultSummary: 'Aday çıkmadığı için seçim sonuçlandırılamadı.'
      }
    })
    if (election.caseId) {
      await prisma.clubGovernanceCase.update({
        where: { id: election.caseId },
        data: {
          status: GovernanceCaseStatus.RESOLVED,
          resolvedAt: new Date(),
          summary: 'Aday çıkmadığı için seçim ve yönetim süreci kapatıldı.'
        }
      })
    }
    return
  }

  // Count votes for each candidate
  const candidateScores = election.candidates.map(candidate => {
    const voteCount = election.votes.filter(v => v.candidateId === candidate.id).length
    const member = election.club.members.find(m => m.userId === candidate.userId)
    const joinedAt = member ? new Date(member.joinedAt).getTime() : Date.now()
    return {
      candidate,
      userId: candidate.userId,
      voteCount,
      joinedAt
    }
  })

  // Sort by voteCount desc, then tie-breaker: earlier joinedAt asc
  candidateScores.sort((a, b) => {
    if (b.voteCount !== a.voteCount) {
      return b.voteCount - a.voteCount
    }
    return a.joinedAt - b.joinedAt // Earlier join date wins
  })

  const winner = candidateScores[0]

  if (settings.autoHandoverEnabled) {
    await performAtomicHandover({
      clubId: election.clubId,
      newPresidentId: winner.userId,
      transitionReason: 'GENERAL_ELECTION',
      caseId: election.caseId,
      electionId: election.id
    })
  } else if (election.caseId) {
    await prisma.clubGovernanceCase.update({
      where: { id: election.caseId },
      data: { summary: 'Seçim tamamlandı. Otomatik devir kapalı olduğu için admin onayı bekleniyor.' }
    })
  }

  await prisma.clubElection.update({
    where: { id: electionId },
    data: {
      stage: ElectionStage.COMPLETED,
      winnerId: winner.userId,
      resultSummary: `Seçim tamamlandı. Kazanan: ${winner.candidate.user.name || winner.userId} (${winner.voteCount} oy, eşitlik durumunda kıdem önceliği).${settings.autoHandoverEnabled ? '' : ' Yönetim devri admin onayı bekliyor.'}`
    }
  })
}

export async function performAtomicHandover({
  clubId,
  newPresidentId,
  transitionReason,
  caseId,
  electionId
}: {
  clubId: string
  newPresidentId: string
  transitionReason: string
  caseId?: string | null
  electionId?: string | null
}) {
  return await prisma.$transaction(async (tx) => {
    const club = await tx.club.findUnique({
      where: { id: clubId },
      include: {
        members: true
      }
    })

    if (!club) throw new Error('Kulüp bulunamadı.')

    const eligibleMember = club.members.find(member => member.userId === newPresidentId)
    const newPresident = await tx.user.findUnique({
      where: { id: newPresidentId },
      select: { isBanned: true }
    })
    if (!eligibleMember || !newPresident || newPresident.isBanned) {
      throw new Error('Yeni başkan aktif ve yasaksız bir kulüp üyesi olmalıdır.')
    }

    const oldPresidentId = club.ownerId

    // 1. Close current president term
    await tx.clubPresidentTerm.updateMany({
      where: {
        clubId,
        userId: oldPresidentId,
        endedAt: null
      },
      data: {
        endedAt: new Date()
      }
    })

    // 2. Demote old president to MEMBER
    await tx.clubMember.updateMany({
      where: { clubId, userId: oldPresidentId },
      data: { role: ClubRole.MEMBER }
    })

    // 3. Promote new president
    await tx.clubMember.update({
      where: { clubId_userId: { clubId, userId: newPresidentId } },
      data: { role: ClubRole.PRESIDENT }
    })

    // 4. Update Club ownerId & clear vicePresidentId if new president was VP
    const newVicePresidentId = club.vicePresidentId === newPresidentId ? null : club.vicePresidentId
    await tx.club.update({
      where: { id: clubId },
      data: {
        ownerId: newPresidentId,
        vicePresidentId: newVicePresidentId
      }
    })

    // 5. Create new President Term
    await tx.clubPresidentTerm.create({
      data: {
        clubId,
        userId: newPresidentId,
        transitionReason,
        startedAt: new Date()
      }
    })

    // 6. Update Case if provided
    if (caseId) {
      await tx.clubGovernanceCase.update({
        where: { id: caseId },
        data: {
          status: GovernanceCaseStatus.HANDOVER_COMPLETED,
          resolvedAt: new Date(),
          summary: `Yönetim devri başarıyla tamamlandı (${transitionReason}).`
        }
      })
    }

    // 7. Notify members
    const memberIds = club.members.map(m => m.userId)
    createNotificationsForUsers({
      userIds: memberIds,
      type: NotificationType.CLUB_HANDOVER_COMPLETED,
      title: 'Kulüp Yönetim Devri Tamamlandı',
      message: `${club.name} kulübünün yeni başkanı belirlendi ve yetkiler devredildi.`,
      url: `/topluluk/kuluplerim/yonet/${clubId}`
    }).catch(() => {})

    return { success: true, newPresidentId }
  })
}
