import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Topluluk Edebi Kütüphanesi',
  description:
    'Topluluk üyelerinin eklediği ve tahlil ettiği geniş edebiyat kütüphanesi, okuma notları ve eser alıntıları.',
  keywords: [
    'topluluk kütüphanesi',
    'okuma listeleri',
    'eser incelemeleri',
    'kitap alıntıları',
    'edebiyat arşivi',
  ],
};

export default function LibraryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
