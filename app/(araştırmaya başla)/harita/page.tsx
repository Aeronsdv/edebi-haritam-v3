import Link from 'next/link';
import { Route as RouteIcon, Plus } from 'lucide-react';
import ClientMap, { type Marker } from './ClientMap';
import { getAllMarkers } from '@/lib/public-data';

export default async function HaritaPage() {
  // İşaretler sunucuda önbellekten gelir; harita bileşeni yüklenir yüklenmez çizilebilir
  let initialMarkers: Marker[] | null = null;
  try {
    initialMarkers = JSON.parse(JSON.stringify(await getAllMarkers())) as Marker[];
  } catch (err) {
    console.error('İşaretler sunucuda yüklenemedi:', err);
  }

  return (
    <div className="mx-auto max-w-[83rem] px-3 pb-24 lg:px-6">
      <header className="flex flex-col gap-4 px-2 pb-6 pt-4 sm:flex-row sm:items-end sm:justify-between lg:px-4 lg:pt-6">
        <div>
          <p className="mb-1 text-[13px] font-semibold uppercase tracking-[0.08em] text-blue-600 dark:text-blue-400">Araştırmaya başla</p>
          <h1 className="text-4xl font-semibold tracking-[-0.04em] sm:text-[52px] sm:leading-[1.04]">Edebî harita</h1>
          <p className="mt-2 max-w-2xl text-[16px] text-neutral-500 dark:text-neutral-400">
            Yazarların yaşadığı, okuduğu, çalıştığı ve son yolculuğuna uğurlandığı yerler, İstanbul&apos;un üzerinde.
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Link href="/harita/rotalar" className="press inline-flex h-10 items-center gap-2 rounded-full bg-black/[0.05] px-4 text-[14px] font-medium hover:bg-black/[0.08] dark:bg-white/[0.08]">
            <RouteIcon className="size-4" /> Rotalar
          </Link>
          <Link href="/harita/rotalar/olustur" className="press inline-flex h-10 items-center gap-2 rounded-full bg-neutral-900 px-4 text-[14px] font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900">
            <Plus className="size-4" /> Rota oluştur
          </Link>
        </div>
      </header>
      <ClientMap initialMarkers={initialMarkers} />
    </div>
  );
}
