import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Platform Güncellemeleri ve Sürüm Notları',
  description:
    'Edebî Haritam platformuna eklenen yenilikler, geliştirilen özellikler, performans iyileştirmeleri ve sürüm değişiklik günlükleri.',
  keywords: [
    'sürüm notları',
    'platform güncellemeleri',
    'changelog',
    'yeni özellikler',
    'edebiharitam',
  ],
  openGraph: {
    title: 'Platform Güncellemeleri ve Sürüm Notları | Edebî Haritam',
    description:
      'Edebî Haritam platformuna eklenen en yeni özellikler ve sürüm notları.',
    url: 'https://edebiharitam.com/guncellemeler',
  },
};

export default function UpdatesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
