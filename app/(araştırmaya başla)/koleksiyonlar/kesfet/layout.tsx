import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Edebi Koleksiyonları Keşfet',
  description:
    'Popüler, yeni ve öne çıkan edebi koleksiyonları inceleyin, favorilerinize ekleyin ve kendi seçkinizi oluşturun.',
};

export default function DiscoverCollectionsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
