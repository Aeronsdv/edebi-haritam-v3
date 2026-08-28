import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Kulüp Başvurularım',
  description: 'Katılmak için yaptığınız kulüp üyelik başvurularının durumunu takip edin.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function ClubApplicationsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
