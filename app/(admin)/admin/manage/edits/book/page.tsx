import { prisma } from "@/lib/prisma";
import BookEditsClient from "./BookEditsClient";

export type BookEdit = {
  id: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: Date;
  book: { name: string };
  user: { name: string | null };
};

export default async function BookEditsPage() {
  const bookEdits = await prisma.bookEdit.findMany({
    select: {
      id: true,
      status: true,
      createdAt: true,
      book: {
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

  return <BookEditsClient initialEdits={bookEdits} />;
}
