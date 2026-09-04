'use client'

import { useEffect, useState } from 'react'
import { ScrollArea } from '../ui/scroll-area'
import { Card } from '../ui/card'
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
  AtSign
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
    default:
      return Bell
  }
}

const getNotificationColors = (type: string, isRead: boolean) => {
  const baseColors = {
    iconBg: isRead ? 'dark:bg-white/10 bg-black/10' : 'bg-gradient-to-br from-blue-500/40 to-purple-500/40',
    cardBg: isRead
      ? 'dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10'
      : 'bg-gradient-to-r from-blue-500/20 to-purple-500/20 hover:from-blue-500/30 hover:to-purple-500/30'
  }

  switch (type.toUpperCase()) {
    case 'BOOK_APPROVED':
    case 'ARTIST_APPROVED':
      return {
        iconBg: isRead ? 'dark:bg-white/10 bg-black/10' : 'bg-gradient-to-br from-green-500/40 to-emerald-500/40',
        cardBg: isRead
          ? 'dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10'
          : 'bg-gradient-to-r from-green-500/20 to-emerald-500/20 hover:from-green-500/30 hover:to-emerald-500/30'
      }
    case 'BOOK_REJECTED':
    case 'ARTIST_REJECTED':
      return {
        iconBg: isRead ? 'dark:bg-white/10 bg-black/10' : 'bg-gradient-to-br from-red-500/40 to-pink-500/40',
        cardBg: isRead
          ? 'dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10'
          : 'bg-gradient-to-r from-red-500/20 to-pink-500/20 hover:from-red-500/30 hover:to-pink-500/30'
      }
    case 'BADGE_EARNED':
    case 'ACHIEVEMENT_UNLOCKED':
      return {
        iconBg: isRead ? 'dark:bg-white/10 bg-black/10' : 'bg-gradient-to-br from-yellow-500/40 to-orange-500/40',
        cardBg: isRead
          ? 'dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10'
          : 'bg-gradient-to-r from-yellow-500/20 to-orange-500/20 hover:from-yellow-500/30 hover:to-orange-500/30'
      }
    case 'SUPPORT_RESPONSE':
      return {
        iconBg: isRead ? 'dark:bg-white/10 bg-black/10' : 'bg-gradient-to-br from-indigo-500/40 to-cyan-500/40',
        cardBg: isRead
          ? 'dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10'
          : 'bg-gradient-to-r from-indigo-500/20 to-cyan-500/20 hover:from-indigo-500/30 hover:to-cyan-500/30'
      }
    case 'ADMIN':
      return {
        iconBg: isRead ? 'dark:bg-white/10 bg-black/10' : 'bg-gradient-to-br from-purple-500/40 to-violet-500/40',
        cardBg: isRead
          ? 'dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10'
          : 'bg-gradient-to-r from-purple-500/20 to-violet-500/20 hover:from-purple-500/30 hover:to-violet-500/30'
      }
    case 'USER_FOLLOWED':
      return {
        iconBg: isRead ? 'dark:bg-white/10 bg-black/10' : 'bg-gradient-to-br from-emerald-500/40 to-emerald-500/40',
        cardBg: isRead
          ? 'dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10'
          : 'bg-gradient-to-r from-teal-500/20 to-emerald-500/20 hover:from-teal-500/30 hover:to-emerald-500/30'
      }
    case 'USER_PUBLISHED':
      return {
        iconBg: isRead ? 'dark:bg-white/10 bg-black/10' : 'bg-gradient-to-br from-indigo-500/40 to-purple-500/40',
        cardBg: isRead
          ? 'dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10'
          : 'bg-gradient-to-r from-indigo-500/20 to-purple-500/20 hover:from-indigo-500/30 hover:to-purple-500/30'
      }
    case 'USER_MENTIONED':
    case 'MENTION':
      return {
        iconBg: isRead ? 'dark:bg-white/10 bg-black/10' : 'bg-gradient-to-br from-sky-500/40 to-blue-500/40',
        cardBg: isRead
          ? 'dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10'
          : 'bg-gradient-to-r from-sky-500/20 to-blue-500/20 hover:from-sky-500/30 hover:to-blue-500/30'
      }
    case 'POST_LIKED':
    case 'COMMENT_LIKED':
      return {
        iconBg: isRead ? 'dark:bg-white/10 bg-black/10' : 'bg-gradient-to-br from-rose-500/40 to-pink-500/40',
        cardBg: isRead
          ? 'dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10'
          : 'bg-gradient-to-r from-rose-500/20 to-pink-500/20 hover:from-rose-500/30 hover:to-pink-500/30'
      }
    case 'POST_COMMENTED':
    case 'COMMENT_REPLIED':
      return {
        iconBg: isRead ? 'dark:bg-white/10 bg-black/10' : 'bg-gradient-to-br from-blue-500/40 to-cyan-500/40',
        cardBg: isRead
          ? 'dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10'
          : 'bg-gradient-to-r from-blue-500/20 to-cyan-500/20 hover:from-blue-500/30 hover:to-cyan-500/30'
      }
    case 'POST_REPOSTED':
    case 'COMMENT_REPOSTED':
      return {
        iconBg: isRead ? 'dark:bg-white/10 bg-black/10' : 'bg-gradient-to-br from-emerald-500/40 to-teal-500/40',
        cardBg: isRead
          ? 'dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10'
          : 'bg-gradient-to-r from-emerald-500/20 to-teal-500/20 hover:from-emerald-500/30 hover:to-teal-500/30'
      }
    default:
      return baseColors
  }
}

