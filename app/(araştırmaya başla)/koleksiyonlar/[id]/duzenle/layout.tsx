import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Koleksiyonu Düzenle',
  description: 'Koleksiyonunuzun başlığını, açıklamasını ve içeriğini düzenleyin.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function EditCollectionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
