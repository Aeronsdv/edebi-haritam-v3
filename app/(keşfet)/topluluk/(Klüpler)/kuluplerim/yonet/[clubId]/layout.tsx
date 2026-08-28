import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Kulüp Yönetim Paneli',
  description: 'Kulüp ayarları, üye yönetimi, etkinlik ve duyuru planlama paneli.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function ManageClubLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