export function NotificationPanel({ onClose, onNotificationRead, onAllNotificationsRead, onNotificationDeleted, open }: NotificationPanelProps) {
  const [notifications, setNotifications] = useState<Notification[]>([])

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
      await fetch('/api/notifications/mark-all-read', {
        method: 'POST',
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
        await fetch(`/api/notifications/${notification.id}/mark-read`, {
          method: 'POST',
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

  return (
    <Popover.Portal>
      <Popover.Content
        className="w-96 z-50"
        sideOffset={16}
        align="end"
        onInteractOutside={onClose}
      >
        <Card
          className="w-full dark:bg-black/50 bg-white/50 backdrop-blur-3xl dark:border-white/10 border-black/10 border-2 p-5 rounded-xl shadow-2xl"
          style={{
            backdropFilter: 'blur(64px)',
            WebkitBackdropFilter: 'blur(64px)',
          }}
        >
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center space-x-2">
              <Bell className="w-5 h-5 dark:text-white" />
              <h3 className="font-semibold dark:text-white text-lg">Bildirimler</h3>
            </div>
            {hasNotifications && (
              allNotificationsRead ? (
                <button
                  onClick={handleDeleteAll}
                  className="text-xs text-red-400 hover:text-red-300 transition-colors font-medium px-2 py-1 rounded-md hover:bg-red-500/20"
                >
                  Tümünü Sil
                </button>
              ) : (
                <button
                  onClick={handleMarkAllRead}
                  className="text-xs text-blue-400 hover:text-blue-300 transition-colors font-medium px-2 py-1 rounded-md hover:bg-blue-500/20"
                >
                  Tümünü Okundu İşaretle
                </button>
              )
            )}
          </div>
          <ScrollArea className="h-[450px]">
            {safeNotifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Bell className="w-12 h-12 dark:text-white mb-3" />
                <p className="dark:text-white text-sm">
                  Henüz bildiriminiz yok
                </p>
                <p className="dark:text-neutral-400 text-neutral-400 text-xs mt-1">
                  Yeni aktiviteler olduğunda burada görünecek
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {safeNotifications.map((notification) => {
                  if (!notification || !notification.id) return null
                  const IconComponent = getNotificationIcon(notification.type || '')
                  const colors = getNotificationColors(notification.type || '', !!notification.isRead)
                  return (
                    <div
                      key={notification.id}
                      className={`p-4 relative rounded-lg transition-all duration-200 group cursor-pointer ${colors.cardBg}`}
                      onClick={() => handleNotificationClick(notification)}
                    >
                      <div className="flex items-start space-x-3">
                        {/* Ikon - Sol tarafta arka plan ile */}
                        <div className={`p-2 rounded-full flex-shrink-0 ${colors.iconBg}`}>
                          <IconComponent
                            className={`w-4 h-4 ${notification.isRead ? 'dark:text-white/70 text-black/70' : 'dark:text-white'
                              }`}
                          />
                        </div>

                        {/* İçerik - Sağ tarafta */}
                        <div className="flex-1 min-w-0">
                          {/* Başlık ve Tarih */}
                          <div className="mb-2">
                            <h4 className={`font-medium text-sm leading-tight ${notification.isRead ? 'dark:text-white/80 text-black/80' : 'dark:text-white'
                              }`}>
                              {notification.title}
                            </h4>
                            <p className="text-xs dark:text-neutral-400 text-neutral-500 mt-1">
                              {notification.createdAt ? formatDistance(new Date(notification.createdAt), new Date(), {
                                addSuffix: true,
                                locale: tr,
                              }) : ''}
                            </p>
                          </div>

                          {/* Mesaj İçeriği */}
                          <p className={`text-sm leading-relaxed ${notification.isRead ? 'dark:text-neutral-500 text-neutral-600' : 'dark:text-neutral-400 text-neutral-500'
                            }`}>
                            {notification.message}
                          </p>
                        </div>
                      </div>

                      <div className='flex items-center'>
                        {/* Silme Butonu */}
                        <button
                          onClick={async (e) => {
                            e.stopPropagation();
                            const wasUnread = !notification.isRead;
                            try {
                              await fetch(`/api/notifications/${notification.id}`, {
                                method: 'DELETE',
                              });
                              // Önce UI'ı güncelle (senkron)
                              onNotificationDeleted(wasUnread);
                              setNotifications((prev) =>
                                Array.isArray(prev) ? prev.filter((item) => item.id !== notification.id) : []
                              );
                              // Sonra notification listesini güncelle
                              fetchNotifications();
                            } catch (error) {
                              console.error('Failed to delete notification:', error);
                            }
                          }}
                          className="absolute top-2 right-2 text-white/40 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100 p-1 rounded-full hover:bg-red-500/20"
                        >
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>

                        {/* Okunmamış bildirim için nokta */}
                        {!notification.isRead && (
                          <div className="absolute top-3.5 right-8 w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </ScrollArea>
        </Card>
      </Popover.Content>
    </Popover.Portal>
  )
}
