'use client';

import ReviewQueue from "@/components/admin/ReviewQueue";
import { ArtistEdit } from "./page";

export default function ArtistEditsClient({ initialEdits }: { initialEdits: ArtistEdit[] }) {
  return (
    <ReviewQueue
      storageKey="admin_manage_edits_artist"
      title="Sanatçı düzenlemeleri"
      description="Kullanıcıların sanatçı profillerine önerdiği değişiklikleri inceleyin."
      currentHref="/admin/manage/edits/artist"
      unitName="istek"
      searchPlaceholder="Sanatçı veya kullanıcı ara…"
      items={initialEdits.map((e) => ({
        id: e.id,
        status: e.status,
        createdAt: e.createdAt,
        title: e.artist.name,
        user: { name: e.user.name },
        href: `/admin/manage/edits/artist/${e.id}`,
      }))}
    />
  );
}
