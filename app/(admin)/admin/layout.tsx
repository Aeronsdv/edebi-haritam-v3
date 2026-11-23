import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Yönetim Paneli",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    redirect("/");
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    select: { isAdmin: true, name: true, image: true },
  });

  if (!user?.isAdmin) {
    redirect("/");
  }

  // Kenar çubuğu sayaçları
  const [
    users,
    artists,
    books,
    markers,
    routes,
    collections,
    news,
    artistEdits,
    bookEdits,
    openContacts,
    clubRequests,
    clubs,
    clubEvents,
    communityEvents,
    clubLibraryWorks,
    communityLibraryWorks,
    communityPosts,
    reviews,
    tags,
    stickers,
    gifs,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.artist.count(),
    prisma.book.count(),
    prisma.marker.count(),
    prisma.route.count(),
    prisma.collection.count(),
    prisma.news.count(),
    prisma.artistEdit.count({ where: { status: "PENDING" } }),
    prisma.bookEdit.count({ where: { status: "PENDING" } }),
    prisma.contact.count({ where: { status: { in: ["OPEN", "IN_PROGRESS"] } } }),
    prisma.clubRequest.count({ where: { status: "PENDING" } }),
    prisma.club.count(),
    prisma.clubEvent.count(),
    prisma.communityEvent.count(),
    prisma.clubLibraryWork.count(),
    prisma.communityLibraryWork.count(),
    prisma.communityPost.count(),
    prisma.userReview.count(),
    prisma.communityTag.count(),
    prisma.userCustomSticker.count(),
    prisma.userCustomGif.count(),
  ]);

  const counts = {
    users,
    artists,
    books,
    markers,
    routes,
    collections,
    news,
    artistEdits,
    bookEdits,
    openContacts,
    clubRequests,
    clubs,
    clubEvents: clubEvents + communityEvents,
    clubLibraryWorks: clubLibraryWorks + communityLibraryWorks,
    communityPosts,
    reviews,
    tags,
    media: stickers + gifs,
  };

  return (
    <AdminShell counts={counts} user={{ name: user.name, image: user.image }}>
      {children}
    </AdminShell>
  );
}
