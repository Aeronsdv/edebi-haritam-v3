import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Edebiyat Topluluğu ve Tartışmalar',
  description:
    'Edebiyat tutkunlarının bir araya geldiği, yazar ve eserlerin tartışıldığı, edebi incelemelerin paylaşıldığı canlı edebiyat platformu.',
  keywords: [
    'edebiyat topluluğu',
    'kitap kulübü',
    'edebi tartışmalar',
    'yazar yorumları',
    'kitap tahlili',
    'edebiyat forumu',
  ],
  openGraph: {
    title: 'Edebiyat Topluluğu ve Tartışmalar | Edebî Haritam',
    description:
      'Edebiyat tutkunlarının bir araya geldiği, yazar ve eserlerin tartışıldığı canlı edebiyat topluluğu.',
    url: 'https://edebiharitam.com/topluluk',
  },
};

export default function CommunityLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
