import { prisma } from "@/lib/prisma";
import ClubsListClient from "./ClubsListClient";

export type ClubItem = {
  id: string;
  name: string;
  slug: string;
  description: string;
  logo: string | null;
  category: string | null;
  capacity: number;
  privacy: string;
  points: number;
  isActive: boolean;
  createdAt: Date;
  owner: { id: string; name: string | null; image: string | null };
  vicePresident: { id: string; name: string | null; image: string | null } | null;
  _count: { members: number };
};

export default async function ClubsPage() {
  const clubs = await prisma.club.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      logo: true,
      category: true,
      capacity: true,
      privacy: true,
      points: true,
      isActive: true,
      createdAt: true,
      owner: {
        select: {
          id: true,
          name: true,
          image: true,
        },
      },
      vicePresident: {
        select: {
          id: true,
          name: true,
          image: true,
        },
      },
      _count: {
        select: {
          members: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return <ClubsListClient initialClubs={clubs} />;
}
