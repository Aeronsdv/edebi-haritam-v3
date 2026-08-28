import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Yeni Edebi Rota Oluştur',
  description:
    "Kendi edebi yürüyüş rotanızı çizin, mekanları seçin ve diğer edebiyatseverlerle paylaşarak İstanbul'un edebi mirasına katkıda bulunun.",
};

export default function CreateRouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
