"use client";

import { islandConfirm } from "@/lib/island";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check, Copy, KeyRound, Loader2, Plus, RefreshCw, ShieldAlert, X } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";
import { API_SCOPES, type ApiScope } from "@/lib/api-gateway/scopes";
import {
  Card,
  Meter,
  Pill,
  SectionTitle,
  formatDate,
  formatRelative,
  inputClass,
  nf,
  primaryButton,
  secondaryButton,
} from "./ui";

interface ApiKeyItem {
  id: string;
  name: string;
  prefix: string;
  last4: string;
  scopes: ApiScope[];
  expiresAt: string | null;
  lastUsedAt: string | null;
  totalRequests: number;
  revokedAt: string | null;
  createdAt: string;
}

interface UsageSummary {
  plan: { name: string; maxKeys: number };
  usage: { day: { used: number; limit: number }; month: { used: number; limit: number } };
}

const EXPIRY = [
  { value: "90", label: "90 gün" },
  { value: "30", label: "30 gün" },
  { value: "365", label: "1 yıl" },
  { value: "", label: "Süresiz" },
];

const READ_SCOPES = API_SCOPES.filter((s) => s.group === "read");
const WRITE_SCOPES = API_SCOPES.filter((s) => s.group === "write");

function keyStatus(k: ApiKeyItem): { label: string; tone: "green" | "red" | "amber" } {
  if (k.revokedAt) return { label: "İptal edildi", tone: "red" };
  if (k.expiresAt && new Date(k.expiresAt) < new Date()) return { label: "Süresi doldu", tone: "amber" };
  return { label: "Etkin", tone: "green" };
}

