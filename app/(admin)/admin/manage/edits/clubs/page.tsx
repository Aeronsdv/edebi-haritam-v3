import { prisma } from "@/lib/prisma";
import ClubRequestsClient from "./ClubRequestsClient";

export type ClubRequestItem = {
  id: string;
  name: string;
  category: string | null;
  description: string;
  rules: string | null;
  capacity: string | null;
  privacy: string;
  logo: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: Date;
  user: { id: string; name: string | null; image: string | null; email: string | null };
};

export default async function ClubRequestsPage() {
  const clubRequests = await prisma.clubRequest.findMany({
    select: {
      id: true,
      name: true,
      category: true,
      description: true,
      rules: true,
      capacity: true,
      privacy: true,
      logo: true,
      status: true,
      createdAt: true,
      user: {
        select: {
          id: true,
          name: true,
          image: true,
          email: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return <ClubRequestsClient initialRequests={clubRequests} />;
}
