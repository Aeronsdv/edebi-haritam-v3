"use client";

import { useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Copy, Eye, EyeOff, Loader2, Play } from "lucide-react";
import { API_KEY_PREFIX, API_SCOPES, hasApiKeyPrefix } from "@/lib/api-gateway/scopes";
import { DOC_ENDPOINTS, buildPath, codeSample, type DocEndpoint, type SnippetLang } from "@/lib/api-gateway/api-docs";
import { cn } from "@/lib/utils";
import { Card, Pill, SectionTitle, inputClass, primaryButton, secondaryButton } from "./ui";

const LANGS: Array<{ id: SnippetLang; label: string }> = [
  { id: "curl", label: "cURL" },
  { id: "javascript", label: "JavaScript" },
  { id: "python", label: "Python" },
];

const METHOD_TONE: Record<string, string> = {
  GET: "text-blue-600 dark:text-blue-400",
  POST: "text-emerald-600 dark:text-emerald-400",
  PUT: "text-amber-600 dark:text-amber-400",
  DELETE: "text-red-600 dark:text-red-400",
};

const codeBlock =
  "overflow-x-auto rounded-2xl bg-neutral-950 p-4 font-mono text-[13px] leading-relaxed text-neutral-100 dark:bg-black/60";

const SHOWN_HEADERS = [
  "x-quota-plan",
  "x-quota-remaining-day",
  "x-quota-remaining-month",
  "x-ratelimit-remaining",
  "x-ratelimit-reset",
  "retry-after",
  "x-request-id",
];

const MAX_BODY_CHARS = 60_000;

function CopyButton({ text, label = "Kopyala" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {
          /* pano izni yoksa sessizce geç */
        }
      }}
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium text-neutral-400 transition hover:bg-white/10 hover:text-white"
      aria-label={label}
    >
      {done ? <Check size={13} /> : <Copy size={13} />}
      {done ? "Kopyalandı" : label}
    </button>
  );
}

