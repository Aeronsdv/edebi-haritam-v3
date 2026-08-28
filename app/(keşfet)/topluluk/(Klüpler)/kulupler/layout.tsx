import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Edebi Kulüpler ve Okuma Grupları',
  description:
    'İlgi duyduğunuz edebi türlere göre kurulmuş kitap kulüplerine katılın, üyelerle birlikte okuyun ve tartışın.',
  keywords: [
    'edebiyat kulüpleri',
    'kitap kulüpleri',
    'okuma toplulukları',
    'şiir kulübü',
    'roman okuma grubu',
  ],
  openGraph: {
    title: 'Edebi Kulüpler ve Okuma Grupları | Edebî Haritam',
    description:
      'İlgi duyduğunuz edebi alanlara yönelik kulüplere katılın, okuma etkinliklerinde yer alın.',
    url: 'https://edebiharitam.com/topluluk/kulupler',
  },
};

export default function ClubsListLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
