import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'İnteraktif İstanbul Edebiyat Haritası',
  description:
    "İstanbul'un sokaklarında şair ve yazarlarımızın izini sürün. Doğdukları evler, vefat yerleri, çalıştıkları mekanlar ve eserlerinde geçen edebi noktalar.",
  keywords: [
    'istanbul edebiyat haritası',
    'interaktif harita',
    'şairlerin evleri',
    'edebi mekanlar',
    'yazar haritası',
    'kültür haritası',
  ],
  openGraph: {
    title: 'İnteraktif İstanbul Edebiyat Haritası | Edebî Haritam',
    description:
      "İstanbul'un sokaklarında şair ve yazarlarımızın izini harita üzerinden keşfedin.",
    url: 'https://edebiharitam.com/harita',
  },
};

export default function MapLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
