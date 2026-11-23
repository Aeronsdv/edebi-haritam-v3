'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { formatDistance } from 'date-fns'
import { tr } from 'date-fns/locale'
import * as Popover from '@radix-ui/react-popover'
import {
  Bell,
  Heart,
  MessageSquare,
  UserPlus,
  Award,
  AlertCircle,
  MapPin,
  BookOpen,
  Users,
  Settings,
  Gift,
  CheckCircle,
  XCircle,
  User,
  HeadphonesIcon,
  Rss,
  Repeat2,
  AtSign,
  X,
  CheckCheck,
  Trash2,
  Star,
  Inbox,
  MailOpen,
  PencilLine,
  Vote,
  Crown,
  Shield,
  Sparkles,
} from 'lucide-react'

interface Notification {
  id: string
  title: string
  message: string
  type: string
  url?: string
  isRead: boolean
  createdAt: string
}

interface NotificationPanelProps {
  onClose: () => void
  onNotificationRead: () => void
  onAllNotificationsRead: () => void
  onNotificationDeleted: (wasUnread: boolean) => void
  open: boolean
}

const getNotificationIcon = (type: string) => {
  switch (type.toUpperCase()) {
    // Prisma Schema'daki NotificationType enum değerleri
    case 'BOOK_APPROVED':
      return CheckCircle
    case 'BOOK_REJECTED':
      return XCircle
    case 'ARTIST_APPROVED':
      return CheckCircle
    case 'ARTIST_REJECTED':
      return XCircle
    case 'BADGE_EARNED':
    case 'ACHIEVEMENT_UNLOCKED':
      return Award
    case 'SUPPORT_RESPONSE':
      return HeadphonesIcon
    case 'ADMIN':
      return Settings
    case 'USER_FOLLOWED':
      return UserPlus
    case 'USER_PUBLISHED':
      return Rss
    case 'USER_MENTIONED':
    case 'MENTION':
      return AtSign
    case 'POST_LIKED':
    case 'COMMENT_LIKED':
      return Heart
    case 'POST_COMMENTED':
    case 'COMMENT_REPLIED':
      return MessageSquare
    case 'POST_REPOSTED':
    case 'COMMENT_REPOSTED':
      return Repeat2

    // Eski uyumluluk için Türkçe ve İngilizce değerler
    case 'LIKE':
    case 'BEĞENİ':
      return Heart
    case 'COMMENT':
    case 'YORUM':
      return MessageSquare
    case 'FOLLOW':
    case 'TAKİP':
      return UserPlus
    case 'BADGE':
    case 'ROZET':
    case 'ACHIEVEMENT':
      return Award
    case 'MAP':
    case 'HARİTA':
      return MapPin
    case 'BOOK':
    case 'KİTAP':
    case 'ESER':
      return BookOpen
    case 'ARTIST':
    case 'SANATÇI':
      return User
    case 'COLLECTION':
    case 'KOLEKSİYON':
      return Users
    case 'SYSTEM':
    case 'SİSTEM':
      return Settings
    case 'REWARD':
    case 'ÖDÜL':
      return Gift
    case 'WARNING':
    case 'UYARI':
      return AlertCircle
    case 'USER_REVIEWED':
      return Star
    case 'CLUB_APPLICATION_RECEIVED':
      return Inbox
    case 'CLUB_APPLICATION_APPROVED':
    case 'CLUB_SUBMISSION_APPROVED':
      return CheckCircle
    case 'CLUB_APPLICATION_REJECTED':
    case 'CLUB_SUBMISSION_REJECTED':
      return XCircle
    case 'CLUB_INVITATION_RECEIVED':
      return MailOpen
    case 'CLUB_SUBMISSION_REVISION':
      return PencilLine
    case 'CLUB_GOVERNANCE_WARNING':
      return AlertCircle
    case 'CLUB_ELECTION_STARTED':
      return Vote
    case 'CLUB_HANDOVER_COMPLETED':
      return Crown
    case 'CLUB_ROLE_UPDATED':
      return Shield
    case 'CLUB_POINTS_AWARDED':
      return Sparkles
    default:
      return Bell
  }
}

