import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Edebi Etkinlikler ve Buluşmalar',
  description:
    'Kitap kulübü toplantıları, yazar söyleşileri, şiir dinletileri ve edebi atölyelere katılın.',
  keywords: [
    'edebiyat etkinlikleri',
    'kitap kulübü buluşması',
    'şiir dinletisi',
    'yazar söyleşisi',
    'edebiyat atölyesi',
  ],
};

export default function EventsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
