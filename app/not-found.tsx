import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function NotFound() {
  return (
    <div className="h-screen w-full flex flex-col items-center justify-center gap-4">
      <h1 className="text-4xl font-bold">404</h1>
      <h2 className="text-xl font-medium">Sayfa Bulunamadı</h2>
      <p className="text-muted-foreground text-center max-w-md">
        Aradığınız sayfa bulunamadı. Sayfa kaldırılmış veya URL değişmiş olabilir.
      </p>
      <Button asChild>
        <Link href="/">Ana Sayfaya Dön</Link>
        <Link href="/iletisim">Geri Bildirim</Link>
      </Button>
    </div>
  )
}
