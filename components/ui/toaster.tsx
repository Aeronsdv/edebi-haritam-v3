'use client'

import * as React from 'react'
import { AnimatePresence, motion, type Transition } from 'framer-motion'
import { Check, TriangleAlert, Bell, X, Home, ShieldCheck, Feather, BookOpen, Compass, MessageCircle, Search, Trash2, CircleHelp, PenLine, Sparkles } from 'lucide-react'
import { getIslandRequest, resolveIsland, subscribeIsland, islandConfirm, islandPrompt, type IslandRequest } from '@/lib/island'
import { usePathname } from 'next/navigation'
import { allNavItems } from '@/lib/navigation'
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from '@/components/ui/toast'
import { GlassLayer } from '@/components/liquid-glass/glass-layer'
import { useToast } from '@/components/ui/use-toast'
import { MarqueeText } from '@/components/ui/MarqueeText'
import { cn } from '@/lib/utils'

const islandSpring: Transition = { type: 'spring', stiffness: 400, damping: 30, mass: 0.9 }
const contentSpring: Transition = { type: 'spring', stiffness: 500, damping: 34 }

type Tone = 'success' | 'error' | 'info' | 'wrapped'

const toneStyles: Record<Tone, { icon: React.ElementType; bg: string; fg: string; bar: string }> = {
  success: { icon: Check, bg: 'bg-[#30d158]', fg: 'text-black', bar: 'bg-[#30d158]' },
  error: { icon: TriangleAlert, bg: 'bg-[#ff453a]', fg: 'text-white', bar: 'bg-[#ff453a]' },
  info: { icon: Bell, bg: 'bg-[#5b6cf9]', fg: 'text-white', bar: 'bg-[#7a8cff]' },
  wrapped: { icon: Sparkles, bg: 'bg-white/20', fg: 'text-white', bar: 'bg-white' },
}

function textOf(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join(' ')
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return textOf(node.props.children)
  return ''
}

/** Varyant + başlıktan bildirim tonunu çıkarır. */
function toneOf(variant: unknown, title: React.ReactNode): Tone {
  if (variant === 'destructive') return 'error'
  if (variant === 'wrapped') return 'wrapped'
  const t = textOf(title).toLocaleLowerCase('tr')
  if (/(hata|başarısız|olmadı|geçersiz)/.test(t)) return 'error'
  if (/(başar|kaydedil|eklendi|güncellendi|tamam|gönderildi|oluşturuldu|silindi|kopyalandı|alındı)/.test(t)) return 'success'
  return 'info'
}

/**
 * Açıkça süre verilmemişse, okunacak metnin uzunluğuna göre süre hesaplar:
 * 4 sn taban + karakter başına ~55 ms (kayan yazının da tamamlanması için), en fazla 15 sn.
 */
function autoDuration(t: { duration?: number; title?: React.ReactNode; description?: React.ReactNode }): number {
  if (typeof t.duration === 'number') return t.duration
  const chars = (textOf(t.title) + textOf(t.description)).length
  return Math.min(15000, Math.max(4000, 4000 + chars * 55))
}

/** Bulunulan sayfanın adı ve ikonu (adanın boştaki bilgisi). */
function useSectionInfo(): { label: string; icon: React.ElementType } {
  const pathname = usePathname() || '/'
  if (pathname === '/') return { label: 'Ana sayfa', icon: Home }
  if (pathname.startsWith('/admin')) return { label: 'Yönetim paneli', icon: ShieldCheck }
  const item = [...allNavItems]
    .sort((x, y) => y.href.length - x.href.length)
    .find((n) => pathname === n.href || pathname.startsWith(n.href + '/'))
  if (item) return { label: item.title, icon: item.icon }
  if (pathname.startsWith('/sanatci/')) return { label: 'Sanatçı', icon: Feather }
  if (pathname.startsWith('/eser/')) return { label: 'Eser', icon: BookOpen }
  return { label: 'Edebî Haritam', icon: Compass }
}

