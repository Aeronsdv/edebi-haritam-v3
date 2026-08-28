import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Eser ve Sanatçı Karşılaştırma Aracı',
  description:
    'İki farklı edebi eseri veya sanatçıyı yan yana koyarak dönem, tema, üslup ve edebi derinlik açısından karşılaştırın.',
  keywords: [
    'edebiyat karşılaştırma',
    'kitap karşılaştırma',
    'yazar karşılaştırma',
    'edebi analiz',
    'türk edebiyatı',
  ],
};

export default function CompareLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
