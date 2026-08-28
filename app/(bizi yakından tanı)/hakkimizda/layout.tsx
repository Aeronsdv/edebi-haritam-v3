import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Hakkımızda - İstanbul Edebiyat Haritası Projesi',
  description:
    'Edebî Haritam projesi nedir? Türk edebiyatının zengin mirasını mekanlarla buluşturmayı hedefleyen yenilikçi dijital kültür haritası.',
  keywords: [
    'hakkımızda',
    'edebi haritam nedir',
    'istanbul edebiyat projesi',
    'kültürel miras',
  ],
  openGraph: {
    title: 'Hakkımızda | Edebî Haritam',
    description:
      'Türk edebiyatının zengin mirasını mekanlarla buluşturan interaktif kültür platformu.',
    url: 'https://edebiharitam.com/hakkimizda',
  },
};

export default function AboutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
