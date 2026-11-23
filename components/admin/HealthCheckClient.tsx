"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2, Loader2, Play, XCircle } from "lucide-react";
import { ListHeader, btn } from "@/components/admin/list-kit";
import { cn } from "@/lib/utils";

type Status = "ok" | "warn" | "fail" | "running";

interface Check {
  id: string;
  group: string;
  name: string;
  status: Status;
  detail: string;
  ms?: number;
}

/* ───────────── Tarayıcı tarafı denetimleri ─────────────
 * Çerezsiz (credentials: "omit") istekler gerçek bir ziyaretçiyi taklit eder.
 * Yalnızca okuma veya yetkisiz olduğu için reddedilecek istekler atılır; hiçbir veri değişmez. */

interface Probe {
  id: string;
  group: string;
  name: string;
  method?: string;
  url: string;
  expect: number;
  asAdmin?: boolean;
  body?: string;
}

const PROTECTED: Probe[] = [
  { id: "p-users", name: "Kullanıcı listesi", url: "/api/users?limit=1" },
  { id: "p-mention", name: "Kullanıcı etiketleme araması", url: "/api/users/mention?q=a" },
  { id: "p-upload", name: "Dosya yükleme", method: "POST", url: "/api/upload" },
  { id: "p-ai", name: "Edebî asistan", method: "POST", url: "/api/ai", body: "{}" },
  { id: "p-ai-sum", name: "Yapay zekâ özetleme", method: "POST", url: "/api/ai/summarize", body: "{}" },
  { id: "p-route-del", name: "Rota silme", method: "DELETE", url: "/api/routes/saglik-kontrolu" },
  { id: "p-admin-artist", name: "Admin sanatçı ekleme", method: "POST", url: "/api/admin/artists", body: "{}" },
  { id: "p-admin-health", name: "Sağlık kontrolü ucu", url: "/api/admin/health" },
  { id: "p-dev-keys", name: "API anahtarları", url: "/api/developer/keys" },
  { id: "p-book-web", name: "Google Books'tan eser ekleme", method: "POST", url: "/api/book/web", body: "{}" },
  { id: "p-dm", name: "Mesaj kutusu", url: "/api/dm/conversations" },
  { id: "p-gifs", name: "Kayıtlı GIF'ler", url: "/api/gifs/saved" },
  { id: "p-my-clubs", name: "Kulüplerim", url: "/api/clubs/my-clubs" },
].map((p) => ({ ...p, group: "Yetki koruması (ziyaretçi olarak)", expect: 401 }));

const PUBLIC: Probe[] = [
  { id: "u-markers", name: "Harita işaretleri", url: "/api/markers" },
  { id: "u-artists", name: "Sanatçı listesi", url: "/api/artists?limit=1" },
  { id: "u-books", name: "Eser listesi", url: "/api/book?limit=1" },
  { id: "u-routes", name: "Rotalar", url: "/api/routes" },
  { id: "u-popular", name: "Popüler koleksiyonlar", url: "/api/collections/popular?limit=1" },
  { id: "u-openapi", name: "OpenAPI şeması", url: "/api/openapi" },
].map((p) => ({ ...p, group: "Herkese açık uçlar", expect: 200 }));

const PAGES: Probe[] = [
  { id: "g-home", name: "Ana sayfa", url: "/" },
  { id: "g-map", name: "Harita", url: "/harita" },
  { id: "g-artists", name: "Sanatçılar", url: "/sanatcilar" },
  { id: "g-books", name: "Eserler", url: "/eserler" },
  { id: "g-community", name: "Topluluk", url: "/topluluk" },
  { id: "g-collections", name: "Koleksiyonlar", url: "/koleksiyonlar" },
  { id: "g-docs", name: "API dokümanı", url: "/gelistirici/dokuman" },
].map((p) => ({ ...p, group: "Sayfalar", expect: 200 }));

