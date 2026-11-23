"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Card,
  Meter,
  Pill,
  SectionTitle,
  barHeightClass,
  formatDate,
  formatPrice,
  formatRelative,
  nf,
  primaryButton,
  secondaryButton,
} from "./ui";

interface PlanItem {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  priceMonthly: number;
  dailyLimit: number;
  monthlyLimit: number;
  maxKeys: number;
  perMinuteLimit: number;
}

interface UsageResponse {
  plan: { id: string | null; slug: string; name: string; dailyLimit: number; monthlyLimit: number; maxKeys: number; perMinuteLimit: number; assignedAt: string | null };
  usage: {
    day: { used: number; limit: number; resetAt: string };
    month: { used: number; limit: number; resetAt: string };
  };
  history: Array<{ day: string; count: number }>;
  perKey: Array<{ apiKeyId: string; count: number }>;
  recent: Array<{
    id: string;
    method: string;
    path: string;
    status: number;
    errorCode: string | null;
    createdAt: string;
    apiKey: { name: string; prefix: string } | null;
  }>;
  plans: PlanItem[];
}

interface KeyName {
  id: string;
  name: string;
  prefix: string;
  last4: string;
}

function statusPill(status: number, code: string | null) {
  if (status === 0) return <Pill tone="green">İletildi</Pill>;
  if (status === 429) return <Pill tone="amber">{status} · {code === "QUOTA_EXCEEDED" ? "Kota" : "Hız sınırı"}</Pill>;
  return <Pill tone="red">{status}{code ? ` · ${code}` : ""}</Pill>;
}

