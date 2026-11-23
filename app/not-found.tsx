'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Compass, Home, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AppIcon } from '@/components/ui/reveal';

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
    <div className="flex min-h-[75vh] w-full flex-col items-center justify-center p-6 text-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.6, rotate: -20 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 15 }}
      >
        <div className="animate-float">
          <AppIcon icon={Compass} tint="from-blue-500 to-blue-700" className="size-20" iconClassName="size-10" />
        </div>
      </motion.div>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
      >
        <p className="mt-8 text-[13px] font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">Hata 404</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight md:text-6xl">
          Edebî bir <span className="font-serif font-normal italic text-gradient">boşluğa</span> düştünüz.
        </h1>
        <p className="mx-auto mt-4 max-w-md text-[17px] text-neutral-500 dark:text-neutral-400">
          Aradığınız sayfa kaybolmuş görünüyor. Belki de henüz yazılmamış bir hikâyedir…
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button asChild variant="primary" size="lg">
            <Link href="/"><Home className="size-4" /> Ana Sayfaya Dön</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/iletisim"><MessageSquare className="size-4" /> Geri Bildirim</Link>
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
