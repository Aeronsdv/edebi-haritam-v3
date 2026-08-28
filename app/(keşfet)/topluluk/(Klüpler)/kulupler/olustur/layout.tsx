import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Yeni Edebi Kulüp Kur',
  description:
    'Kendi edebiyat veya okuma kulübünüzü kurun, üyelerinizi toplayın, okuma hedefleri belirleyin ve etkinlikler düzenleyin.',
};

export default function CreateClubLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
