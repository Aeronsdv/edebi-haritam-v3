'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Compass, Home, MessageSquare } from 'lucide-react';

export default function NotFound() {
  useEffect(() => {
    // Ping easter egg for 404
    fetch('/api/easter-egg', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: '404' }),
    }).catch(() => {});
  }, []);

  return (
    <div className="min-h-[80vh] w-full flex flex-col items-center justify-center p-6 text-center">
      <div className="w-16 h-16 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center mb-4">
        <Compass className="w-8 h-8 animate-pulse" />
      </div>
      <h1 className="text-6xl font-extrabold tracking-tight mb-2 dark:text-white text-neutral-900">404</h1>
      <h2 className="text-xl font-semibold mb-2 dark:text-neutral-200 text-neutral-800">Edebi Bir Boşluğa Düştünüz</h2>
      <p className="text-muted-foreground max-w-md text-sm mb-6">
        Aradığınız rota veya sayfa kaybolmuş görünüyor. Belki de henüz yazılmamış bir hikayedir...
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button asChild className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white gap-2">
          <Link href="/">
            <Home className="w-4 h-4" />
            Ana Sayfaya Dön
          </Link>
        </Button>
        <Button asChild variant="outline" className="rounded-xl gap-2">
          <Link href="/iletisim">
            <MessageSquare className="w-4 h-4" />
            Geri Bildirim
          </Link>
        </Button>
      </div>
    </div>
  );
}
