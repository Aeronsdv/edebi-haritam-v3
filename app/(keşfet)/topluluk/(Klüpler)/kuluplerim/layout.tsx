import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Kulüplerim',
  description: 'Üyesi ve yöneticisi olduğunuz edebiyat kulüpleri ve kulüp içi etkinlikleriniz.',
};

export default function MyClubsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