const ADMIN: Probe[] = [
  { id: "a-users", name: "Admin kullanıcı listesi", url: "/api/admin/users?limit=1", asAdmin: true },
  { id: "a-plans", name: "API planları", url: "/api/admin/api-plans", asAdmin: true },
].map((p) => ({ ...p, group: "Admin erişimi (sizin oturumunuzla)", expect: 200 }));

const PROBES = [...PROTECTED, ...PUBLIC, ...PAGES, ...ADMIN];

async function runProbe(p: Probe): Promise<Check> {
  const started = performance.now();
  try {
    const res = await fetch(p.url, {
      method: p.method ?? "GET",
      credentials: p.asAdmin ? "same-origin" : "omit",
      cache: "no-store",
      headers: p.body ? { "Content-Type": "application/json" } : undefined,
      body: p.body,
    });
    const ms = Math.round(performance.now() - started);
    if (res.status === p.expect) {
      return {
        id: p.id,
        group: p.group,
        name: p.name,
        status: ms > 3000 ? "warn" : "ok",
        detail: `${p.method ?? "GET"} ${p.url} → ${res.status}${ms > 3000 ? " (yavaş)" : ""}`,
        ms,
      };
    }
    // Hız sınırı bir güvenlik açığı değildir; uyarı olarak gösterilir
    const status: Status = res.status === 429 ? "warn" : "fail";
    const hint = res.status === 429 ? " — hız sınırına takıldı, biraz sonra tekrar deneyin" : res.status < 300 && p.expect === 401 ? " — oturum olmadan erişilebiliyor!" : "";
    return { id: p.id, group: p.group, name: p.name, status, detail: `${p.method ?? "GET"} ${p.url} → beklenen ${p.expect}, gelen ${res.status}${hint}`, ms };
  } catch {
    return { id: p.id, group: p.group, name: p.name, status: "fail", detail: `${p.url} isteği gönderilemedi.` };
  }
}

const GROUP_ORDER = [
  "Gateway güvenliği",
  "Yetki koruması (ziyaretçi olarak)",
  "Admin erişimi (sizin oturumunuzla)",
  "Herkese açık uçlar",
  "Sayfalar",
  "Veritabanı",
  "Geliştirici API'si",
  "Yapılandırma",
];

function StatusIcon({ status }: { status: Status }) {
  if (status === "running") return <Loader2 className="size-[18px] animate-spin text-neutral-400" />;
  if (status === "ok") return <CheckCircle2 className="size-[18px] text-emerald-500" />;
  if (status === "warn") return <AlertTriangle className="size-[18px] text-amber-500" />;
  return <XCircle className="size-[18px] text-red-500" />;
}

