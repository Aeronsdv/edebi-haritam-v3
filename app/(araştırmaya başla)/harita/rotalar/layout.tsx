import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Edebi Keşif ve Yürüyüş Rotaları',
  description:
    "İstanbul'da şairlerin ve yazarların izinden giden tematik edebi yürüyüş ve keşif rotaları. Kendi rotanızı çizin veya mevcut rotaları takip edin.",
  keywords: [
    'edebi rotalar',
    'istanbul yürüyüş rotaları',
    'kültür turları',
    'edebiyat gezileri',
    'yazar rotaları',
  ],
  openGraph: {
    title: 'Edebi Keşif ve Yürüyüş Rotaları | Edebî Haritam',
    description:
      "İstanbul'da şairlerin ve yazarların izinden giden tematik edebi rotalar.",
    url: 'https://edebiharitam.com/harita/rotalar',
  },
};

export default function RoutesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
