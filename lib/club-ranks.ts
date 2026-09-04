export interface ClubRankInfo {
  key: 'STARTER' | 'BRONZE' | 'SILVER' | 'GOLD' | 'DIAMOND'
  name: string
  clubLevelName: string
  minPoints: number
  nextThreshold: number | null
  badgeColor: string
  textColor: string
  bgGradient: string
  borderColor: string
  iconName: string
}

export const CLUB_RANK_THRESHOLDS: ClubRankInfo[] = [
  {
    key: 'DIAMOND',
    name: 'Elmas Rütbe',
    clubLevelName: 'Elmas Kulüp',
    minPoints: 15000,
    nextThreshold: null,
    badgeColor: '#06b6d4',
    textColor: 'text-cyan-400',
    bgGradient: 'from-cyan-500/20 to-blue-600/20',
    borderColor: 'border-cyan-500/40',
    iconName: 'Gem'
  },
  {
    key: 'GOLD',
    name: 'Altın Rütbe',
    clubLevelName: 'Altın Kulüp',
    minPoints: 10000,
    nextThreshold: 15000,
    badgeColor: '#eab308',
    textColor: 'text-amber-400',
    bgGradient: 'from-amber-500/20 to-yellow-600/20',
    borderColor: 'border-amber-500/40',
    iconName: 'Crown'
  },
  {
    key: 'SILVER',
    name: 'Gümüş Rütbe',
    clubLevelName: 'Gümüş Kulüp',
    minPoints: 5000,
    nextThreshold: 10000,
    badgeColor: '#94a3b8',
    textColor: 'text-slate-300',
    bgGradient: 'from-slate-400/20 to-slate-600/20',
    borderColor: 'border-slate-400/40',
    iconName: 'Award'
  },
  {
    key: 'BRONZE',
    name: 'Bronz Rütbe',
    clubLevelName: 'Bronz Kulüp',
    minPoints: 2000,
    nextThreshold: 5000,
    badgeColor: '#d97706',
    textColor: 'text-amber-600',
    bgGradient: 'from-amber-700/20 to-orange-800/20',
    borderColor: 'border-amber-700/40',
    iconName: 'Shield'
  },
  {
    key: 'STARTER',
    name: 'Başlangıç',
    clubLevelName: 'Başlangıç Kulübü',
    minPoints: 0,
    nextThreshold: 2000,
    badgeColor: '#64748b',
    textColor: 'text-zinc-400',
    bgGradient: 'from-zinc-500/10 to-zinc-700/10',
    borderColor: 'border-zinc-600/30',
    iconName: 'BookOpen'
  }
]

export function getRankForPoints(points: number): ClubRankInfo & { progress: number; pointsToNext: number } {
  const safePoints = Math.max(0, points || 0)
  const current = CLUB_RANK_THRESHOLDS.find(r => safePoints >= r.minPoints) || CLUB_RANK_THRESHOLDS[CLUB_RANK_THRESHOLDS.length - 1]

  let progress = 100
  let pointsToNext = 0

  if (current.nextThreshold !== null) {
    const range = current.nextThreshold - current.minPoints
    const currentInLevel = safePoints - current.minPoints
    progress = Math.min(100, Math.max(0, Math.round((currentInLevel / range) * 100)))
    pointsToNext = Math.max(0, current.nextThreshold - safePoints)
  }

  return {
    ...current,
    progress,
    pointsToNext
  }
}

export function getPersonalRank(points: number) {
  const info = getRankForPoints(points)
  return {
    ...info,
    title: info.name
  }
}

export function getClubLevel(points: number) {
  const info = getRankForPoints(points)
  return {
    ...info,
    title: info.clubLevelName
  }
}
