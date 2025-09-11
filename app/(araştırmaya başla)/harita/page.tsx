import { Suspense } from 'react';
import ClientMap from './ClientMap';

export default function HomePage() {
  return (
    <div className="flex h-screen px-5 sm:px-6 lg:px-10 pb-26 max-md:-mt-20">
      <main className="flex-1 relative">
      <h4 className="text-4xl font-semibold text-white text-center mb-4">Edebi Harita</h4>
        <Suspense fallback={<div>Harita yükleniyor...</div>}>
          <ClientMap />
        </Suspense>
      </main>
    </div>
  );
}