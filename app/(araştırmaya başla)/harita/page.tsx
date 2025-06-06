import { Suspense } from 'react';
import ClientMap from './ClientMap';

export default function HomePage() {
  return (
    <div className="flex h-screen">
      <main className="flex-1 relative">
      <h4 className="text-4xl font-semibold text-white text-center mb-4">Edebi Harita</h4>
        <Suspense fallback={<div>Harita yükleniyor...</div>}>
          <ClientMap />
        </Suspense>
      </main>
    </div>
  );
}