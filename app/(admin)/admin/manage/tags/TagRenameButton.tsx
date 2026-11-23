"use client";

import { islandPrompt } from "@/lib/island";
import * as React from "react";
import { useRouter } from "next/navigation";
import { Pencil } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

export default function TagRenameButton({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const { toast } = useToast();

  const onClick = async () => {
    const next = (await islandPrompt({ title: "Yeni etiket adı", defaultValue: name }));
    if (!next || next.trim() === name) return;
    const res = await fetch(`/api/admin/tags/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: next }),
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok) {
      toast({ title: "Etiket güncellendi", description: `#${d.name}` });
      router.refresh();
    } else {
      toast({ variant: "destructive", title: "Güncellenemedi", description: d.error });
    }
  };

  return (
    <button
      onClick={onClick}
      className="inline-flex h-8 items-center rounded-full px-2.5 text-neutral-500 transition-colors hover:bg-black/[0.05] hover:text-neutral-900 dark:hover:bg-white/[0.08] dark:hover:text-white"
      title="Yeniden adlandır"
      aria-label="Yeniden adlandır"
    >
      <Pencil className="size-4" />
    </button>
  );
}
