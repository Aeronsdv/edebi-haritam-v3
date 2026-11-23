"use client";

/**
 * Dinamik Ada üzerinden onay / metin isteme / uyarı.
 * Tarayıcının window.confirm / prompt / alert pencerelerinin yerine kullanılır.
 *
 *   if (!(await islandConfirm("Bu gönderi silinsin mi?"))) return;
 *   const name = await islandPrompt({ title: "Yeni etiket adı", defaultValue: "şiir" });
 *   islandAlert("Bir hata oluştu");
 */
import { toast } from "@/components/ui/use-toast";

export type IslandRequest = {
  id: number;
  kind: "confirm" | "prompt";
  title: string;
  description?: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive: boolean;
  defaultValue?: string;
  placeholder?: string;
  resolve: (value: boolean | string | null) => void;
};

export type ConfirmOptions = {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
};

export type PromptOptions = {
  title: string;
  description?: string;
  defaultValue?: string;
  placeholder?: string;
  confirmLabel?: string;
  cancelLabel?: string;
};

let queue: IslandRequest[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function subscribeIsland(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Sırada bekleyen ilk istek (yoksa null). */
export function getIslandRequest(): IslandRequest | null {
  return queue[0] ?? null;
}

export function resolveIsland(id: number, value: boolean | string | null) {
  const req = queue.find((r) => r.id === id);
  if (!req) return;
  queue = queue.filter((r) => r.id !== id);
  req.resolve(value);
  emit();
}

const DESTRUCTIVE = /(sil|kaldır|iptal|geri çek|sıfırla|fabrika ayar|ayrıl)/i;

/** Düz bir metni başlık + açıklama olarak böler: ilk cümle başlık, kalanı açıklama. */
function splitMessage(message: string): { title: string; description?: string } {
  const m = message.trim().match(/^([\s\S]+?[?.!])\s+([\s\S]+)$/);
  if (!m) return { title: message.trim() };
  return { title: m[1], description: m[2] };
}

function enqueue(req: Omit<IslandRequest, "id" | "resolve">): Promise<boolean | string | null> {
  if (typeof window === "undefined") return Promise.resolve(req.kind === "confirm" ? false : null);
  return new Promise((resolve) => {
    queue = [...queue, { ...req, id: nextId++, resolve }];
    emit();
  });
}

/** Onay ister; kullanıcı onaylarsa true döner. */
export function islandConfirm(input: string | ConfirmOptions): Promise<boolean> {
  const opts: ConfirmOptions = typeof input === "string" ? splitMessage(input) : input;
  const text = `${opts.title} ${opts.description ?? ""}`;
  const destructive = opts.destructive ?? DESTRUCTIVE.test(text);
  return enqueue({
    kind: "confirm",
    title: opts.title,
    description: opts.description,
    destructive,
    confirmLabel: opts.confirmLabel ?? (destructive ? (/iptal/i.test(text) ? "İptal et" : /sil|kaldır/i.test(text) ? "Sil" : "Onayla") : "Onayla"),
    cancelLabel: opts.cancelLabel ?? "Vazgeç",
  }) as Promise<boolean>;
}

/** Metin ister; vazgeçilirse null döner. */
export function islandPrompt(input: string | PromptOptions): Promise<string | null> {
  const opts: PromptOptions = typeof input === "string" ? { title: input } : input;
  return enqueue({
    kind: "prompt",
    title: opts.title,
    description: opts.description,
    defaultValue: opts.defaultValue,
    placeholder: opts.placeholder,
    destructive: false,
    confirmLabel: opts.confirmLabel ?? "Kaydet",
    cancelLabel: opts.cancelLabel ?? "Vazgeç",
  }) as Promise<string | null>;
}

/** Uyarı gösterir (adada hata tonunda bildirim). */
export function islandAlert(message: string, description?: string) {
  toast({ variant: "destructive", title: message, description });
}
