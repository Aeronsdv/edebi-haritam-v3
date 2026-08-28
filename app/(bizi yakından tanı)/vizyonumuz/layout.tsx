import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Vizyonumuz',
  description:
    'Edebiyatı coğrafya ve mekanla buluşturan, yaşayan ve gelişen Türkiye’nin en kapsamlı dijital edebiyat atlası olma vizyonumuz.',
  openGraph: {
    title: 'Vizyonumuz | Edebî Haritam',
    description:
      'Türkiye’nin en kapsamlı interaktif dijital edebiyat atlası vizyonumuz.',
    url: 'https://edebiharitam.com/vizyonumuz',
  },
};

export default function VisionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
