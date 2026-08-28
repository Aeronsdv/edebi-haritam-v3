import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Mesaj Detayı',
  description: 'İletişim mesajınız ve destek ekibi yanıtı.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function MessageDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
