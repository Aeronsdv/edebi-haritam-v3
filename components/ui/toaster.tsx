'use client'

import { useState, useEffect, useRef } from 'react'
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/components/ui/toast"
import { useToast } from "@/components/ui/use-toast"
import { MarqueeText } from "@/components/ui/MarqueeText"
import { cn } from "@/lib/utils"

interface SavedToast {
  id: string
  title?: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactElement
}

export function Toaster() {
  const { toasts } = useToast()
  const [time, setTime] = useState(new Date())
  const [isAnimating, setIsAnimating] = useState(false)
  const [isExiting, setIsExiting] = useState(false)
  const [showColon, setShowColon] = useState(true)
  const hasToasts = toasts.length > 0
  const lastToastsRef = useRef<SavedToast[]>([])

  // Son toast verilerini kaydet (çıkış animasyonu için)
  useEffect(() => {
    if (hasToasts) {
      lastToastsRef.current = toasts.map(({ id, title, description, action }) => ({
        id,
        title,
        description,
        action,
      }))
    }
  }, [toasts, hasToasts])

  // Saat güncellemesi
  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date())
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  // İki nokta açıp sönme animasyonu
  useEffect(() => {
    const colonTimer = setInterval(() => {
      setShowColon(prev => !prev)
    }, 500)

    return () => clearInterval(colonTimer)
  }, [])

  // Apple tarzı spring animasyon kontrolü
  useEffect(() => {
    if (hasToasts) {
      setIsAnimating(true)
      setIsExiting(false)
    } else {
      setIsExiting(true)
      const timeout = setTimeout(() => {
        setIsAnimating(false)
        setIsExiting(false)
      }, 700)
      return () => clearTimeout(timeout)
    }
  }, [hasToasts])

  const formatTimeWithColon = (date: Date) => {
    const hours = date.getHours().toString().padStart(2, '0')
    const minutes = date.getMinutes().toString().padStart(2, '0')
    return { hours, minutes }
  }

  // Gösterilecek toast verileri: aktif toastlar veya çıkış animasyonu sırasında son kaydedilenler
  const displayToasts = hasToasts
    ? toasts.map(({ id, title, description, action }) => ({ id, title, description, action }))
    : isExiting
      ? lastToastsRef.current
      : []

  return (
    <ToastProvider>
      {/* Dynamic Island benzeri container - Apple Spring Physics */}
      <div
        className={cn(
          "fixed z-[100]",
          // Desktop: sol alt, Mobile: sol üst
          "bottom-5 left-5 lg:bottom-5 lg:left-5",
          "lg:top-auto lg:bottom-5",
          "top-5 left-5 lg:top-auto",
          "backdrop-blur-md rounded-full border-2 flex items-center overflow-hidden",
          "shadow-2xl shadow-black/40",
          hasToasts || isAnimating
            ? "dark:bg-white dark:border-white/20 bg-black border-black/20"
            : "dark:bg-white/5 dark:border-white/5 bg-black/5 border-black/5",
          "transition-all ease-[cubic-bezier(0.175,0.885,0.32,1.275)]", // Apple spring easing
          "transform-gpu will-change-transform",
          hasToasts || isAnimating
            ? "w-[340px] h-[68px] px-5 duration-700"
            : "w-[75px] h-[44px] px-4 duration-500"
        )}
        style={{
          transform: hasToasts || isAnimating ? 'scale(1)' : 'scale(0.98)',
        }}
      >
        {/* Saat - Apple tarzı scaling */}
        <div className={cn(
          "font-semibold whitespace-nowrap select-none flex items-center",
          "transition-all duration-400 ease-[cubic-bezier(0.25,0.46,0.45,0.94)]",
          hasToasts || isAnimating
            ? "text-base opacity-100 scale-100 translate-x-0 dark:text-black text-white"
            : "text-sm opacity-95 scale-100 translate-x-0 dark:text-white text-neutral-900"
        )}>
          <span>{formatTimeWithColon(time).hours}</span>
          <span className={cn(
            "mx-[1px] transition-opacity duration-50",
            showColon ? "opacity-100" : "opacity-30"
          )}>
            :
          </span>
          <span>{formatTimeWithColon(time).minutes}</span>
        </div>

        {/* Separator - Apple tarzı */}
        <div className={cn(
          "mx-4 w-[1px] transition-all duration-300",
          hasToasts || isAnimating
            ? "h-8 opacity-100 scale-y-100 dark:bg-black/15 bg-white/15"
            : "h-0 opacity-0 scale-y-0 bg-white/10"
        )} />

        {/* Toast içeriği - Container daralırken overflow:hidden ile klıplenır */}
        <div
          className={cn(
            "flex-1 overflow-hidden whitespace-nowrap",
            hasToasts || isAnimating
              ? "max-w-[260px] dark:text-black text-white"
              : "max-w-0 dark:text-white text-neutral-900"
          )}
          style={{
            opacity: hasToasts || isAnimating ? 1 : 0,
            transition: hasToasts
              ? 'max-width 0.5s cubic-bezier(0.175,0.885,0.32,1.275), opacity 0.3s ease-out'
              : 'max-width 0.5s ease-in, opacity 0.45s ease-in',
          }}
        >
          {displayToasts.map(function ({ id, title, description, action }, index) {
            return (
              <div
                key={id}
                className="flex items-center justify-between"
                style={{
                  animation: hasToasts
                    ? `appleSlideIn 0.6s ease-[cubic-bezier(0.175,0.885,0.32,1.275)] forwards ${index * 0.1}s`
                    : 'none'
                }}
              >
                <div className="flex-1 min-w-0 space-y-0">
                  {title && (
                    <div
                      style={{
                        animation: hasToasts
                          ? `appleFadeIn 0.4s ease-out forwards ${0.2 + index * 0.1}s`
                          : 'none',
                        opacity: hasToasts ? 0 : 1,
                      }}
                    >
                      <MarqueeText
                        as="div"
                        className="text-sm font-semibold"
                      >
                        {title}
                      </MarqueeText>
                    </div>
                  )}
                  {description && (
                    <div
                      style={{
                        animation: hasToasts
                          ? `appleFadeIn 0.4s ease-out forwards ${0.3 + index * 0.1}s`
                          : 'none',
                        opacity: hasToasts ? 0 : 1,
                      }}
                    >
                      <MarqueeText
                        as="div"
                        className="text-xs font-medium opacity-60"
                      >
                        {description}
                      </MarqueeText>
                    </div>
                  )}
                </div>
                {action && (
                  <div
                    className="ml-3 flex-shrink-0"
                    style={{
                      animation: hasToasts
                        ? `appleScaleIn 0.5s ease-[cubic-bezier(0.175,0.885,0.32,1.275)] forwards ${0.4 + index * 0.1}s`
                        : 'none',
                      opacity: hasToasts ? 0 : 1,
                      transform: hasToasts ? 'scale(0.8)' : undefined,
                    }}
                  >
                    {action}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Apple tarzı keyframe animasyonları */}
      <style jsx>{`
        @keyframes appleSlideIn {
          0% {
            opacity: 0;
            transform: translateX(20px) scale(0.95);
          }
          100% {
            opacity: 1;
            transform: translateX(0) scale(1);
          }
        }

        @keyframes appleFadeIn {
          0% {
            opacity: 0;
            transform: translateY(4px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes appleScaleIn {
          0% {
            opacity: 0;
            transform: scale(0.6);
          }
          60% {
            transform: scale(1.05);
          }
          100% {
            opacity: 1;
            transform: scale(1);
          }
        }

        @keyframes appleSlideOut {
          0% {
            opacity: 1;
            transform: translateX(0) scale(1);
          }
          100% {
            opacity: 0;
            transform: translateX(-20px) scale(0.95);
          }
        }
      `}</style>

      {/* Gizli toast elementleri - sadece state yönetimi için */}
      <div className="hidden">
        {toasts.map(function ({ id, title, description, action, ...props }) {
          return (
            <Toast key={id} {...props} className="hidden">
              <div className="grid gap-1">
                {title && <ToastTitle>{title}</ToastTitle>}
                {description && (
                  <ToastDescription>{description}</ToastDescription>
                )}
              </div>
              {action}
              <ToastClose />
            </Toast>
          )
        })}
        <ToastViewport className="hidden" />
      </div>
    </ToastProvider>
  )
}