export default function ApiKeysClient() {
  const { toast } = useToast();
  const [keys, setKeys] = useState<ApiKeyItem[] | null>(null);
  const [summary, setSummary] = useState<UsageSummary | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [scopes, setScopes] = useState<ApiScope[]>(READ_SCOPES.map((s) => s.id));
  const [expiry, setExpiry] = useState("90");
  const [creating, setCreating] = useState(false);
  const [newToken, setNewToken] = useState<{ token: string; name: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [rotatingId, setRotatingId] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [k, u] = await Promise.all([fetch("/api/developer/keys"), fetch("/api/developer/usage")]);
    if (k.ok) setKeys((await k.json()).keys);
    else setKeys([]);
    if (u.ok) setSummary(await u.json());
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const activeCount = keys?.filter((k) => keyStatus(k).tone === "green").length ?? 0;
  const atLimit = summary ? activeCount >= summary.plan.maxKeys : false;

  function toggleScope(id: ApiScope) {
    setScopes((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
  }

  async function createKey(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/developer/keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, scopes, expiresInDays: expiry ? Number(expiry) : null }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "Anahtar oluşturulamadı", description: data.error });
        return;
      }
      setNewToken({ token: data.token, name: data.key.name });
      setCopied(false);
      setShowForm(false);
      setName("");
      setScopes(READ_SCOPES.map((s) => s.id));
      await load();
    } finally {
      setCreating(false);
    }
  }

  async function copyToken() {
    if (!newToken) return;
    await navigator.clipboard.writeText(newToken.token);
    setCopied(true);
    toast({ title: "Kopyalandı", description: "Anahtarı güvenli bir yerde saklayın." });
  }

  /** Anahtarın kendisi saklanmadığı için kopyalamak = yenilemek: yeni anahtar üretilir, eskisi iptal edilir. */
  async function rotate(k: { id: string; name: string }) {
    const ok = await islandConfirm({
      title: `"${k.name}" anahtarı yenilensin mi?`,
      description: "Güvenlik gereği anahtarın tamamı yalnızca oluşturulurken gösterilir. Aynı ayarlarla yeni bir anahtar üretilip kopyalanacak; eski anahtar hemen çalışmayı bırakır.",
      confirmLabel: "Yenile ve kopyala",
      destructive: false,
    });
    if (!ok) return;
    setRotatingId(k.id);
    try {
      const res = await fetch(`/api/developer/keys/${k.id}`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        toast({ variant: "destructive", title: "Yenilenemedi", description: data.error });
        return;
      }
      setNewToken({ token: data.token, name: data.key.name });
      let copiedNow = false;
      try {
        await navigator.clipboard.writeText(data.token);
        copiedNow = true;
      } catch {
        /* pano izni yoksa kullanıcı karttaki düğmeyle kopyalar */
      }
      setCopied(copiedNow);
      toast({
        title: copiedNow ? "Yeni anahtar kopyalandı" : "Yeni anahtar hazır",
        description: "Eski anahtar iptal edildi. Yenisini güvenli bir yerde saklayın.",
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
      await load();
    } finally {
      setRotatingId(null);
    }
  }

  async function revoke(id: string) {
    setRevokingId(id);
    try {
      const res = await fetch(`/api/developer/keys/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "İptal edilemedi", description: data.error });
        return;
      }
      toast({ title: "Anahtar iptal edildi", description: "Bu anahtarla yapılan istekler artık reddedilecek." });
      await load();
    } finally {
      setRevokingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {newToken && (
        <Card className="border-blue-500/30 bg-blue-500/[0.04] dark:border-blue-400/30 dark:bg-blue-400/[0.06]">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <ShieldAlert size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold text-neutral-900 dark:text-white">“{newToken.name}” anahtarınız hazır</h3>
              <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
                Bu anahtarı yalnızca şimdi görebilirsiniz. Kopyalayıp güvenli bir yerde saklayın; kaybederseniz yeni bir anahtar oluşturmanız gerekir.
              </p>
              <div className="mt-4 flex items-center gap-2 max-sm:flex-col max-sm:items-stretch">
                <code className="min-w-0 flex-1 truncate rounded-xl border border-black/[0.08] bg-white px-3.5 py-2.5 font-mono text-sm text-neutral-900 dark:border-white/[0.1] dark:bg-black/40 dark:text-white">
                  {newToken.token}
                </code>
                <button type="button" onClick={copyToken} className={primaryButton}>
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  {copied ? "Kopyalandı" : "Kopyala"}
                </button>
              </div>
              <button type="button" onClick={() => setNewToken(null)} className="mt-3 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400">
                Kaydettim, gizle
              </button>
            </div>
          </div>
        </Card>
      )}

      {summary && (
        <Card>
          <SectionTitle
            title={`${summary.plan.name} planı`}
            description="Kota, tüm anahtarlarınız için ortaktır. Saatler UTC'ye göre sıfırlanır."
            action={
              <Link href="/gelistirici/plan" className={secondaryButton}>
                Ayrıntılar
              </Link>
            }
          />
          <div className="grid gap-6 sm:grid-cols-2">
            <Meter label="Bugün" used={summary.usage.day.used} limit={summary.usage.day.limit} />
            <Meter label="Bu ay" used={summary.usage.month.used} limit={summary.usage.month.limit} />
          </div>
        </Card>
      )}

      <Card>
        <SectionTitle
          title="Anahtarlarınız"
          description={summary ? `${activeCount} / ${summary.plan.maxKeys} etkin anahtar` : undefined}
          action={
            !showForm && (
              <button type="button" onClick={() => setShowForm(true)} disabled={atLimit} className={primaryButton} title={atLimit ? "Plan anahtar sınırına ulaştınız" : undefined}>
                <Plus size={16} />
                Yeni anahtar
              </button>
            )
          }
        />

        {atLimit && !showForm && (
          <p className="mb-4 rounded-2xl bg-amber-500/10 px-4 py-3 text-sm text-amber-700 dark:text-amber-400">
            Planınızın anahtar sınırına ulaştınız. Yeni anahtar için kullanmadığınız birini iptal edin veya{" "}
            <Link href="/gelistirici/plan" className="font-medium underline">planınızı yükseltin</Link>.
          </p>
        )}

        {showForm && (
          <form onSubmit={createKey} className="mb-6 space-y-5 rounded-2xl bg-black/[0.02] p-5 dark:bg-white/[0.03]">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-neutral-900 dark:text-white">Yeni anahtar</h3>
              <button type="button" onClick={() => setShowForm(false)} className="rounded-full p-1.5 text-neutral-500 hover:bg-black/[0.05] dark:hover:bg-white/[0.08]" aria-label="Kapat">
                <X size={16} />
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-neutral-700 dark:text-neutral-300">Ad</span>
                <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required placeholder="ör. Mobil uygulamam" className={inputClass} />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-neutral-700 dark:text-neutral-300">Geçerlilik</span>
                <select value={expiry} onChange={(e) => setExpiry(e.target.value)} className={inputClass}>
                  {EXPIRY.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </label>
            </div>

            {[{ title: "Okuma kapsamları", items: READ_SCOPES }, { title: "Yazma kapsamları", items: WRITE_SCOPES }].map((group) => (
              <fieldset key={group.title}>
                <legend className="mb-2 text-sm font-medium text-neutral-700 dark:text-neutral-300">{group.title}</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {group.items.map((s) => {
                    const checked = scopes.includes(s.id);
                    return (
                      <label
                        key={s.id}
                        className={cn(
                          "flex cursor-pointer items-start gap-3 rounded-2xl border p-3 transition",
                          checked
                            ? "border-blue-500/40 bg-blue-500/[0.05]"
                            : "border-black/[0.06] hover:bg-black/[0.02] dark:border-white/[0.08] dark:hover:bg-white/[0.03]"
                        )}
                      >
                        <input type="checkbox" checked={checked} onChange={() => toggleScope(s.id)} className="mt-0.5 h-4 w-4 accent-blue-600" />
                        <span>
                          <span className="block text-sm font-medium text-neutral-900 dark:text-white">{s.label}</span>
                          <span className="block font-mono text-xs text-neutral-500">{s.id}</span>
                          <span className="mt-0.5 block text-xs text-neutral-500 dark:text-neutral-400">{s.description}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ))}

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowForm(false)} className={secondaryButton}>Vazgeç</button>
              <button type="submit" disabled={creating || !name.trim() || scopes.length === 0} className={primaryButton}>
                {creating && <Loader2 size={16} className="animate-spin" />}
                Anahtar oluştur
              </button>
            </div>
          </form>
        )}

        {keys === null ? (
          <div className="flex justify-center py-10 text-neutral-400"><Loader2 className="animate-spin" /></div>
        ) : keys.length === 0 ? (
          <div className="py-10 text-center">
            <KeyRound className="mx-auto text-neutral-300 dark:text-neutral-600" size={28} />
            <p className="mt-3 text-sm text-neutral-500 dark:text-neutral-400">Henüz bir API anahtarınız yok.</p>
          </div>
        ) : (
          <ul className="divide-y divide-black/[0.06] dark:divide-white/[0.06]">
            {keys.map((k) => {
              const status = keyStatus(k);
              const inactive = status.tone !== "green";
              return (
                <li key={k.id} className={cn("py-4 first:pt-0 last:pb-0", inactive && "opacity-60")}>
                  <div className="flex items-start justify-between gap-4 max-sm:flex-col">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-neutral-900 dark:text-white">{k.name}</span>
                        <Pill tone={status.tone}>{status.label}</Pill>
                      </div>
                      <code className="mt-1 block font-mono text-sm text-neutral-500 dark:text-neutral-400">
                        {k.prefix}…{k.last4}
                      </code>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {k.scopes.map((s) => (
                          <Pill key={s} tone={s.endsWith(":write") ? "amber" : "blue"}>{s}</Pill>
                        ))}
                      </div>
                      <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-neutral-500 dark:text-neutral-400">
                        <div><dt className="inline">Oluşturma: </dt><dd className="inline">{formatDate(k.createdAt)}</dd></div>
                        <div><dt className="inline">Son kullanım: </dt><dd className="inline">{formatRelative(k.lastUsedAt)}</dd></div>
                        <div><dt className="inline">Toplam istek: </dt><dd className="inline tabular-nums">{nf.format(k.totalRequests)}</dd></div>
                        <div>
                          <dt className="inline">{k.revokedAt ? "İptal: " : "Bitiş: "}</dt>
                          <dd className="inline">{k.revokedAt ? formatDate(k.revokedAt) : k.expiresAt ? formatDate(k.expiresAt) : "Süresiz"}</dd>
                        </div>
                      </dl>
                    </div>
                    {!k.revokedAt && (
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => rotate(k)}
                          disabled={rotatingId === k.id || inactive}
                          title="Anahtarın tamamı yalnızca oluşturulurken gösterilir; yenileyerek yeni bir anahtar kopyalayabilirsiniz."
                          className="inline-flex items-center gap-2 rounded-full bg-black/[0.05] px-4 py-2 text-sm font-medium text-neutral-700 transition hover:bg-black/[0.08] disabled:opacity-50 dark:bg-white/[0.08] dark:text-neutral-200 dark:hover:bg-white/[0.12]"
                        >
                          {rotatingId === k.id ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                          Yenile ve kopyala
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await islandConfirm({
                              title: `"${k.name}" anahtarı iptal edilsin mi?`,
                              description: "Bu anahtarla yapılan istekler hemen reddedilmeye başlar. Bu işlem geri alınamaz.",
                              confirmLabel: "İptal et",
                              destructive: true,
                            });
                            if (ok) await revoke(k.id);
                          }}
                          disabled={revokingId === k.id}
                          className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-500/10 disabled:opacity-50 dark:text-red-400"
                        >
                          {revokingId === k.id && <Loader2 size={14} className="animate-spin" />}
                          İptal et
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
