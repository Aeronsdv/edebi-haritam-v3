import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Mesajlarım ve Destek Taleplerim',
  description: 'Gönderdiğiniz iletişim mesajları ve geri bildirimlerinizin yanıtları.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function MyMessagesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
