/** Admin plan formu doğrulaması. */

export interface PlanInput {
  slug?: unknown;
  name?: unknown;
  description?: unknown;
  priceMonthly?: unknown;
  dailyLimit?: unknown;
  monthlyLimit?: unknown;
  maxKeys?: unknown;
  perMinuteLimit?: unknown;
  isDefault?: unknown;
  isActive?: unknown;
  sortOrder?: unknown;
}

function intField(v: unknown, min: number, max: number): number | null {
  const n = Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
}

/** Plan alanlarını doğrular. partial=true ise yalnızca gönderilen alanlar denetlenir. */
type ParsedPlan =
  | { data: Record<string, unknown>; error: null }
  | { data: null; error: string };

export function parsePlanInput(body: PlanInput, partial: boolean): ParsedPlan {
  const data: Record<string, unknown> = {};
  const fail = (msg: string): ParsedPlan => ({ data: null, error: msg });

  if (body.slug !== undefined || !partial) {
    const slug = typeof body.slug === "string" ? body.slug.trim().toLowerCase() : "";
    if (!/^[a-z0-9-]{2,32}$/.test(slug)) return fail("Kısa ad 2-32 karakter; yalnızca küçük harf, rakam ve tire içermeli.");
    data.slug = slug;
  }
  if (body.name !== undefined || !partial) {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (name.length < 1 || name.length > 40) return fail("Plan adı 1-40 karakter olmalı.");
    data.name = name;
  }
  if (body.description !== undefined) {
    const d = typeof body.description === "string" ? body.description.trim() : "";
    if (d.length > 200) return fail("Açıklama en fazla 200 karakter olabilir.");
    data.description = d || null;
  }
  const ints: Array<[keyof PlanInput, number, number, string]> = [
    ["priceMonthly", 0, 100_000_000, "Fiyat"],
    ["dailyLimit", 1, 100_000_000, "Günlük limit"],
    ["monthlyLimit", 1, 1_000_000_000, "Aylık limit"],
    ["maxKeys", 1, 1000, "Anahtar sayısı"],
    ["perMinuteLimit", 1, 100_000, "Dakikalık limit"],
    ["sortOrder", 0, 1000, "Sıra"],
  ];
  for (const [field, min, max, label] of ints) {
    if (body[field] === undefined) {
      if (!partial && (field === "dailyLimit" || field === "monthlyLimit")) return fail(`${label} zorunlu.`);
      continue;
    }
    const n = intField(body[field], min, max);
    if (n === null) return fail(`${label} ${min} ile ${max} arasında bir tam sayı olmalı.`);
    data[field] = n;
  }
  if (typeof data.dailyLimit === "number" && typeof data.monthlyLimit === "number" && data.dailyLimit > data.monthlyLimit) {
    return fail("Günlük limit aylık limitten büyük olamaz.");
  }
  if (body.isActive !== undefined) data.isActive = Boolean(body.isActive);
  if (body.isDefault !== undefined) data.isDefault = Boolean(body.isDefault);
  return { data, error: null };
}
