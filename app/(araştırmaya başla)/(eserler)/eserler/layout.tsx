import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Türk Edebiyatı Eserleri, Kitaplar ve Tahliller',
  description:
    'Türk edebiyatının klasik romanları, şiir kitapları, hikayeleri ve edebi tahlilleri. Kitapların geçtiği İstanbul mekanlarını keşfedin.',
  keywords: [
    'türk edebiyatı eserleri',
    'kitap incelemeleri',
    'roman özetleri',
    'şiir tahlilleri',
    'klasikler',
    'edebi mekanlar',
  ],
  openGraph: {
    title: 'Türk Edebiyatı Eserleri ve Kitaplar | Edebî Haritam',
    description:
      'Türk edebiyatının başyapıtları, roman özetleri, tahliller ve kitapların geçtiği edebi mekanlar.',
    url: 'https://edebiharitam.com/eserler',
  },
};

export default function BooksLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
