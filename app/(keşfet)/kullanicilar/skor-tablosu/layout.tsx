import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Liderlik Sıralaması ve Skor Tablosu',
  description:
    'Edebiyat bilgi puanları, okuma hedefleri ve topluluk katkılarıyla öne çıkan edebiyatseverlerin skor tablosu ve sıralaması.',
  keywords: [
    'skor tablosu',
    'liderlik sıralaması',
    'edebiyat puanı',
    'en aktif okuyucular',
  ],
};

export default function LeaderboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
