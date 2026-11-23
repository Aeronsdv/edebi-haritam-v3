'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { RotateCcw, TriangleAlert, MessageSquare } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AppIcon } from '@/components/ui/reveal'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="flex min-h-[75vh] w-full flex-col items-center justify-center p-6 text-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.7 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 220, damping: 16 }}
      >
        <AppIcon icon={TriangleAlert} tint="from-red-400 to-red-600" className="size-20" iconClassName="size-10" />
      </motion.div>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
      >
        <h1 className="mt-8 text-4xl font-semibold tracking-tight md:text-5xl">Bir şeyler ters gitti.</h1>
        <p className="mx-auto mt-4 max-w-md text-[17px] text-neutral-500 dark:text-neutral-400">
          Üzgünüz, beklenmedik bir hata oluştu. Sayfayı yeniden deneyebilir ya da bize haber verebilirsiniz.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button onClick={reset} variant="primary" size="lg"><RotateCcw className="size-4" /> Tekrar Dene</Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/iletisim"><MessageSquare className="size-4" /> Geri Bildirim</Link>
          </Button>
        </div>
      </motion.div>
    </div>
  )
}
