'use client';

import { Globe, Lock, Mail, Users } from "lucide-react";
import ReviewQueue from "@/components/admin/ReviewQueue";
import { ClubRequestItem } from "./page";

const PRIVACY: Record<string, { label: string; icon: typeof Globe }> = {
  acik: { label: "Açık", icon: Globe },
  kapali: { label: "Kapalı", icon: Lock },
  davetli: { label: "Davetli", icon: Mail },
};

const CATEGORY: Record<string, string> = {
  siir: "Şiir",
  roman: "Roman",
  hikaye: "Hikâye",
  deneme: "Deneme",
  elestiri: "Eleştiri",
  genel: "Genel edebiyat",
  ceviri: "Çeviri",
  diger: "Diğer",
};

export default function ClubRequestsClient({ initialRequests }: { initialRequests: ClubRequestItem[] }) {
  return (
    <ReviewQueue
      storageKey="admin_manage_edits_clubs"
      title="Kulüp başvuruları"
      description="Kullanıcıların açmak istediği yeni kulüpleri inceleyin."
      currentHref="/admin/manage/edits/clubs"
      unitName="başvuru"
      searchPlaceholder="Kulüp adı, kategori veya kullanıcı ara…"
      items={initialRequests.map((r) => {
        const privacy = PRIVACY[r.privacy];
        return {
          id: r.id,
          status: r.status,
          createdAt: r.createdAt,
          title: r.name,
          subtitle: r.description.slice(0, 90),
          image: r.logo,
          user: { name: r.user.name, image: r.user.image },
          href: `/admin/manage/edits/clubs/${r.id}`,
          searchText: `${r.category ?? ""} ${r.user.email ?? ""}`,
          tags: [
            ...(r.category ? [{ label: CATEGORY[r.category] ?? r.category }] : []),
            ...(privacy ? [{ label: privacy.label, icon: privacy.icon }] : []),
            ...(r.capacity ? [{ label: `${r.capacity} kişi`, icon: Users }] : []),
          ],
        };
      })}
    />
  );
}
