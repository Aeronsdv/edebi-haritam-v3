import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Edebi Koleksiyonlar',
  description:
    'Edebiyatseverler ve araştırmacılar tarafından oluşturulmuş tematik yazar, eser ve rota koleksiyonları.',
  keywords: [
    'edebi koleksiyonlar',
    'kitap listeleri',
    'yazar seçkileri',
    'tematik koleksiyonlar',
    'türk edebiyatı',
  ],
  openGraph: {
    title: 'Edebi Koleksiyonlar | Edebî Haritam',
    description:
      'Tematik yazar, eser ve rota koleksiyonları ile edebiyatı derinlemesine keşfedin.',
    url: 'https://edebiharitam.com/koleksiyonlar',
  },
};

export default function CollectionsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
