import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Misyonumuz',
  description:
    'Türk edebiyatını yeni nesillere sevdirmek, edebi mekanları belgelemek ve edebiyatseverleri zengin bir dijital arşiv etrafında toplamak.',
  openGraph: {
    title: 'Misyonumuz | Edebî Haritam',
    description:
      'Türk edebiyatını mekanlarla belgeleyip yeni nesillere aktarma misyonumuz.',
    url: 'https://edebiharitam.com/misyonumuz',
  },
};

export default function MissionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