/** Zil ve mesaj bileşenlerinin yayınladığı okunmamış sayıları dinler. */
function useUnreadCounts() {
  const [notif, setNotif] = React.useState(0)
  const [dm, setDm] = React.useState(0)
  React.useEffect(() => {
    const onNotif = (e: Event) => setNotif(Number((e as CustomEvent).detail) || 0)
    const onDm = (e: Event) => setDm(Number((e as CustomEvent).detail) || 0)
    window.addEventListener('notif-unread-count', onNotif)
    window.addEventListener('dm-unread-count', onDm)
    return () => {
      window.removeEventListener('notif-unread-count', onNotif)
      window.removeEventListener('dm-unread-count', onDm)
    }
  }, [])
  return { notif, dm }
}

export function Toaster() {
  const { toasts, dismiss } = useToast()
  const section = useSectionInfo()
  const { notif, dm } = useUnreadCounts()

  const active = toasts.find((t) => t.open !== false)
  const tone = active ? toneOf(active.variant, active.title) : 'info'
  const T = toneStyles[tone]
  const duration = active ? autoDuration(active) : 5000

  const request = React.useSyncExternalStore(subscribeIsland, getIslandRequest, () => null)
  const mode: 'confirm' | 'toast' | 'idle' = request ? 'confirm' : active ? 'toast' : 'idle'
  const isWrapped = mode === 'toast' && tone === 'wrapped'
  const SectionIcon = section.icon
  const islandRef = React.useRef<HTMLDivElement>(null)
  const contentRef = React.useRef<HTMLDivElement>(null)
  const [size, setSize] = React.useState<{ width: number; height: number } | null>(null)

  // İçeriğin hedef boyutunu ölç; dıştaki data-glass-host'u scale yerine gerçek px ile yaylandır
  React.useLayoutEffect(() => {
    const content = contentRef.current
    if (!content) return
    const measure = () => {
      const width = Math.ceil(content.offsetWidth)
      const height = Math.ceil(content.offsetHeight)
      if (width > 0 && height > 0) {
        setSize((prev) => (prev && prev.width === width && prev.height === height ? prev : { width, height }))
      }
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(content)
    return () => ro.disconnect()
  }, [mode, active?.id, request?.id, section.label, notif, dm])

  const syncGlass = React.useCallback(() => {
    islandRef.current?.dispatchEvent(new Event('glass-measure'))
  }, [])

  return (
    <ToastProvider>
      <AnimatePresence>
        {request && (
          <motion.div
            key="island-backdrop"
            aria-hidden
            className="fixed inset-0 z-[100090] bg-black/25 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => resolveIsland(request.id, request.kind === 'prompt' ? null : false)}
          />
        )}
      </AnimatePresence>
      <div
        className={cn(
          'pointer-events-none fixed flex',
          request ? 'z-[100100]' : 'z-[100]',
          // Mobil: alt sekme çubuğunun hemen üstünde, ortada (iOS canlı etkinlik gibi) — Masaüstü: sol alt
          'inset-x-0 bottom-[5.6rem] justify-center',
          'lg:inset-x-auto lg:bottom-5 lg:left-5 lg:justify-start'
        )}
      >
        <motion.div
          ref={islandRef}
          data-glass-host=""
          initial={false}
          animate={size ? { width: size.width, height: size.height } : undefined}
          transition={islandSpring}
          onUpdate={syncGlass}
          onAnimationComplete={syncGlass}
          onClick={(e) => {
            if (mode === 'idle') window.dispatchEvent(new Event('open-command-palette'))
            // Tıklanabilir bildirim (ör. yıllık özet duyurusu): eylemi çalıştır ve bildirimi kapat
            else if (mode === 'toast' && active?.onClick) {
              active.onClick(e as unknown as React.MouseEvent<HTMLLIElement>)
              dismiss(active.id)
            }
          }}
          title={mode === 'idle' ? 'Hızlı arama' : undefined}
          role={mode === 'confirm' ? 'alertdialog' : 'status'}
          aria-live={mode === 'confirm' ? 'assertive' : 'polite'}
          aria-modal={mode === 'confirm' ? true : undefined}
          className={cn(
            'pointer-events-auto relative overflow-visible rounded-[28px]',
            isWrapped
              ? 'bg-violet-600 text-white shadow-lg'
              : [
                  'border border-black/10 bg-white/75 text-neutral-900 shadow-lg backdrop-blur-xl',
                  'dark:border-white/15 dark:bg-neutral-900/75 dark:text-white',
                  'data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900',
                ],
            mode === 'idle' && 'cursor-pointer select-none',
            mode === 'toast' && active?.onClick && 'cursor-pointer'
          )}
        >
          <GlassLayer
            material={isWrapped ? 'tinted' : 'clear'}
            tint={0.45}
            blur={8}
            pull={mode === 'idle'}
            swell={mode === 'idle'}
          />

          {/* İçerik katmanı: cam kenarını kesmeden yay geçişi boyunca taşmayı kendi içinde kırpar */}
          <div className="relative z-10 h-full w-full overflow-hidden rounded-[inherit]">
            <div
              ref={contentRef}
              className={cn(
                'flex items-center',
                mode === 'idle' && 'w-max py-2 pl-2 pr-3',
                mode === 'toast' && 'w-[min(380px,calc(100vw-1.5rem))] py-2.5 pl-2.5 pr-2.5',
                mode === 'confirm' && 'w-[min(400px,calc(100vw-1.5rem))] p-3.5'
              )}
            >
              <AnimatePresence mode="popLayout" initial={false}>
                {mode === 'confirm' && request ? (
                  <motion.div
                    key={`confirm-${request.id}`}
                    className="w-full"
                    initial={{ opacity: 0, filter: 'blur(8px)', scale: 0.94 }}
                    animate={{ opacity: 1, filter: 'blur(0px)', scale: 1 }}
                    exit={{ opacity: 0, filter: 'blur(8px)', scale: 0.94 }}
                    transition={contentSpring}
                  >
                    <IslandConfirm req={request} />
                  </motion.div>
                ) : mode === 'toast' && active ? (
                  <motion.div
                    key={`toast-${active.id}`}
                    className="flex w-full items-center gap-3"
                    initial={{ opacity: 0, filter: 'blur(8px)', scale: 0.94 }}
                    animate={{ opacity: 1, filter: 'blur(0px)', scale: 1 }}
                    exit={{ opacity: 0, filter: 'blur(8px)', scale: 0.94 }}
                    transition={contentSpring}
                  >
                    {/* Ton ikonu */}
                    <motion.span
                      className={cn('relative flex size-10 shrink-0 items-center justify-center rounded-full', T.bg, T.fg)}
                      initial={{ scale: 0.3, rotate: -30 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: 'spring', stiffness: 520, damping: 16, delay: 0.06 }}
                    >
                      <motion.span
                        className={cn('absolute inset-0 rounded-full', T.bg)}
                        initial={{ scale: 1, opacity: 0.55 }}
                        animate={{ scale: 1.9, opacity: 0 }}
                        transition={{ duration: 0.9, ease: 'easeOut', delay: 0.12 }}
                      />
                      <T.icon className="relative size-[19px]" strokeWidth={2.6} />
                    </motion.span>

                    {/* Metin */}
                    <div className="min-w-0 flex-1">
                      {active.title && (
                        <motion.div initial={{ y: 5, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ...contentSpring, delay: 0.08 }}>
                          <MarqueeText as="div" className="text-[14px] font-semibold tracking-[-0.01em]">
                            {active.title}
                          </MarqueeText>
                        </motion.div>
                      )}
                      {active.description && (
                        <motion.div initial={{ y: 5, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ...contentSpring, delay: 0.13 }}>
                          <MarqueeText as="div" className={cn('text-[12.5px]', isWrapped ? 'text-white/85' : 'opacity-65')}>
                            {active.description}
                          </MarqueeText>
                        </motion.div>
                      )}
                    </div>

                    {active.action && (
                      <motion.div
                        className="shrink-0 [&_button]:h-7 [&_button]:rounded-full [&_button]:bg-current/15 [&_button]:px-3 [&_button]:text-[12.5px] [&_button]:font-medium [&_button]:text-current"
                        initial={{ scale: 0.65, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: 'spring', stiffness: 500, damping: 18, delay: 0.16 }}
                      >
                        {active.action}
                      </motion.div>
                    )}

                    <motion.button
                      onClick={(e) => {
                        e.stopPropagation()
                        dismiss(active.id)
                      }}
                      aria-label="Bildirimi kapat"
                      className="flex size-7 shrink-0 items-center justify-center rounded-full bg-current/10 text-current/70 transition-colors hover:bg-current/20 hover:text-current"
                      initial={{ opacity: 0, scale: 0.5 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ ...contentSpring, delay: 0.18 }}
                      whileTap={{ scale: 0.85 }}
                    >
                      <X className="size-3.5" strokeWidth={2.5} />
                    </motion.button>
                  </motion.div>
                ) : (
                  <motion.div
                    key={`idle-${section.label}`}
                    className="flex items-center gap-2 whitespace-nowrap"
                    initial={{ opacity: 0, filter: 'blur(6px)', y: 4 }}
                    animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
                    exit={{ opacity: 0, filter: 'blur(6px)', y: -4 }}
                    transition={contentSpring}
                  >
                    <span className="flex size-7 items-center justify-center rounded-full bg-current/10">
                      <SectionIcon className="size-[15px]" strokeWidth={2} />
                    </span>
                    <span className="max-w-[46vw] truncate text-[13.5px] font-semibold tracking-[-0.01em] lg:max-w-[180px]">{section.label}</span>
                    {(notif > 0 || dm > 0) ? (
                      <span className="ml-0.5 flex items-center gap-1.5 border-l border-current/15 pl-2.5">
                        {notif > 0 && (
                          <span className="flex items-center gap-1 text-[12.5px] font-semibold tabular-nums text-[#ff9f0a]">
                            <Bell className="size-3.5" /> {notif > 99 ? '99+' : notif}
                          </span>
                        )}
                        {dm > 0 && (
                          <span className="flex items-center gap-1 text-[12.5px] font-semibold tabular-nums text-[#30d158]">
                            <MessageCircle className="size-3.5" /> {dm > 99 ? '99+' : dm}
                          </span>
                        )}
                      </span>
                    ) : (
                      <Search className="ml-0.5 size-3.5 opacity-55" />
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Kalan süre çubuğu */}
            {mode === 'toast' && active && Number.isFinite(duration) && (
              <motion.span
                key={`bar-${active.id}`}
                aria-hidden
                className={cn('pointer-events-none absolute bottom-0 left-7 right-7 h-[2px] origin-left rounded-full opacity-80', T.bar)}
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: duration / 1000, ease: 'linear' }}
              />
            )}
          </div>
        </motion.div>
      </div>

      {/* Gizli Radix toast öğeleri — yalnızca süre/kapanma durumunu yönetir */}
      <div className="hidden">
        {toasts.map(function ({ id, title, description, action, ...props }) {
          return (
            <Toast key={id} {...props} duration={autoDuration({ duration: props.duration, title, description })} className="hidden">
              <div className="grid gap-1">
                {title && <ToastTitle>{title}</ToastTitle>}
                {description && <ToastDescription>{description}</ToastDescription>}
              </div>
              {action}
              <ToastClose />
            </Toast>
          )
        })}
        <ToastViewport className="hidden" />
      </div>

      {process.env.NODE_ENV === 'development' && <IslandDevPanel />}
    </ToastProvider>
  )
}

/** Adada onay / metin isteme görünümü */
function IslandConfirm({ req }: { req: IslandRequest }) {
  const [value, setValue] = React.useState(req.defaultValue ?? '')
  const inputRef = React.useRef<HTMLInputElement>(null)
  const confirmRef = React.useRef<HTMLButtonElement>(null)

  const accept = React.useCallback(() => {
    if (req.kind === 'prompt') {
      const v = value.trim()
      if (!v) return
      resolveIsland(req.id, v)
    } else {
      resolveIsland(req.id, true)
    }
  }, [req, value])
  const cancel = React.useCallback(() => resolveIsland(req.id, req.kind === 'prompt' ? null : false), [req])

  React.useEffect(() => {
    const t = setTimeout(() => (req.kind === 'prompt' ? inputRef.current?.select() : confirmRef.current?.focus()), 60)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        cancel()
      } else if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()
        accept()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(t)
      window.removeEventListener('keydown', onKey)
    }
  }, [req, accept, cancel])

  const Icon = req.kind === 'prompt' ? PenLine : req.destructive ? Trash2 : CircleHelp
  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex items-start gap-3">
        <motion.span
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-full',
            req.destructive ? 'bg-[#ff383c] text-white' : 'bg-current/12 text-current'
          )}
          initial={{ scale: 0.3, rotate: -30 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 520, damping: 16, delay: 0.06 }}
        >
          <Icon className="size-[18px]" strokeWidth={2.4} />
        </motion.span>
        <div className="min-w-0 flex-1 pt-0.5">
          <p className="text-pretty text-[14.5px] font-semibold leading-snug tracking-[-0.01em]">{req.title}</p>
          {req.description && <p className="mt-0.5 text-pretty text-[12.5px] leading-snug opacity-65">{req.description}</p>}
        </div>
      </div>

      {req.kind === 'prompt' && (
        <input
          ref={inputRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={req.placeholder}
          className="h-10 w-full rounded-[12px] bg-current/10 px-3 text-[16px] text-current outline-none ring-current/30 placeholder:opacity-45 focus:ring-2 sm:text-[14px]"
        />
      )}

      <div className="flex gap-2">
        <motion.button
          type="button"
          onClick={cancel}
          whileTap={{ scale: 0.95 }}
          className="h-10 flex-1 rounded-full bg-current/10 text-[14px] font-medium text-current transition-colors hover:bg-current/15"
        >
          {req.cancelLabel}
        </motion.button>
        <motion.button
          ref={confirmRef}
          type="button"
          onClick={accept}
          disabled={req.kind === 'prompt' && !value.trim()}
          whileTap={{ scale: 0.95 }}
          className={cn(
            'h-10 flex-1 rounded-full text-[14px] font-semibold outline-none ring-[#3291FF]/50 transition-colors focus-visible:ring-2 disabled:opacity-40',
            req.destructive ? 'bg-[#ff383c] text-white hover:brightness-95' : 'bg-[#0088ff] text-white hover:brightness-95'
          )}
        >
          {req.confirmLabel}
        </motion.button>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Yalnızca geliştirme ortamında: adayı denemek için test düğmeleri     */
/* ------------------------------------------------------------------ */

function IslandDevPanel() {
  const { toast } = useToast()
  const [open, setOpen] = React.useState(false)

  const tests: { label: string; run: () => void }[] = [
    { label: 'Bilgi', run: () => toast({ title: 'Yeni bir bildiriminiz var', description: 'Ahmet Ümit yeni bir eser ekledi.' }) },
    { label: 'Başarı', run: () => toast({ title: 'Koleksiyona eklendi', description: '“Huzur” Okuma Listem koleksiyonuna eklendi.' }) },
    { label: 'Hata', run: () => toast({ variant: 'destructive', title: 'Bir şeyler ters gitti', description: 'Bağlantı kurulamadı, lütfen tekrar deneyin.' }) },
    { label: 'Wrapped', run: () => toast({ variant: 'wrapped', title: `${new Date().getFullYear()} Edebî Yılın hazır ✨`, description: 'Sitede geçirdiğin zaman, en çok gezdiğin sanatçılar ve okuduğun kitaplar seni bekliyor.', duration: 12000 }) },
    {
      label: 'Eylemli (Geri al)',
      run: () =>
        toast({
          title: 'Gönderi silindi',
          description: 'Bu işlemi geri alabilirsiniz.',
          action: (
            <button type="button" onClick={() => toast({ title: 'Geri alındı' })}>
              Geri al
            </button>
          ) as unknown as never,
        }),
    },
    {
      label: 'Uzun metin',
      run: () =>
        toast({
          title: 'Sabahattin Ali — Kürk Mantolu Madonna yeni bir incelemeyle güncellendi',
          description: 'Kayan yazı davranışını test etmek için oldukça uzun bir açıklama metni burada yer alıyor.',
        }),
    },
    { label: 'Uzun süre (10 sn)', run: () => toast({ title: 'Yükleme sürüyor', description: '10 saniye açık kalır.', duration: 10000 }) },
    {
      label: 'Paneli doldur (tüm türler)',
      run: async () => {
        const r = await fetch('/api/dev/notifications', { method: 'POST' })
        const d = await r.json().catch(() => ({}))
        window.dispatchEvent(new Event('refresh-notifications'))
        toast(
          r.ok
            ? { title: `${d.created} test bildirimi eklendi`, description: 'Üstteki zil simgesinden paneli açın.' }
            : { variant: 'destructive', title: 'Bildirimler eklenemedi', description: d.error ?? 'Giriş yaptığınızdan emin olun.' }
        )
      },
    },
    {
      label: 'Test bildirimlerini sil',
      run: async () => {
        const r = await fetch('/api/dev/notifications', { method: 'DELETE' })
        const d = await r.json().catch(() => ({}))
        window.dispatchEvent(new Event('refresh-notifications'))
        toast(r.ok ? { title: `${d.deleted} test bildirimi silindi` } : { variant: 'destructive', title: 'Silinemedi' })
      },
    },
    {
      label: 'Onay (silme)',
      run: async () => {
        const ok = await islandConfirm('Bu gönderi silinsin mi? Bu işlem geri alınamaz.')
        toast({ title: ok ? 'Onaylandı' : 'Vazgeçildi' })
      },
    },
    {
      label: 'Onay (normal)',
      run: async () => {
        const ok = await islandConfirm('Bu bildirim tüm kullanıcılara gönderilecek. Devam edilsin mi?')
        toast({ title: ok ? 'Onaylandı' : 'Vazgeçildi' })
      },
    },
    {
      label: 'Metin iste',
      run: async () => {
        const v = await islandPrompt({ title: 'Yeni etiket adı', defaultValue: 'şiir' })
        toast({ title: v ? `Yeni ad: ${v}` : 'Vazgeçildi' })
      },
    },
    {
      label: 'Art arda (3 bildirim)',
      run: () => {
        toast({ title: 'Birinci bildirim' })
        setTimeout(() => toast({ title: 'Kaydedildi', description: 'İkinci bildirim öncekinin yerini aldı.' }), 1000)
        setTimeout(() => toast({ variant: 'destructive', title: 'Üçüncü: hata' }), 2000)
      },
    },
  ]

  return (
    <div className="fixed right-4 top-20 z-[99] flex flex-col-reverse items-end gap-2 lg:top-auto lg:bottom-6 lg:right-24 lg:flex-col">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={contentSpring}
            className="w-56 origin-bottom-right rounded-2xl border border-black/10 bg-white/90 p-1.5 shadow-xl backdrop-blur-xl dark:border-white/10 dark:bg-neutral-900/90"
          >
            <p className="px-2.5 pb-1 pt-1.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-neutral-400">
              Ada testi · yalnızca dev
            </p>
            {tests.map((t) => (
              <button
                key={t.label}
                onClick={t.run}
                className="block w-full rounded-lg px-2.5 py-1.5 text-left text-[13px] text-neutral-700 hover:bg-black/5 dark:text-neutral-200 dark:hover:bg-white/10"
              >
                {t.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
      <button
        onClick={() => setOpen((o) => !o)}
        className="rounded-full border border-dashed border-neutral-400/60 bg-white/80 px-3 py-1.5 text-[11.5px] font-medium text-neutral-600 backdrop-blur hover:text-neutral-900 dark:bg-neutral-900/80 dark:text-neutral-300 dark:hover:text-white"
      >
        {open ? 'Kapat' : 'Ada testi'}
      </button>
    </div>
  )
}
