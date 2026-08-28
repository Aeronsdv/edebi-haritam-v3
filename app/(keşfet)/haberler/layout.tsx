import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Edebiyat Haberleri ve Kültür Sanat Gündemi',
  description:
    'Edebiyat dünyasından güncel haberler, yeni çıkan kitaplar, anma etkinlikleri, sergiler ve edebiyat bülteni.',
  keywords: [
    'edebiyat haberleri',
    'kültür sanat',
    'kitap haberleri',
    'yazar anmaları',
    'edebiyat bülteni',
  ],
  openGraph: {
    title: 'Edebiyat Haberleri ve Kültür Sanat | Edebî Haritam',
    description:
      'Edebiyat dünyasından en son haberler, etkinlikler ve edebiyat gündemi.',
    url: 'https://edebiharitam.com/haberler',
  },
};

export default function NewsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
