'use client';

import dynamic from 'next/dynamic';

// Leaflet `window` gerektirdiği için sayfa yalnızca tarayıcıda çizilir
const RouteDetailClient = dynamic(() => import('./RouteDetailClient'), {
  ssr: false,
  loading: () => (
    <div className="mx-auto grid max-w-[83rem] animate-pulse gap-6 px-5 pt-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:px-6">
      <div className="space-y-4">
        <div className="h-10 w-2/3 rounded-2xl bg-black/[0.06] dark:bg-white/[0.07]" />
        <div className="h-4 w-1/2 rounded-full bg-black/[0.05] dark:bg-white/[0.05]" />
        <div className="h-72 rounded-[24px] bg-black/[0.04] dark:bg-white/[0.04]" />
      </div>
      <div className="h-[70vh] rounded-[28px] bg-black/[0.04] dark:bg-white/[0.04]" />
    </div>
  ),
});

export default function Page() {
  return <RouteDetailClient />;
}