/** Bildirim türüne göre sade ton (yalnızca ikon rengi). */
const getNotificationTone = (type: string): string => {
  switch (type.toUpperCase()) {
    case 'BOOK_APPROVED':
    case 'ARTIST_APPROVED':
    case 'CLUB_APPLICATION_APPROVED':
    case 'CLUB_SUBMISSION_APPROVED':
    case 'USER_FOLLOWED':
    case 'FOLLOW':
    case 'TAKİP':
      return 'text-[#30a46c] dark:text-[#4cc98f]'
    case 'BOOK_REJECTED':
    case 'ARTIST_REJECTED':
    case 'CLUB_APPLICATION_REJECTED':
    case 'CLUB_SUBMISSION_REJECTED':
    case 'CLUB_GOVERNANCE_WARNING':
    case 'WARNING':
    case 'UYARI':
      return 'text-[#e5484d] dark:text-[#ff6369]'
    case 'POST_LIKED':
    case 'COMMENT_LIKED':
    case 'LIKE':
    case 'BEĞENİ':
      return 'text-[#d1607b] dark:text-[#e07f96]'
    case 'BADGE_EARNED':
    case 'ACHIEVEMENT_UNLOCKED':
    case 'BADGE':
    case 'ROZET':
    case 'REWARD':
    case 'CLUB_POINTS_AWARDED':
    case 'CLUB_SUBMISSION_REVISION':
    case 'USER_REVIEWED':
      return 'text-[#cc8410] dark:text-[#f5b544]'
    default:
      return 'text-blue-600 dark:text-blue-400'
  }
}

type Filter = 'all' | 'unread'

function groupLabel(dateStr: string): string {
  const d = new Date(dateStr)
  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const t = d.getTime()
  if (t >= startOfToday) return 'Bugün'
  if (t >= startOfToday - 86400000) return 'Dün'
  if (t >= startOfToday - 6 * 86400000) return 'Bu hafta'
  return 'Daha eski'
}

