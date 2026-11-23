"use client";

import { ListHeader } from "@/components/admin/list-kit";
import { islandConfirm } from "@/lib/island";
import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  Card,
  Pill,
  SectionTitle,
  formatDate,
  formatPrice,
  formatRelative,
  inputClass,
  nf,
  primaryButton,
  secondaryButton,
} from "./ui";

interface Plan {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  priceMonthly: number;
  dailyLimit: number;
  monthlyLimit: number;
  maxKeys: number;
  perMinuteLimit: number;
  isDefault: boolean;
  isActive: boolean;
  sortOrder: number;
  userCount: number;
}

interface Overview {
  plans: Plan[];
  stats: { requestsToday: number; requestsThisMonth: number; activeKeys: number };
  topUsers: Array<{ user: { id: string; name: string | null; image: string | null; apiPlan: { name: string } | null }; count: number }>;
  recentDenied: Array<{ id: string; method: string; path: string; status: number; errorCode: string | null; createdAt: string; user: { id: string; name: string | null } | null }>;
}

interface UserRow {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
  apiPlanId: string | null;
  activeKeys: number;
  usedToday: number;
  usedThisMonth: number;
}

type PlanForm = {
  id?: string;
  slug: string;
  name: string;
  description: string;
  price: string;
  dailyLimit: string;
  monthlyLimit: string;
  maxKeys: string;
  perMinuteLimit: string;
  sortOrder: string;
  isDefault: boolean;
  isActive: boolean;
};

const EMPTY_FORM: PlanForm = {
  slug: "",
  name: "",
  description: "",
  price: "0",
  dailyLimit: "1000",
  monthlyLimit: "20000",
  maxKeys: "5",
  perMinuteLimit: "60",
  sortOrder: "10",
  isDefault: false,
  isActive: true,
};

function toForm(p: Plan): PlanForm {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description ?? "",
    price: String(p.priceMonthly / 100),
    dailyLimit: String(p.dailyLimit),
    monthlyLimit: String(p.monthlyLimit),
    maxKeys: String(p.maxKeys),
    perMinuteLimit: String(p.perMinuteLimit),
    sortOrder: String(p.sortOrder),
    isDefault: p.isDefault,
    isActive: p.isActive,
  };
}

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-neutral-700 dark:text-neutral-300">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-neutral-500">{hint}</span>}
    </label>
  );
}

