import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Yeni Koleksiyon Oluştur',
  description:
    'Sevdiğiniz yazar, eser ve mekanlardan oluşan kişiselleştirilmiş bir edebi koleksiyon hazırlayın.',
};

export default function NewCollectionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
