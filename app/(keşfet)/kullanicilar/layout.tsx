import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Edebiyatseverler Topluluğu',
  description:
    'Edebî Haritam platformunun edebiyatsever kullanıcıları, okuma hedefleri, oluşturdukları rotalar ve koleksiyonlar.',
  keywords: [
    'edebiyatseverler',
    'okuyucular',
    'kitap kurtları',
    'edebiyat topluluğu',
  ],
  openGraph: {
    title: 'Edebiyatseverler Topluluğu | Edebî Haritam',
    description:
      'Edebiyat tutkunları ile tanışın, profillerini, rotalarını ve koleksiyonlarını inceleyin.',
    url: 'https://edebiharitam.com/kullanicilar',
  },
};

export default function UsersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
