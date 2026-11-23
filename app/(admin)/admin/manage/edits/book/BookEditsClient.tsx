'use client';

import ReviewQueue from "@/components/admin/ReviewQueue";
import { BookEdit } from "./page";

export default function BookEditsClient({ initialEdits }: { initialEdits: BookEdit[] }) {
  return (
    <ReviewQueue
      storageKey="admin_manage_edits_book"
      title="Eser düzenlemeleri"
      description="Kullanıcıların eserlere önerdiği değişiklikleri inceleyin."
      currentHref="/admin/manage/edits/book"
      unitName="istek"
      searchPlaceholder="Eser veya kullanıcı ara…"
      items={initialEdits.map((e) => ({
        id: e.id,
        status: e.status,
        createdAt: e.createdAt,
        title: e.book.name,
        user: { name: e.user.name },
        href: `/admin/manage/edits/book/${e.id}`,
      }))}
    />
  );
}
