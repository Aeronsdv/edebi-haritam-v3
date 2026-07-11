import { prisma } from "@/lib/prisma";
import EventsListClient from "./EventsListClient";

export type AdminEventItem = {
  id: string;
  clubId?: string;
  creatorId: string;
  title: string;
  description: string | null;
  type: string;
  startsAt: string;
  endsAt: string | null;
  locationType: string;
  location: string | null;
  capacity: number | null;
  createdAt: string;
  updatedAt: string;
  source: "club" | "community";
  club: {
    id: string;
    name: string;
    slug: string;
  };
  creator: {
    id: string;
    name: string | null;
    email: string | null;
    image: string | null;
  };
  _count: {
    participants: number;
  };
};

export default async function AdminEventsPage() {
  const [clubEvents, communityEvents] = await Promise.all([
    (prisma as any).clubEvent.findMany({
      include: {
        club: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
          },
        },
        _count: {
          select: {
            participants: true,
          },
        },
      },
    }),
    (prisma as any).communityEvent.findMany({
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
          },
        },
        _count: {
          select: {
            participants: true,
          },
        },
      },
    }),
  ]);

  // Serialize and normalize
  const serializedClubEvents = clubEvents.map((event: any) => ({
    id: event.id,
    clubId: event.clubId,
    creatorId: event.creatorId,
    title: event.title,
    description: event.description,
    type: event.type,
    startsAt: event.startsAt.toISOString(),
    endsAt: event.endsAt ? event.endsAt.toISOString() : null,
    locationType: event.locationType,
    location: event.location,
    capacity: event.capacity,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
    source: "club" as const,
    club: event.club,
    creator: event.creator,
    _count: event._count,
  }));

  const serializedCommunityEvents = communityEvents.map((event: any) => ({
    id: event.id,
    creatorId: event.creatorId,
    title: event.title,
    description: event.description,
    type: event.type,
    startsAt: event.startsAt.toISOString(),
    endsAt: event.endsAt ? event.endsAt.toISOString() : null,
    locationType: event.locationType,
    location: event.location,
    capacity: event.capacity,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
    source: "community" as const,
    club: {
      id: "community",
      name: "Genel Topluluk",
      slug: "topluluk",
    },
    creator: event.creator,
    _count: event._count,
  }));

  const combinedEvents = [...serializedClubEvents, ...serializedCommunityEvents].sort(
    (a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime()
  );

  return <EventsListClient initialEvents={combinedEvents} />;
}
