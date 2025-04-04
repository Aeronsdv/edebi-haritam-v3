import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);
  
    if (!session) {
      redirect("/");
      return null;
    }
  
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });
  
    if (!user || !user.isAdmin) {
      redirect("/");
      return null;
    }

  return (
    <div>{children}</div>
  );
}
