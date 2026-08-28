import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'AI Edebi Sohbet ve Analiz',
  description: 'Yapay zeka ile edebiyat sohbeti ve edebi tahlil detayları.',
};

export default function AiChatLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
