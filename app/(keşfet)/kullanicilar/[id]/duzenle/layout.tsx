import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Profili Düzenle',
  description: 'Kullanıcı profil bilgilerinizi, temanızı ve edebiyat tercihlerinizi güncelleyin.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function EditProfileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
