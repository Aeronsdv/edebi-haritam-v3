'use client'

import { Bell } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NotificationPanel } from './NotificationPanel'
import { Button } from '../ui/button'
import * as Popover from '@radix-ui/react-popover'

export function NotificationBell() {
  const [unreadCount, setUnreadCount] = useState(0)
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    fetchUnreadCount()
    const intervalId = setInterval(fetchUnreadCount, 15000)

    const handleRefresh = () => {
      fetchUnreadCount()
    }
    window.addEventListener('refresh-notifications', handleRefresh)

    return () => {
      clearInterval(intervalId)
      window.removeEventListener('refresh-notifications', handleRefresh)
    }
  }, [])

  const fetchUnreadCount = async () => {
    try {
      const response = await fetch('/api/notifications/unread-count')
      if (!response.ok) {
        setUnreadCount(0)
        return
      }
      const data = await response.json()
      if (typeof data?.count === 'number') {
        setUnreadCount(Math.max(0, data.count))
        // Dinamik ada okunmamış sayısını gösterebilsin diye yayınla
        window.dispatchEvent(new CustomEvent('notif-unread-count', { detail: Math.max(0, data.count) }))
      } else {
        setUnreadCount(0)
      }
    } catch (error) {
      console.error('Failed to fetch unread notifications:', error)
      setUnreadCount(0)
    }
  }

  // Tek bir bildirim okunduğunda count'u 1 azalt
  const handleNotificationRead = () => {
    setUnreadCount(prev => Math.max(0, prev - 1))
  }

  // Tüm bildirimler okunduğunda count'u 0 yap
  const handleAllNotificationsRead = () => {
    setUnreadCount(0)
  }

  // Okunmamış bildirim silindiğinde count'u 1 azalt
  const handleNotificationDeleted = (wasUnread: boolean) => {
    if (wasUnread) {
      setUnreadCount(prev => Math.max(0, prev - 1))
    }
  }

  return (
    <Popover.Root open={isOpen} onOpenChange={setIsOpen}>
      <Popover.Trigger asChild>
        <Button
          size="icon"
          className="relative size-9 bg-transparent text-neutral-600 hover:text-neutral-900 hover:bg-black/[0.05] dark:bg-transparent dark:text-neutral-300 dark:hover:text-white dark:hover:bg-white/[0.08] rounded-full"
        >
          <Bell className="size-[18px]" />
          {unreadCount > 0 && (
            <span className="absolute top-0.5 right-0.5 min-w-4 h-4 px-1 rounded-full bg-[#ff3b30] text-[10px] font-semibold text-white flex items-center justify-center ring-2 ring-background animate-in zoom-in-50 duration-300">
              {unreadCount}
            </span>
          )}
        </Button>
      </Popover.Trigger>

      <NotificationPanel 
        open={isOpen}
        onClose={() => setIsOpen(false)}
        onNotificationRead={handleNotificationRead}
        onAllNotificationsRead={handleAllNotificationsRead}
        onNotificationDeleted={handleNotificationDeleted}
      />
    </Popover.Root>
  )
}
