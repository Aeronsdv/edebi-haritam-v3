import { prisma } from "@/lib/prisma";
import LibraryListClient from "./LibraryListClient";

export type AdminLibraryEntryItem = {
  id: string;
  workId: string;
  authorId: string;
  title: string;
  description: string | null;
  content: string;
  season: number | null;
  episode: number | null;
  pageNumber: number | null;
  fileUrl: string | null;
  fileName: string | null;
  fileType: string | null;
  fileSize: number | null;
  views: number;
  status: string;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminLibraryWorkItem = {
  id: string;
  clubId?: string;
  authorId: string;
  category: string;
  title: string;
  description: string | null;
  reviewedSubject: string | null;
  createdAt: string;
  updatedAt: string;
  source: "club" | "community";
  club: {
    id: string;
    name: string;
    slug: string;
  };
  author: {
    id: string;
    name: string | null;
    email: string | null;
    image: string | null;
  };
  entries: AdminLibraryEntryItem[];
  _count: {
    followers: number;
  };
};

export default async function AdminLibraryPage() {
  const [clubWorks, communityWorks] = await Promise.all([
    prisma.clubLibraryWork.findMany({
      include: {
        club: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
          },
        },
        entries: {
          orderBy: {
            createdAt: "desc",
          },
        },
        _count: {
          select: {
            followers: true,
          },
        },
      },
    }),
    prisma.communityLibraryWork.findMany({
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
          },
        },
        entries: {
          orderBy: {
            createdAt: "desc",
          },
        },
        _count: {
          select: {
            followers: true,
          },
        },
      },
    }),
  ]);

  // Serialize and normalize
  const serializedClubWorks = clubWorks.map((work: any) => ({
    id: work.id,
    clubId: work.clubId,
    authorId: work.authorId,
    category: work.category,
    title: work.title,
    description: work.description,
    reviewedSubject: work.reviewedSubject,
    createdAt: work.createdAt.toISOString(),
    updatedAt: work.updatedAt.toISOString(),
    source: "club" as const,
    club: work.club,
    author: work.author,
    _count: work._count,
    entries: work.entries.map((entry: any) => ({
      ...entry,
      publishedAt: entry.publishedAt ? entry.publishedAt.toISOString() : null,
      createdAt: entry.createdAt.toISOString(),
      updatedAt: entry.updatedAt.toISOString(),
    })),
  }));

  const serializedCommunityWorks = communityWorks.map((work: any) => ({
    id: work.id,
    authorId: work.authorId,
    category: work.category,
    title: work.title,
    description: work.description,
    reviewedSubject: work.reviewedSubject,
    createdAt: work.createdAt.toISOString(),
    updatedAt: work.updatedAt.toISOString(),
    source: "community" as const,
    club: {
      id: "community",
      name: "Genel Topluluk",
      slug: "topluluk",
    },
    author: work.author,
    _count: work._count,
    entries: work.entries.map((entry: any) => ({
      ...entry,
      publishedAt: entry.publishedAt ? entry.publishedAt.toISOString() : null,
      createdAt: entry.createdAt.toISOString(),
      updatedAt: entry.updatedAt.toISOString(),
    })),
  }));

  const combinedWorks = [...serializedClubWorks, ...serializedCommunityWorks].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return <LibraryListClient initialWorks={combinedWorks} />;
}
