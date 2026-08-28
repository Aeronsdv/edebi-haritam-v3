import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'AI Edebi Asistan - Yapay Zeka ile Edebiyat Keşfi',
  description:
    'Türk edebiyatı, yazarlar, şairler, akımlar ve edebi dönemler hakkında sorularınızı yanıtlayan yapay zeka destekli edebi asistanınız.',
  keywords: [
    'edebi asistan',
    'edebiyat yapay zeka',
    'ai edebiyat',
    'yazar analizi',
    'edebi dönemler',
    'türk edebiyatı ai',
  ],
  openGraph: {
    title: 'AI Edebi Asistan | Edebî Haritam',
    description:
      'Türk edebiyatı ve yazarlar hakkında sorularınızı yanıtlayan yapay zeka edebiyat asistanı.',
    url: 'https://edebiharitam.com/edebi-asistan',
  },
};

export default function LiteraryAssistantLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
