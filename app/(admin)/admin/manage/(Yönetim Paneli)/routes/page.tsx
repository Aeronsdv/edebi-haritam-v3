import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import RoutesManagement from "./RoutesManagement";

export default async function RoutesPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    redirect("/");
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
  });

  if (!user?.isAdmin) {
    redirect("/");
  }

  const routes = await prisma.route.findMany({
    include: {
      user: {
        select: {
          name: true,
          email: true,
        },
      },
      markers: true,
      _count: {
        select: {
          markers: true,
          routeViews: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return (
    <div className="bg-neutral-900 rounded-3xl p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold mb-2">Rotalar</h1>
          <p className="text-neutral-400">Sistemdeki tüm rotaları yönetin ve düzenleyin</p>
        </div>
        <div className="text-sm text-neutral-400">
          Toplam: {routes.length} rota
        </div>
      </div>

      <RoutesManagement routes={routes} />
    </div>
  );
}