export default function ApiPlansAdminClient() {
  const { toast } = useToast();
  const [overview, setOverview] = useState<Overview | null>(null);
  const [form, setForm] = useState<PlanForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [onlyApi, setOnlyApi] = useState(true);
  const [users, setUsers] = useState<UserRow[] | null>(null);
  const [assigningId, setAssigningId] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    const res = await fetch("/api/admin/api-plans");
    if (res.ok) setOverview(await res.json());
  }, []);

  const loadUsers = useCallback(async (q: string, only: boolean) => {
    const params = new URLSearchParams({ q, ...(only ? { onlyApi: "1" } : {}) });
    const res = await fetch(`/api/admin/api-plans/users?${params}`);
    if (res.ok) setUsers((await res.json()).users);
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    const t = setTimeout(() => loadUsers(query, onlyApi), 250);
    return () => clearTimeout(t);
  }, [query, onlyApi, loadUsers]);

  async function savePlan(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      const payload = {
        slug: form.slug,
        name: form.name,
        description: form.description,
        priceMonthly: Math.round(Number(form.price.replace(",", ".")) * 100),
        dailyLimit: Number(form.dailyLimit),
        monthlyLimit: Number(form.monthlyLimit),
        maxKeys: Number(form.maxKeys),
        perMinuteLimit: Number(form.perMinuteLimit),
        sortOrder: Number(form.sortOrder),
        isDefault: form.isDefault,
        isActive: form.isActive,
      };
      const res = await fetch(form.id ? `/api/admin/api-plans/${form.id}` : "/api/admin/api-plans", {
        method: form.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "Kaydedilemedi", description: data.error });
        return;
      }
      toast({ title: form.id ? "Plan güncellendi" : "Plan oluşturuldu", description: "Yeni limitler bir sonraki istekten itibaren geçerli." });
      setForm(null);
      await Promise.all([loadOverview(), loadUsers(query, onlyApi)]);
    } finally {
      setSaving(false);
    }
  }

  async function deletePlan(id: string) {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/admin/api-plans/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "Silinemedi", description: data.error });
        return;
      }
      toast({ title: "Plan silindi" });
      await loadOverview();
    } finally {
      setDeletingId(null);
    }
  }

  async function assignPlan(userId: string, planId: string) {
    setAssigningId(userId);
    try {
      const res = await fetch("/api/admin/api-plans/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, planId: planId || null }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "Plan atanamadı", description: data.error });
        return;
      }
      setUsers((prev) => prev?.map((u) => (u.id === userId ? { ...u, apiPlanId: data.user.apiPlanId } : u)) ?? null);
      toast({ title: "Plan atandı" });
      loadOverview();
    } finally {
      setAssigningId(null);
    }
  }

  const defaultPlan = overview?.plans.find((p) => p.isDefault);
  const set = (patch: Partial<PlanForm>) => setForm((f) => (f ? { ...f, ...patch } : f));

  return (
    <div className="space-y-6">
      <ListHeader
        title="API planları"
        description="Geliştirici API'sinin plan bazlı günlük/aylık kotaları. Hız Limitleri sayfasındaki kısa süreli kurallardan ayrıdır; yalnızca API anahtarıyla yapılan istekleri sayar."
      />

      {!overview ? (
        <div className="flex justify-center py-20 text-neutral-400"><Loader2 className="animate-spin" /></div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { label: "Bugünkü API isteği", value: overview.stats.requestsToday },
              { label: "Bu ayki API isteği", value: overview.stats.requestsThisMonth },
              { label: "Etkin anahtar", value: overview.stats.activeKeys },
            ].map((s) => (
              <Card key={s.label} className="p-5">
                <p className="text-sm text-neutral-500 dark:text-neutral-400">{s.label}</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-neutral-900 dark:text-white">{nf.format(s.value)}</p>
              </Card>
            ))}
          </div>

          <Card>
            <SectionTitle
              title="Planlar"
              description="Plan atanmamış kullanıcılar varsayılan planı kullanır."
              action={
                <button type="button" className={primaryButton} onClick={() => setForm({ ...EMPTY_FORM })}>
                  <Plus size={16} /> Yeni plan
                </button>
              }
            />
            <div className="-mx-2 overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="text-xs text-neutral-500 dark:text-neutral-400">
                  <tr>
                    <th className="px-2 py-2 font-medium">Plan</th>
                    <th className="px-2 py-2 font-medium">Fiyat</th>
                    <th className="px-2 py-2 text-right font-medium">Günlük</th>
                    <th className="px-2 py-2 text-right font-medium">Aylık</th>
                    <th className="px-2 py-2 text-right font-medium">Dakikalık</th>
                    <th className="px-2 py-2 text-right font-medium">Anahtar</th>
                    <th className="px-2 py-2 text-right font-medium">Kullanıcı</th>
                    <th className="px-2 py-2 font-medium" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.05]">
                  {overview.plans.map((p) => (
                    <tr key={p.id} className={cn(!p.isActive && "opacity-50")}>
                      <td className="px-2 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-neutral-900 dark:text-white">{p.name}</span>
                          <code className="text-xs text-neutral-400">{p.slug}</code>
                          {p.isDefault && <Pill tone="blue">Varsayılan</Pill>}
                          {!p.isActive && <Pill>Pasif</Pill>}
                        </div>
                        {p.description && <p className="mt-0.5 text-xs text-neutral-500">{p.description}</p>}
                      </td>
                      <td className="px-2 py-3 text-neutral-600 dark:text-neutral-300">{formatPrice(p.priceMonthly)}</td>
                      <td className="px-2 py-3 text-right tabular-nums">{nf.format(p.dailyLimit)}</td>
                      <td className="px-2 py-3 text-right tabular-nums">{nf.format(p.monthlyLimit)}</td>
                      <td className="px-2 py-3 text-right tabular-nums">{nf.format(p.perMinuteLimit)}</td>
                      <td className="px-2 py-3 text-right tabular-nums">{p.maxKeys}</td>
                      <td className="px-2 py-3 text-right tabular-nums">{nf.format(p.userCount)}</td>
                      <td className="px-2 py-3">
                        <div className="flex justify-end gap-1">
                            <>
                              <button type="button" aria-label={`${p.name} planını düzenle`} onClick={() => setForm(toForm(p))} className="rounded-full p-2 text-neutral-500 hover:bg-black/[0.05] hover:text-neutral-900 dark:hover:bg-white/[0.08] dark:hover:text-white">
                                <Pencil size={16} />
                              </button>
                              {!p.isDefault && (
                                <button type="button" aria-label={`${p.name} planını sil`} onClick={async () => {
                                    const ok = await islandConfirm({
                                      title: `"${p.name}" planı silinsin mi?`,
                                      description: p.userCount ? `${nf.format(p.userCount)} kullanıcı varsayılan plana taşınacak.` : "Bu plan kalıcı olarak silinecek.",
                                      confirmLabel: "Sil",
                                      destructive: true,
                                    });
                                    if (ok) await deletePlan(p.id);
                                  }}
                                  disabled={deletingId === p.id} className="rounded-full p-2 text-neutral-500 hover:bg-red-500/10 hover:text-red-600">
                                  <Trash2 size={16} />
                                </button>
                              )}
                            </>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card>
            <SectionTitle title="Kullanıcı planları" description="Kullanıcı arayın ve plan atayın. Ödeme altyapısı gelene kadar ücretli planlar buradan atanır." />
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <div className="relative min-w-[240px] flex-1">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ad, e-posta veya kullanıcı kimliği" className={`${inputClass} pl-10`} />
              </div>
              <label className="flex items-center gap-2 text-sm text-neutral-600 dark:text-neutral-300">
                <input type="checkbox" checked={onlyApi} onChange={(e) => setOnlyApi(e.target.checked)} className="h-4 w-4 accent-blue-600" />
                Yalnızca API kullananlar
              </label>
            </div>
            {users === null ? (
              <div className="flex justify-center py-8 text-neutral-400"><Loader2 className="animate-spin" /></div>
            ) : users.length === 0 ? (
              <p className="py-8 text-center text-sm text-neutral-500">Kullanıcı bulunamadı.</p>
            ) : (
              <ul className="divide-y divide-black/[0.05] dark:divide-white/[0.05]">
                {users.map((u) => (
                  <li key={u.id} className="flex items-center gap-4 py-3 max-sm:flex-wrap">
                    {u.image ? (
                      <Image src={u.image} alt="" width={36} height={36} className="rounded-full" />
                    ) : (
                      <div className="h-9 w-9 rounded-full bg-black/[0.06] dark:bg-white/[0.08]" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-neutral-900 dark:text-white">{u.name ?? "İsimsiz"}</p>
                      <p className="truncate text-xs text-neutral-500">{u.email}</p>
                    </div>
                    <div className="text-right text-xs text-neutral-500 dark:text-neutral-400">
                      <p><span className="font-medium tabular-nums text-neutral-900 dark:text-white">{nf.format(u.usedToday)}</span> bugün · <span className="font-medium tabular-nums text-neutral-900 dark:text-white">{nf.format(u.usedThisMonth)}</span> bu ay</p>
                      <p>{u.activeKeys} etkin anahtar</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {assigningId === u.id && <Loader2 size={14} className="animate-spin text-neutral-400" />}
                      <select
                        aria-label={`${u.name ?? "Kullanıcı"} için plan`}
                        value={u.apiPlanId ?? ""}
                        disabled={assigningId === u.id}
                        onChange={(e) => assignPlan(u.id, e.target.value)}
                        className={`${inputClass} w-48 py-2`}
                      >
                        <option value="">Varsayılan ({defaultPlan?.name ?? "—"})</option>
                        {overview.plans.map((p) => (
                          <option key={p.id} value={p.id} disabled={!p.isActive}>{p.name}{!p.isActive ? " (pasif)" : ""}</option>
                        ))}
                      </select>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <SectionTitle title="Bu ay en çok kullananlar" />
              {overview.topUsers.length === 0 ? (
                <p className="text-sm text-neutral-500">Henüz kullanım yok.</p>
              ) : (
                <ol className="space-y-2 text-sm">
                  {overview.topUsers.map((t) => (
                    <li key={t.user.id} className="flex items-center justify-between gap-3">
                      <span className="truncate text-neutral-700 dark:text-neutral-300">
                        {t.user.name ?? t.user.id} <span className="text-xs text-neutral-400">· {t.user.apiPlan?.name ?? defaultPlan?.name}</span>
                      </span>
                      <span className="font-medium tabular-nums text-neutral-900 dark:text-white">{nf.format(t.count)}</span>
                    </li>
                  ))}
                </ol>
              )}
            </Card>
            <Card>
              <SectionTitle title="Son reddedilen API istekleri" />
              {overview.recentDenied.length === 0 ? (
                <p className="text-sm text-neutral-500">Kayıt yok.</p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {overview.recentDenied.map((r) => (
                    <li key={r.id} className="flex min-w-0 items-start gap-2">
                      <Pill tone={r.status === 429 ? "amber" : "red"}>{r.status}</Pill>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-mono text-xs text-neutral-700 dark:text-neutral-300">{r.method} {r.path}</p>
                        <p className="truncate text-xs text-neutral-400" title={formatDate(r.createdAt, true)}>
                          {r.errorCode} · {r.user?.name ?? "Bilinmeyen anahtar"} · {formatRelative(r.createdAt)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </>
      )}

      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="rounded-[24px] border border-black/[0.06] bg-white dark:border-white/[0.08] dark:bg-neutral-900 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{form?.id ? "Planı düzenle" : "Yeni plan"}</DialogTitle>
            <DialogDescription>Limit değişiklikleri o plandaki tüm kullanıcılara hemen uygulanır.</DialogDescription>
          </DialogHeader>
          {form && (
            <form onSubmit={savePlan} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Ad"><input required value={form.name} onChange={(e) => set({ name: e.target.value })} className={inputClass} /></Field>
                <Field label="Kısa ad" hint="küçük harf, rakam, tire"><input required value={form.slug} onChange={(e) => set({ slug: e.target.value })} className={inputClass} /></Field>
              </div>
              <Field label="Açıklama"><input value={form.description} onChange={(e) => set({ description: e.target.value })} maxLength={200} className={inputClass} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Günlük istek"><input required type="number" min={1} value={form.dailyLimit} onChange={(e) => set({ dailyLimit: e.target.value })} className={inputClass} /></Field>
                <Field label="Aylık istek"><input required type="number" min={1} value={form.monthlyLimit} onChange={(e) => set({ monthlyLimit: e.target.value })} className={inputClass} /></Field>
                <Field label="Dakikalık istek" hint="Anlık sınır"><input required type="number" min={1} value={form.perMinuteLimit} onChange={(e) => set({ perMinuteLimit: e.target.value })} className={inputClass} /></Field>
                <Field label="En fazla anahtar"><input required type="number" min={1} value={form.maxKeys} onChange={(e) => set({ maxKeys: e.target.value })} className={inputClass} /></Field>
                <Field label="Aylık fiyat (₺)" hint="Yalnızca gösterim"><input type="number" min={0} step="0.01" value={form.price} onChange={(e) => set({ price: e.target.value })} className={inputClass} /></Field>
                <Field label="Sıra"><input type="number" min={0} value={form.sortOrder} onChange={(e) => set({ sortOrder: e.target.value })} className={inputClass} /></Field>
              </div>
              <div className="flex flex-wrap gap-5 text-sm text-neutral-700 dark:text-neutral-300">
                <label className="flex items-center gap-2"><input type="checkbox" checked={form.isActive} onChange={(e) => set({ isActive: e.target.checked })} className="h-4 w-4 accent-blue-600" /> Aktif</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={form.isDefault} onChange={(e) => set({ isDefault: e.target.checked })} className="h-4 w-4 accent-blue-600" /> Varsayılan plan</label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" className={secondaryButton} onClick={() => setForm(null)}>Vazgeç</button>
                <button type="submit" disabled={saving} className={primaryButton}>
                  {saving && <Loader2 size={16} className="animate-spin" />} Kaydet
                </button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
