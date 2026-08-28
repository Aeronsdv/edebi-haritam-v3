import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'İletişim ve Geri Bildirim',
  description:
    'Edebî Haritam ekibi ile iletişime geçin. Soru, öneri, mekan ekleme ve hata bildirimlerinizi bize iletin.',
  openGraph: {
    title: 'İletişim ve Geri Bildirim | Edebî Haritam',
    description:
      'Edebî Haritam ekibi ile iletişime geçin, sorularınızı ve önerilerinizi iletin.',
    url: 'https://edebiharitam.com/iletisim',
  },
};

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