function ParamTable({ title, params }: { title: string; params: DocEndpoint["query"] }) {
  if (!params.length) return null;
  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">{title}</p>
      <dl className="divide-y divide-black/[0.05] rounded-xl border border-black/[0.06] text-sm dark:divide-white/[0.05] dark:border-white/[0.06]">
        {params.map((p) => (
          <div key={p.name} className="flex gap-3 px-3 py-2 max-sm:flex-col max-sm:gap-0.5">
            <dt className="w-28 shrink-0 font-mono text-xs text-neutral-900 dark:text-neutral-100">{p.name}</dt>
            <dd className="text-neutral-500 dark:text-neutral-400">
              {p.description}
              {p.enum && <span className="block font-mono text-xs text-neutral-400">{p.enum.join(" | ")}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function EndpointRow({
  endpoint,
  open,
  onToggle,
  onTry,
  baseUrl,
}: {
  endpoint: DocEndpoint;
  open: boolean;
  onToggle: () => void;
  onTry: () => void;
  baseUrl: string;
}) {
  const [lang, setLang] = useState<SnippetLang>("curl");
  const sample = codeSample(endpoint, lang, baseUrl);
  return (
    <li id={endpoint.id} className="scroll-mt-28">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition hover:bg-black/[0.02] dark:hover:bg-white/[0.03] max-sm:flex-wrap"
      >
        <span className={cn("w-14 shrink-0 font-mono text-xs font-semibold", METHOD_TONE[endpoint.method])}>{endpoint.method}</span>
        <code className="min-w-0 break-all font-mono text-neutral-900 dark:text-neutral-100">{endpoint.path}</code>
        <span className="ml-auto text-neutral-500 dark:text-neutral-400 max-sm:ml-0 max-sm:w-full max-sm:pl-[68px]">{endpoint.description}</span>
        <ChevronDown size={16} className={cn("shrink-0 text-neutral-400 transition max-sm:hidden", open && "rotate-180")} />
      </button>
      {open && (
        <div className="space-y-4 border-t border-black/[0.05] px-4 pb-5 pt-4 dark:border-white/[0.05]">
          <div className="grid gap-4 md:grid-cols-2">
            <ParamTable title="Yol parametreleri" params={endpoint.pathParams} />
            <ParamTable title="Sorgu parametreleri" params={endpoint.query} />
            <ParamTable title="Gövde alanları (JSON)" params={endpoint.bodyFields ?? []} />
          </div>
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="inline-flex rounded-full bg-black/[0.04] p-0.5 dark:bg-white/[0.06]">
                {LANGS.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setLang(l.id)}
                    className={cn(
                      "rounded-full px-3 py-1 text-xs font-medium transition",
                      lang === l.id
                        ? "bg-white text-neutral-900 shadow-sm dark:bg-white/[0.12] dark:text-white"
                        : "text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
                    )}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
              <button type="button" onClick={onTry} className={secondaryButton}>
                <Play size={14} /> Dene
              </button>
            </div>
            <div className="relative">
              <pre className={codeBlock}>{sample}</pre>
              <div className="absolute right-2 top-2">
                <CopyButton text={sample} />
              </div>
            </div>
          </div>
        </div>
      )}
    </li>
  );
}

interface TryResult {
  status: number;
  ok: boolean;
  ms: number;
  headers: Array<[string, string]>;
  body: string;
}

/** Uç değiştiğinde üst bileşen `key` ile yeniden kurar; alanlar o ucun örnekleriyle başlar. */
function TryConsole({
  endpoint,
  onSelect,
  apiKey,
  setApiKey,
}: {
  endpoint: DocEndpoint;
  onSelect: (id: string) => void;
  apiKey: string;
  setApiKey: (v: string) => void;
}) {
  const [showKey, setShowKey] = useState(false);
  const [pathValues, setPathValues] = useState<Record<string, string>>({});
  const [queryValues, setQueryValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(endpoint.query.filter((q) => q.example).map((q) => [q.name, q.example as string]))
  );
  const [body, setBody] = useState(() => (endpoint.body ? JSON.stringify(endpoint.body, null, 2) : ""));
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TryResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const hasBody = endpoint.method === "POST" || endpoint.method === "PUT";
  const missingPath = endpoint.pathParams.some((p) => !pathValues[p.name]?.trim());
  const path = buildPath(endpoint, pathValues, queryValues);

  const send = async () => {
    setError(null);
    setResult(null);
    if (!hasApiKeyPrefix(apiKey.trim())) {
      setError(`Geçerli bir API anahtarı girin (${API_KEY_PREFIX} ile başlar).`);
      return;
    }
    if (missingPath) {
      setError("Yol parametrelerini doldurun.");
      return;
    }
    let payload: string | undefined;
    if (hasBody && body.trim()) {
      try {
        payload = JSON.stringify(JSON.parse(body));
      } catch {
        setError("Gövde geçerli bir JSON değil.");
        return;
      }
    }
    setLoading(true);
    const started = performance.now();
    try {
      const res = await fetch(path, {
        method: endpoint.method,
        credentials: "omit",
        headers: {
          Authorization: `Bearer ${apiKey.trim()}`,
          ...(payload ? { "Content-Type": "application/json" } : {}),
        },
        body: payload,
      });
      const text = await res.text();
      let pretty = text;
      try {
        pretty = JSON.stringify(JSON.parse(text), null, 2);
      } catch {
        /* JSON değilse olduğu gibi göster */
      }
      setResult({
        status: res.status,
        ok: res.ok,
        ms: Math.round(performance.now() - started),
        headers: SHOWN_HEADERS.map((h) => [h, res.headers.get(h)] as [string, string | null]).filter(
          (h): h is [string, string] => h[1] !== null
        ),
        body: pretty.length > MAX_BODY_CHARS ? `${pretty.slice(0, MAX_BODY_CHARS)}\n… (yanıt kısaltıldı)` : pretty,
      });
    } catch {
      setError("İstek gönderilemedi. Bağlantınızı kontrol edin.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <SectionTitle
        title="Deneme alanı"
        description="Anahtarınızla gerçek bir istek gönderin. Her istek kotanızdan düşer; yazma uçları gerçek veriyi değiştirir. Anahtar yalnızca bu sekmenin belleğinde tutulur."
      />
      <div className="space-y-4">
        <div className="grid gap-3 md:grid-cols-[1fr_1.4fr]">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-neutral-700 dark:text-neutral-300">Uç</span>
            <select value={endpoint.id} onChange={(e) => onSelect(e.target.value)} className={inputClass}>
              {DOC_ENDPOINTS.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.method} {e.path}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-neutral-700 dark:text-neutral-300">API anahtarı</span>
            <div className="relative">
              <input
                type={showKey ? "text" : "password"}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={`${API_KEY_PREFIX}…`}
                autoComplete="off"
                spellCheck={false}
                className={cn(inputClass, "pr-11 font-mono")}
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                aria-label={showKey ? "Anahtarı gizle" : "Anahtarı göster"}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
              >
                {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>
        </div>

        {(endpoint.pathParams.length > 0 || endpoint.query.length > 0) && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {endpoint.pathParams.map((p) => (
              <label key={`p-${p.name}`} className="block">
                <span className="mb-1.5 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
                  {p.name} <span className="text-red-500">*</span>
                </span>
                <input
                  value={pathValues[p.name] ?? ""}
                  onChange={(e) => setPathValues((v) => ({ ...v, [p.name]: e.target.value }))}
                  placeholder={p.description}
                  className={cn(inputClass, "font-mono")}
                />
              </label>
            ))}
            {endpoint.query.map((q) => (
              <label key={`q-${q.name}`} className="block">
                <span className="mb-1.5 block text-sm font-medium text-neutral-700 dark:text-neutral-300">{q.name}</span>
                {q.enum ? (
                  <select
                    value={queryValues[q.name] ?? ""}
                    onChange={(e) => setQueryValues((v) => ({ ...v, [q.name]: e.target.value }))}
                    className={inputClass}
                  >
                    <option value="">—</option>
                    {q.enum.map((v) => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    value={queryValues[q.name] ?? ""}
                    onChange={(e) => setQueryValues((v) => ({ ...v, [q.name]: e.target.value }))}
                    placeholder={q.description}
                    inputMode={q.type === "integer" ? "numeric" : undefined}
                    className={inputClass}
                  />
                )}
              </label>
            ))}
          </div>
        )}

        {hasBody && (
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-neutral-700 dark:text-neutral-300">Gövde (JSON)</span>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={6}
              spellCheck={false}
              className={cn(inputClass, "font-mono text-[13px]")}
            />
          </label>
        )}

        <div className="flex items-center gap-3 max-sm:flex-col max-sm:items-stretch">
          <code className="min-w-0 flex-1 truncate rounded-xl bg-black/[0.04] px-3 py-2.5 font-mono text-xs text-neutral-700 dark:bg-white/[0.06] dark:text-neutral-300">
            <span className={cn("mr-2 font-semibold", METHOD_TONE[endpoint.method])}>{endpoint.method}</span>
            {path}
          </code>
          <button type="button" onClick={send} disabled={loading} className={primaryButton}>
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
            Gönder
          </button>
        </div>

        {error && <p className="rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-400">{error}</p>}

        {result && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone={result.ok ? "green" : result.status === 429 ? "amber" : "red"}>{result.status}</Pill>
              <span className="text-sm text-neutral-500 dark:text-neutral-400">{result.ms} ms</span>
            </div>
            {result.headers.length > 0 && (
              <dl className="grid gap-x-6 gap-y-1 rounded-xl border border-black/[0.06] p-3 text-xs dark:border-white/[0.06] sm:grid-cols-2">
                {result.headers.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3">
                    <dt className="font-mono text-neutral-500 dark:text-neutral-400">{k}</dt>
                    <dd className="truncate font-mono text-neutral-900 dark:text-neutral-100">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
            <div className="relative">
              <pre className={cn(codeBlock, "max-h-[480px] overflow-y-auto")}>{result.body || "(boş yanıt)"}</pre>
              <div className="absolute right-2 top-2">
                <CopyButton text={result.body} />
              </div>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

export default function ApiExplorer({ baseUrl }: { baseUrl: string }) {
  const [openId, setOpenId] = useState<string | null>(DOC_ENDPOINTS[0]?.id ?? null);
  const [tryId, setTryId] = useState<string>(DOC_ENDPOINTS[0]?.id ?? "");
  // Anahtar yalnızca bu sayfanın belleğinde tutulur; hiçbir yere kaydedilmez.
  const [apiKey, setApiKey] = useState("");
  const consoleRef = useRef<HTMLDivElement>(null);
  const tryEndpoint = useMemo(() => DOC_ENDPOINTS.find((e) => e.id === tryId) ?? DOC_ENDPOINTS[0], [tryId]);

  return (
    <div className="space-y-6">
      <Card>
        <SectionTitle title="Uçlar" description="API anahtarıyla yalnızca aşağıdaki uçlara erişilebilir. Ayrıntı ve kod örnekleri için bir uca tıklayın." />
        <div className="space-y-5">
          {API_SCOPES.map((scope) => {
            const endpoints = DOC_ENDPOINTS.filter((e) => e.scope === scope.id);
            return (
              <div key={scope.id}>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <Pill tone={scope.group === "write" ? "amber" : "blue"}>{scope.id}</Pill>
                  <span className="text-sm text-neutral-500 dark:text-neutral-400">{scope.description}</span>
                </div>
                <ul className="divide-y divide-black/[0.05] overflow-hidden rounded-2xl border border-black/[0.06] dark:divide-white/[0.05] dark:border-white/[0.06]">
                  {endpoints.map((e) => (
                    <EndpointRow
                      key={e.id}
                      endpoint={e}
                      baseUrl={baseUrl}
                      open={openId === e.id}
                      onToggle={() => setOpenId((id) => (id === e.id ? null : e.id))}
                      onTry={() => {
                        setTryId(e.id);
                        consoleRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                      }}
                    />
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </Card>

      <div ref={consoleRef} id="dene" className="scroll-mt-28">
        {tryEndpoint && (
          <TryConsole key={tryEndpoint.id} endpoint={tryEndpoint} onSelect={setTryId} apiKey={apiKey} setApiKey={setApiKey} />
        )}
      </div>
    </div>
  );
}
