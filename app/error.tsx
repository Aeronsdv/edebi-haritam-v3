'use client'

import { Button } from '@/components/ui/button'
import { useEffect } from 'react'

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
    <div className="h-screen w-full flex flex-col items-center justify-center gap-4">
      <h1 className="text-4xl font-bold">Hata!</h1>
      <h2 className="text-xl">Bir şeyler yanlış gitti</h2>
      <p className="text-muted-foreground text-center max-w-md">
        Üzgünüz, bir hata oluştu. Lütfen sayfayı yenilemeyi deneyin veya daha sonra tekrar gelin.
      </p>
      <Button onClick={reset}>Tekrar Dene</Button>
      <a href="/iletisim">Geri Bildirim</a>
    </div>
  )
}
