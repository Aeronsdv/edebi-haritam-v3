import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import AdminSidebar from "@/components/admin/AdminSidebar";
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

  // Check if user is authenticated
  if (!session?.user?.email) {
    redirect("/");
  }

  // Check if user has admin rights
  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
  });

  if (!user?.isAdmin) {
    redirect("/");
  }

  // Get counts for sidebar
  const [
    usersCount,
    artistsCount,
    booksCount,
    markersCount,
    routesCount,
    collectionsCount,
    newsCount,
    artistEditsCount,
    bookEditsCount,
    openContactsCount,
    clubRequestsCount,
    clubsCount,
    clubEventsCount,
    clubLibraryWorksCount,
    communityEventsCount,
    communityLibraryWorksCount,
    communityPostsCount
  ] = await Promise.all([
    prisma.user.count(),
    prisma.artist.count(),
    prisma.book.count(),
    prisma.marker.count(),
    prisma.route.count(),
    prisma.collection.count(),
    prisma.news.count(),
    prisma.artistEdit.count({ where: { status: 'PENDING' } }),
    prisma.bookEdit.count({ where: { status: 'PENDING' } }),
    prisma.contact.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
    prisma.clubRequest.count({ where: { status: 'PENDING' } }),
    prisma.club.count(),
    (prisma as any).clubEvent.count(),
    prisma.clubLibraryWork.count(),
    (prisma as any).communityEvent.count(),
    prisma.communityLibraryWork.count(),
    (prisma as any).communityPost.count()
  ]);

  const counts = {
    users: usersCount,
    artists: artistsCount,
    books: booksCount,
    markers: markersCount,
    routes: routesCount,
    collections: collectionsCount,
    news: newsCount,
    artistEdits: artistEditsCount,
    bookEdits: bookEditsCount,
    openContacts: openContactsCount,
    clubRequests: clubRequestsCount,
    clubs: clubsCount,
    clubEvents: clubEventsCount + communityEventsCount,
    clubLibraryWorks: clubLibraryWorksCount + communityLibraryWorksCount,
    communityPosts: communityPostsCount
  };

  return (
    <div className="min-h-screen">
      <div className="mx-auto flex w-full max-w-[98.6rem] flex-col gap-6 px-5 lg:flex-row lg:px-10">
        {/* Sidebar */}
        <AdminSidebar counts={counts} />

        {/* Main Content */}
        <div className="flex-1">
          {children}
        </div>
      </div>
    </div>
  );
}