export default function HealthCheckClient() {
  const [checks, setChecks] = React.useState<Check[]>([]);
  const [running, setRunning] = React.useState(false);
  const [ranAt, setRanAt] = React.useState<Date | null>(null);
  const [onlyProblems, setOnlyProblems] = React.useState(false);

  const run = React.useCallback(async () => {
    setRunning(true);
    setChecks(PROBES.map((p) => ({ id: p.id, group: p.group, name: p.name, status: "running", detail: "Çalışıyor…" })));

    const server = fetch("/api/admin/health", { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw new Error(String(r.status));
        return ((await r.json()) as { checks: Check[] }).checks;
      })
      .catch((e: unknown): Check[] => [
        { id: "server", group: "Veritabanı", name: "Sunucu denetimleri", status: "fail", detail: `Sunucu denetimleri alınamadı (${e instanceof Error ? e.message : "hata"}).` },
      ]);

    // Tarayıcı denetimleri sırayla gelir; her biri bittikçe listede güncellenir
    const browserResults: Check[] = [];
    await Promise.all(
      PROBES.map(async (p) => {
        const result = await runProbe(p);
        browserResults.push(result);
        setChecks((prev) => prev.map((c) => (c.id === p.id ? result : c)));
      })
    );

    const serverResults = await server;
    setChecks([...browserResults, ...serverResults]);
    setRanAt(new Date());
    setRunning(false);
  }, []);

  React.useEffect(() => {
    void run();
  }, [run]);

  const counts = {
    ok: checks.filter((c) => c.status === "ok").length,
    warn: checks.filter((c) => c.status === "warn").length,
    fail: checks.filter((c) => c.status === "fail").length,
  };
  const overall: Status = running ? "running" : counts.fail ? "fail" : counts.warn ? "warn" : "ok";
  const groups = [...new Set([...GROUP_ORDER, ...checks.map((c) => c.group)])]
    .map((g) => ({ group: g, items: checks.filter((c) => c.group === g && (!onlyProblems || c.status === "warn" || c.status === "fail")) }))
    .filter((g) => g.items.length);

  return (
    <div>
      <ListHeader
        title="Sağlık kontrolü"
        description="Güvenlik korumalarını, önemli uçları, sayfaları ve yapılandırmayı tek tıkla denetler. Hiçbir veri değiştirilmez; büyük bir değişiklikten sonra çalıştırın."
      >
        <button type="button" onClick={run} disabled={running} className={btn.primary}>
          {running ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />}
          {running ? "Çalışıyor" : "Yeniden çalıştır"}
        </button>
      </ListHeader>

      <div
        className={cn(
          "mb-6 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-[20px] border p-5",
          overall === "ok" && "border-emerald-500/20 bg-emerald-500/[0.06]",
          overall === "warn" && "border-amber-500/20 bg-amber-500/[0.06]",
          overall === "fail" && "border-red-500/20 bg-red-500/[0.06]",
          overall === "running" && "border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]"
        )}
      >
        <div className="flex items-center gap-3">
          <StatusIcon status={overall} />
          <div>
            <p className="text-[15px] font-semibold">
              {overall === "running" && "Denetimler çalışıyor…"}
              {overall === "ok" && "Her şey yolunda"}
              {overall === "warn" && "Çalışıyor, ama bakılması gereken noktalar var"}
              {overall === "fail" && "Sorun bulundu"}
            </p>
            {ranAt && !running && (
              <p className="text-[13px] text-neutral-500 dark:text-neutral-400">
                Son çalıştırma: {ranAt.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
              </p>
            )}
          </div>
        </div>
        <div className="ml-auto flex items-center gap-4 text-[13.5px] tabular-nums max-sm:ml-0">
          <span className="text-emerald-600 dark:text-emerald-400">{counts.ok} başarılı</span>
          <span className="text-amber-600 dark:text-amber-400">{counts.warn} uyarı</span>
          <span className="text-red-600 dark:text-red-400">{counts.fail} hata</span>
          <label className="flex cursor-pointer items-center gap-2 text-neutral-600 dark:text-neutral-300">
            <input type="checkbox" checked={onlyProblems} onChange={(e) => setOnlyProblems(e.target.checked)} className="size-4 accent-blue-600" />
            Yalnızca sorunlar
          </label>
        </div>
      </div>

      {onlyProblems && !groups.length && !running && (
        <p className="rounded-[20px] border border-black/[0.06] bg-white p-6 text-center text-[14px] text-neutral-500 dark:border-white/[0.07] dark:bg-white/[0.03]">
          Uyarı veya hata yok.
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {groups.map(({ group, items }) => (
          <section key={group} className="overflow-hidden rounded-[20px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]">
            <h2 className="border-b border-black/[0.05] px-5 py-3 text-[13px] font-semibold uppercase tracking-[0.06em] text-neutral-500 dark:border-white/[0.06] dark:text-neutral-400">
              {group}
            </h2>
            <ul className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {items.map((c) => (
                <li key={c.id} className="flex gap-3 px-5 py-3">
                  <span className="mt-0.5 shrink-0"><StatusIcon status={c.status} /></span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="text-[14px] font-medium">{c.name}</p>
                      {typeof c.ms === "number" && <span className="shrink-0 text-[12px] tabular-nums text-neutral-400">{c.ms} ms</span>}
                    </div>
                    <p className={cn("mt-0.5 break-words text-[13px]", c.status === "fail" ? "text-red-600 dark:text-red-400" : "text-neutral-500 dark:text-neutral-400")}>
                      {c.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