export default function PlanUsageClient() {
  const [data, setData] = useState<UsageResponse | null>(null);
  const [keys, setKeys] = useState<KeyName[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    Promise.all([fetch("/api/developer/usage"), fetch("/api/developer/keys")])
      .then(async ([u, k]) => {
        if (!u.ok) throw new Error();
        setData(await u.json());
        if (k.ok) setKeys((await k.json()).keys);
      })
      .catch(() => setFailed(true));
  }, []);

  if (failed) {
    return <Card><p className="text-sm text-red-600">Kullanım bilgileri yüklenemedi. Sayfayı yenileyin.</p></Card>;
  }
  if (!data) {
    return <div className="flex justify-center py-20 text-neutral-400"><Loader2 className="animate-spin" /></div>;
  }

  const max = Math.max(...data.history.map((h) => h.count), 1);
  const total30 = data.history.reduce((a, h) => a + h.count, 0);
  const keyName = (id: string) => {
    const k = keys.find((x) => x.id === id);
    return k ? `${k.name} (${k.prefix}…${k.last4})` : "Silinmiş anahtar";
  };

  return (
    <div className="space-y-6">
      <Card>
        <div className="mb-6 flex items-start justify-between gap-4 max-sm:flex-col">
          <div>
            <p className="text-sm text-neutral-500 dark:text-neutral-400">Mevcut planınız</p>
            <h2 className="mt-0.5 text-2xl font-semibold tracking-tight text-neutral-900 dark:text-white">{data.plan.name}</h2>
            <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
              {nf.format(data.plan.dailyLimit)} istek/gün · {nf.format(data.plan.monthlyLimit)} istek/ay · dakikada {nf.format(data.plan.perMinuteLimit)} istek · en fazla {data.plan.maxKeys} anahtar
              {data.plan.assignedAt && ` · ${formatDate(data.plan.assignedAt)} tarihinden beri`}
            </p>
          </div>
          <Link href="/gelistirici" className={secondaryButton}>Anahtarları yönet</Link>
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <Meter
            label="Bugün"
            used={data.usage.day.used}
            limit={data.usage.day.limit}
            hint={`Sıfırlanma: ${formatDate(data.usage.day.resetAt, true)}`}
          />
          <Meter
            label="Bu ay"
            used={data.usage.month.used}
            limit={data.usage.month.limit}
            hint={`Sıfırlanma: ${formatDate(data.usage.month.resetAt, true)}`}
          />
        </div>
      </Card>

      <Card>
        <SectionTitle title="Son 30 gün" description={`${nf.format(total30)} istek`} />
        <div className="flex h-40 items-end gap-1" role="img" aria-label="Son 30 günün günlük istek sayıları">
          {data.history.map((h) => (
            <div key={h.day} className="group relative flex h-full flex-1 items-end">
              <div
                className={cn(
                  "w-full rounded-t-md transition-colors",
                  h.count > 0 ? "bg-blue-500/80 group-hover:bg-blue-600" : "bg-black/[0.04] dark:bg-white/[0.06]",
                  h.count > 0 ? barHeightClass(h.count, max) : "h-1"
                )}
              />
              <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-neutral-900 px-2 py-1 text-xs text-white group-hover:block dark:bg-white dark:text-neutral-900">
                {formatDate(h.day)} · {nf.format(h.count)}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-xs text-neutral-400">
          <span>{formatDate(data.history[0]?.day)}</span>
          <span>Bugün</span>
        </div>

        {data.perKey.length > 0 && (
          <div className="mt-6">
            <h3 className="mb-2 text-sm font-medium text-neutral-700 dark:text-neutral-300">Anahtara göre</h3>
            <ul className="space-y-1.5 text-sm">
              {[...data.perKey].sort((a, b) => b.count - a.count).map((p) => (
                <li key={p.apiKeyId} className="flex justify-between gap-4">
                  <span className="truncate text-neutral-600 dark:text-neutral-400">{keyName(p.apiKeyId)}</span>
                  <span className="tabular-nums font-medium text-neutral-900 dark:text-white">{nf.format(p.count)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>

      <Card>
        <SectionTitle title="Planlar" description="Ödeme altyapısı yakında. Şimdilik plan yükseltmek için bizimle iletişime geçin; planınızı yönetici atar." />
        <div className="grid gap-4 md:grid-cols-3">
          {data.plans.map((p) => {
            const current = p.slug === data.plan.slug;
            return (
              <div
                key={p.id}
                className={cn(
                  "flex flex-col rounded-[20px] border p-5",
                  current ? "border-blue-500/50 bg-blue-500/[0.04]" : "border-black/[0.06] dark:border-white/[0.08]"
                )}
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-neutral-900 dark:text-white">{p.name}</h3>
                  {current && <Pill tone="blue">Mevcut</Pill>}
                </div>
                <p className="mt-1 text-xl font-semibold tracking-tight text-neutral-900 dark:text-white">{formatPrice(p.priceMonthly)}</p>
                {p.description && <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">{p.description}</p>}
                <ul className="mt-4 space-y-2 text-sm text-neutral-700 dark:text-neutral-300">
                  {[
                    `${nf.format(p.dailyLimit)} istek / gün`,
                    `${nf.format(p.monthlyLimit)} istek / ay`,
                    `Dakikada ${nf.format(p.perMinuteLimit)} istek`,
                    `${p.maxKeys} etkin anahtar`,
                  ].map((t) => (
                    <li key={t} className="flex items-center gap-2"><Check size={14} className="text-blue-600 dark:text-blue-400" />{t}</li>
                  ))}
                </ul>
                {!current && p.priceMonthly > 0 && (
                  <Link href={`/iletisim?konu=${encodeURIComponent(`API ${p.name} planı`)}`} className={`${primaryButton} mt-5`}>
                    {p.name} planına geç
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      <Card>
        <SectionTitle title="Son istekler" description="API anahtarlarınızla yapılan son 20 istek." />
        {data.recent.length === 0 ? (
          <p className="py-6 text-center text-sm text-neutral-500 dark:text-neutral-400">Henüz istek yok.</p>
        ) : (
          <div className="-mx-2 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="text-xs text-neutral-500 dark:text-neutral-400">
                <tr>
                  <th className="px-2 py-2 font-medium">Zaman</th>
                  <th className="px-2 py-2 font-medium">İstek</th>
                  <th className="px-2 py-2 font-medium">Anahtar</th>
                  <th className="px-2 py-2 font-medium">Sonuç</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.05]">
                {data.recent.map((r) => (
                  <tr key={r.id}>
                    <td className="whitespace-nowrap px-2 py-2.5 text-neutral-500 dark:text-neutral-400">{formatRelative(r.createdAt)}</td>
                    <td className="px-2 py-2.5">
                      <span className="mr-2 font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">{r.method}</span>
                      <code className="font-mono text-xs text-neutral-800 dark:text-neutral-200">{r.path}</code>
                    </td>
                    <td className="px-2 py-2.5 text-neutral-600 dark:text-neutral-400">{r.apiKey?.name ?? "—"}</td>
                    <td className="px-2 py-2.5">{statusPill(r.status, r.errorCode)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
