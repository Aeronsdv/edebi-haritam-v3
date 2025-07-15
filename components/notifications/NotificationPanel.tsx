'use client'

import { useEffect, useState } from 'react'
import { ScrollArea } from '../ui/scroll-area'
import { Card } from '../ui/card'
import { formatDistance } from 'date-fns'
import { tr } from 'date-fns/locale'
import * as Popover from '@radix-ui/react-popover'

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
  open: boolean
}

export function NotificationPanel({ onClose, onNotificationRead, open }: NotificationPanelProps) {
  const [notifications, setNotifications] = useState<Notification[]>([])

  useEffect(() => {
    fetchNotifications()
  }, [])

  const fetchNotifications = async () => {
    try {
      const response = await fetch('/api/notifications')
      const data = await response.json()
      setNotifications(data)
    } catch (error) {
      console.error('Failed to fetch notifications:', error)
    }
  }

  const handleNotificationClick = async (notification: Notification) => {
    if (!notification.isRead) {
      try {
        await fetch(`/api/notifications/${notification.id}/mark-read`, {
          method: 'POST',
        })
        onNotificationRead()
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
        className="w-80 z-50"
        sideOffset={5}
        align="end"
        onInteractOutside={onClose}
      >
        <Card
          className="w-full bg-white/5 backdrop-blur-md border-white/5 border p-4 rounded-xl"
          style={{
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
          }}
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-white">Bildirimler</h3>
            {notifications.length > 0 && (
              <button
                onClick={async () => {
                  try {
                    await fetch('/api/notifications/mark-all-read', {
                      method: 'POST',
                    });
                    onNotificationRead();
                    fetchNotifications();
                  } catch (error) {
                    console.error('Failed to mark all notifications as read:', error);
                  }
                }}
                className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
              >
                Tümünü Okundu İşaretle
              </button>
            )}
          </div>
          <ScrollArea className="h-[400px]">
            {notifications.length === 0 ? (
              <p className="text-center text-neutral-400 py-4">
                Henüz bildiriminiz yok
              </p>
            ) : (
              <div className="space-y-4">
                {notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`p-3 relative rounded-lg transition-colors group
                      ${notification.isRead ? 'bg-transparent' : 'bg-white/5 hover:bg-white/10'}
                    `}
                  >
                    <div 
                      className="cursor-pointer"
                      onClick={() => handleNotificationClick(notification)}
                    >
                      <h4 className="font-medium text-white">{notification.title}</h4>
                      <p className="text-sm text-neutral-400 mt-1">
                        {notification.message}
                      </p>
                      <p className="text-xs text-muted-foreground mt-2">
                        {formatDistance(new Date(notification.createdAt), new Date(), {
                          addSuffix: true,
                          locale: tr,
                        })}
                      </p>
                    </div>
                    <button
                      onClick={async (e) => {
                        e.stopPropagation();
                        try {
                          await fetch(`/api/notifications/${notification.id}`, {
                            method: 'DELETE',
                          });
                          fetchNotifications();
                        } catch (error) {
                          console.error('Failed to delete notification:', error);
                        }
                      }}
                      className="absolute top-2 right-2 text-white/40 hover:text-white/60 transition-colors opacity-0 group-hover:opacity-100"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </Card>
      </Popover.Content>
    </Popover.Portal>
  )
}
