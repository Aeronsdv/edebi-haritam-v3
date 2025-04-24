import { prisma } from "@/lib/prisma";
import ArtistEditsClient from "./ArtistEditsClient";

export type ArtistEdit = {
  id: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: Date;
  artist: { name: string };
  user: { name: string | null };
};

export default async function ArtistEditsPage() {
  const artistEdits = await prisma.artistEdit.findMany({
    select: {
      id: true,
      status: true,
      createdAt: true,
      artist: {
        select: {
          name: true,
        },
      },
      user: {
        select: {
          name: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return <ArtistEditsClient initialEdits={artistEdits} />;
}
