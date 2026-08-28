import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Gizlilik Politikası ve KVKK Aydınlatma Metni',
  description:
    'Edebî Haritam kullanıcı verilerinin korunması, çerez politikası ve 6698 sayılı KVKK kapsamındaki haklarınız.',
  robots: {
    index: true,
    follow: true,
  },
};

export default function PrivacyPolicyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
