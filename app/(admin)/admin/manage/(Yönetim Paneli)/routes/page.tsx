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

  return <RoutesManagement routes={routes} />;
}