export function NotificationPanel({ onClose, onNotificationRead, onAllNotificationsRead, onNotificationDeleted, open }: NotificationPanelProps) {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [filter, setFilter] = useState<Filter>('all')

  const safeNotifications = Array.isArray(notifications) ? notifications : []
  const hasNotifications = safeNotifications.length > 0
  const allNotificationsRead = hasNotifications && safeNotifications.every((notification) => notification?.isRead)

  useEffect(() => {
    let isCancelled = false

    const load = async () => {
      await fetchNotifications(isCancelled)
    }

    // Always load once on mount to avoid stale data
    load()

    // Live polling only while popover open
    if (open) {
      const intervalId = setInterval(load, 10000)
      return () => {
        isCancelled = true
        clearInterval(intervalId)
      }
    }

    return () => {
      isCancelled = true
    }
  }, [open])

  const fetchNotifications = async (isCancelled?: boolean) => {
    try {
      const response = await fetch('/api/notifications')
      if (!response.ok) {
        if (!isCancelled) {
          setNotifications([])
        }
        return
      }
      const data = await response.json()
      if (!isCancelled) {
        if (Array.isArray(data)) {
          setNotifications(data)
        } else if (Array.isArray(data?.notifications)) {
          setNotifications(data.notifications)
        } else {
          setNotifications([])
        }
      }
    } catch (error) {
      console.error('Failed to fetch notifications:', error)
      if (!isCancelled) {
        setNotifications([])
      }
    }
  }

  const handleMarkAllRead = async () => {
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
      })
      onAllNotificationsRead()
      fetchNotifications()
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error)
    }
  }

  const handleDeleteAll = async () => {
    try {
      await fetch('/api/notifications', {
        method: 'DELETE',
      })
      onAllNotificationsRead()
      setNotifications([])
    } catch (error) {
      console.error('Failed to delete all notifications:', error)
    }
  }

  const handleNotificationClick = async (notification: Notification) => {
    if (!notification?.id) return

    if (!notification.isRead) {
      try {
        await fetch(`/api/notifications/${notification.id}`, {
          method: 'PATCH',
        })
        // Önce UI'ı güncelle (senkron)
        onNotificationRead()
        setNotifications((prev) =>
          Array.isArray(prev)
            ? prev.map((item) =>
                item.id === notification.id ? { ...item, isRead: true } : item
              )
            : []
        )
        // Sonra notification listesini güncelle
        fetchNotifications()
      } catch (error) {
        console.error('Failed to mark notification as read:', error)
      }
    }

    if (notification.url) {
      window.location.href = notification.url
    }
  }

  const deleteOne = async (notification: Notification) => {
    const wasUnread = !notification.isRead
    onNotificationDeleted(wasUnread)
    setNotifications((prev) => (Array.isArray(prev) ? prev.filter((item) => item.id !== notification.id) : []))
    try {
      await fetch(`/api/notifications/${notification.id}`, { method: 'DELETE' })
      fetchNotifications()
    } catch (error) {
      console.error('Failed to delete notification:', error)
    }
  }

  const unreadCount = safeNotifications.filter((n) => n && !n.isRead).length
  const visible = safeNotifications.filter((n) => n && n.id && (filter === 'all' || !n.isRead))
  const groups: { label: string; items: Notification[] }[] = []
  visible.forEach((n) => {
    const label = n.createdAt ? groupLabel(n.createdAt) : 'Daha eski'
    const g = groups.find((x) => x.label === label)
    if (g) g.items.push(n)
    else groups.push({ label, items: [n] })
  })

  return (
    <Popover.Portal>
      <Popover.Content
        className="z-50 w-[min(390px,calc(100vw-1.5rem))] data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
        sideOffset={14}
        align="end"
        collisionPadding={12}
        onInteractOutside={onClose}
      >
        <div className="overflow-hidden rounded-[24px] border border-black/[0.08] bg-white/90 shadow-[0_30px_80px_-20px_rgb(0_0_0/0.35)] backdrop-blur-2xl backdrop-saturate-150 dark:border-white/10 dark:bg-neutral-900/85">
          {/* Başlık */}
          <div className="flex items-center justify-between px-5 pb-3 pt-4">
            <div className="flex items-center gap-2">
              <h3 className="text-[19px] font-semibold tracking-[-0.02em] text-neutral-900 dark:text-white">Bildirimler</h3>
              {unreadCount > 0 && (
                <span className="rounded-full bg-[#ff3b30] px-1.5 py-px text-[11px] font-semibold text-white">{unreadCount}</span>
              )}
            </div>
            <div className="inline-flex rounded-full bg-black/[0.05] p-0.5 dark:bg-white/[0.07]">
              {(['all', 'unread'] as Filter[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`relative rounded-full px-3 py-1 text-[12px] font-medium transition-colors ${
                    filter === f ? 'text-neutral-900 dark:text-white' : 'text-neutral-500 hover:text-neutral-800 dark:text-neutral-400'
                  }`}
                >
                  {filter === f && (
                    <motion.span
                      layoutId="notif-filter"
                      className="absolute inset-0 rounded-full bg-white shadow-sm dark:bg-white/[0.14]"
                      transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                    />
                  )}
                  <span className="relative">{f === 'all' ? 'Tümü' : 'Okunmamış'}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Liste */}
          <div className="max-h-[min(460px,65vh)] overflow-y-auto overscroll-contain px-2 pb-2">
            {visible.length === 0 ? (
              <div className="flex flex-col items-center px-6 pb-12 pt-10 text-center">
                <motion.span
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ rotate: [0, -12, 10, -6, 0], scale: 1, opacity: 1 }}
                  transition={{ duration: 0.9 }}
                  className="flex size-14 items-center justify-center rounded-full bg-black/[0.04] text-neutral-400 dark:bg-white/[0.06]"
                >
                  {filter === 'unread' ? <CheckCircle className="size-7" strokeWidth={1.6} /> : <Bell className="size-7" strokeWidth={1.6} />}
                </motion.span>
                <p className="mt-4 text-[15px] font-semibold text-neutral-900 dark:text-white">
                  {filter === 'unread' ? 'Hepsini okudunuz' : 'Henüz bildirim yok'}
                </p>
                <p className="mt-1 max-w-[250px] text-[13px] leading-relaxed text-neutral-500">
                  {filter === 'unread'
                    ? 'Okunmamış bildiriminiz kalmadı.'
                    : 'Biri sizi takip ettiğinde, gönderinizi beğendiğinde ya da size yanıt verdiğinde burada görünecek.'}
                </p>
              </div>
            ) : (
              groups.map((group) => (
                <div key={group.label} className="mb-1">
                  <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-neutral-400">{group.label}</p>
                  <AnimatePresence initial={false}>
                    {group.items.map((notification) => {
                      const IconComponent = getNotificationIcon(notification.type || '')
                      const tone = getNotificationTone(notification.type || '')
                      return (
                        <motion.div
                          key={notification.id}
                          layout
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: 40, height: 0 }}
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                          onClick={() => handleNotificationClick(notification)}
                          className="group relative flex cursor-pointer items-start gap-3 rounded-2xl px-3 py-2.5 transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.05]"
                        >
                          {!notification.isRead && (
                            <span className="absolute left-1 top-1/2 size-1.5 -translate-y-1/2 rounded-full bg-blue-600 dark:bg-blue-400" />
                          )}
                          <span className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-black/[0.04] dark:bg-white/[0.07] ${tone}`}>
                            <IconComponent className="size-[17px]" strokeWidth={1.9} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-2">
                              <h4 className={`truncate text-[13.5px] leading-snug ${notification.isRead ? 'font-medium text-neutral-600 dark:text-neutral-300' : 'font-semibold text-neutral-900 dark:text-white'}`}>
                                {notification.title}
                              </h4>
                              <span className="shrink-0 text-[11.5px] text-neutral-400 group-hover:opacity-0">
                                {notification.createdAt
                                  ? formatDistance(new Date(notification.createdAt), new Date(), { addSuffix: false, locale: tr })
                                  : ''}
                              </span>
                            </div>
                            <p className="mt-0.5 line-clamp-2 text-[13px] leading-relaxed text-neutral-500 dark:text-neutral-400">{notification.message}</p>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              deleteOne(notification)
                            }}
                            aria-label="Bildirimi sil"
                            className="absolute right-2.5 top-2.5 flex size-6 items-center justify-center rounded-full bg-black/[0.06] text-neutral-500 opacity-0 transition-opacity hover:bg-red-500/15 hover:text-red-500 group-hover:opacity-100 dark:bg-white/10 dark:text-neutral-300"
                          >
                            <X className="size-3.5" strokeWidth={2.4} />
                          </button>
                        </motion.div>
                      )
                    })}
                  </AnimatePresence>
                </div>
              ))
            )}
          </div>

          {/* Alt eylemler */}
          {hasNotifications && (
            <div className="flex items-center justify-between gap-2 border-t border-black/[0.06] px-3 py-2 dark:border-white/[0.07]">
              <button
                onClick={handleMarkAllRead}
                disabled={allNotificationsRead}
                className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-medium text-blue-600 transition-colors hover:bg-blue-600/10 disabled:pointer-events-none disabled:opacity-40 dark:text-blue-400"
              >
                <CheckCheck className="size-4" /> Tümünü okundu yap
              </button>
              <button
                onClick={handleDeleteAll}
                className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-medium text-neutral-500 transition-colors hover:bg-red-500/10 hover:text-red-500"
              >
                <Trash2 className="size-3.5" /> Temizle
              </button>
            </div>
          )}
        </div>
      </Popover.Content>
    </Popover.Portal>
  )
}
