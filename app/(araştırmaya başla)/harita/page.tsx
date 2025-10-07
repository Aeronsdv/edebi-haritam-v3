import ClientMap from './ClientMap';

export default function HomePage() {
  return (
    <div className="flex flex-col px-5 sm:px-6 lg:px-10 py-6 min-h-screen">
      <main className="flex-1 relative w-full">
        <h4 className="text-4xl font-semibold dark:text-white text-center mb-6">Edebi Harita</h4>
        <ClientMap />
      </main>
    </div>
  );
}