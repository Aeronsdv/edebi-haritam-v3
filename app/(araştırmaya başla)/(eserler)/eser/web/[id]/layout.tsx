import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Google Books Eser Önizleme',
  description: 'Google Books entegrasyonu ile eserin dijital önizlemesini ve kaynak bilgilerini inceleyin.',
};

export default function GoogleBookLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
