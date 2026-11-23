'use client';

import dynamic from 'next/dynamic';

// Leaflet `window` gerektirdiği için sayfa yalnızca tarayıcıda çizilir
const CreateRouteClient = dynamic(() => import('./CreateRouteClient'), {
  ssr: false,
  loading: () => (
    <div className="mx-auto max-w-[83rem] animate-pulse px-5 pt-8 lg:px-6">
      <div className="h-10 w-1/3 rounded-2xl bg-black/[0.06] dark:bg-white/[0.07]" />
      <div className="mt-6 h-[70vh] rounded-[28px] bg-black/[0.04] dark:bg-white/[0.04]" />
    </div>
  ),
});

export default function Page() {
  return <CreateRouteClient />;
}
