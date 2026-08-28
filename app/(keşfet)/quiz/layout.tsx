import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Edebiyat Quizleri ve Bilgi Yarışmaları',
  description:
    'Türk edebiyatı bilginizi sınayın. Şairler, romanlar, edebi dönemler ve İstanbul mekanları hakkında testler çözün, puan toplayın.',
  keywords: [
    'edebiyat quiz',
    'edebiyat testi',
    'yazar bilgi yarışması',
    'şiir testi',
    'türk edebiyatı quiz',
  ],
  openGraph: {
    title: 'Edebiyat Quizleri ve Bilgi Testleri | Edebî Haritam',
    description:
      'Türk edebiyatı bilginizi sınayın, eğlenceli edebiyat testleri çözün ve puan kazanın.',
    url: 'https://edebiharitam.com/quiz',
  },
};

export default function QuizLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
