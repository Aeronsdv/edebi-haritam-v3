import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Türk Edebiyatı Sanatçıları ve Yazarlar',
  description:
    'İstanbul edebiyat tarihine iz bırakmış Türk edebiyatı şairleri, romancıları, hikayecileri ve düşünürlerinin hayatı, eserleri ve edebi durakları.',
  keywords: [
    'türk edebiyatı sanatçıları',
    'yazarlar',
    'şairler',
    'edebiyatçılar',
    'istanbul şairleri',
    'biyografi',
    'edebiyat arşivi',
  ],
  openGraph: {
    title: 'Türk Edebiyatı Sanatçıları ve Yazarlar | Edebî Haritam',
    description:
      'İstanbul edebiyat tarihine iz bırakmış şair ve yazarlarımızın hayatı, eserleri ve edebi durakları.',
    url: 'https://edebiharitam.com/sanatcilar',
  },
};

export default function ArtistsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
