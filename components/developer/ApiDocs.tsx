import Link from "next/link";
import { FileJson, KeyRound } from "lucide-react";
import ApiExplorer from "./ApiExplorer";
import { Card, SectionTitle, primaryButton, secondaryButton } from "./ui";

const ERRORS = [
  { status: 401, code: "INVALID_API_KEY", text: "Anahtar yok, hatalı ya da bulunamadı." },
  { status: 401, code: "API_KEY_REVOKED / API_KEY_EXPIRED", text: "Anahtar iptal edilmiş veya süresi dolmuş." },
  { status: 403, code: "ENDPOINT_NOT_ALLOWED", text: "Bu uç API anahtarına açık değil." },
  { status: 403, code: "INSUFFICIENT_SCOPE", text: "Anahtarda gereken kapsam yok (requiredScope alanına bakın)." },
  { status: 405, code: "METHOD_NOT_ALLOWED", text: "Uç bu metodu anahtarla desteklemiyor." },
  { status: 413, code: "PAYLOAD_TOO_LARGE", text: "İstek gövdesi çok büyük." },
  { status: 429, code: "RATE_LIMITED", text: "Planınızın dakikalık istek sınırını aştınız. Retry-After kadar bekleyin." },
  { status: 429, code: "QUOTA_EXCEEDED", text: "Plan kotanız (günlük/aylık) doldu. Retry-After başlığına bakın." },
  { status: 429, code: "RATE_LIMIT_EXCEEDED", text: "Kısa sürede çok fazla istek; birkaç saniye bekleyin." },
];

const HEADERS = [
  { name: "X-Quota-Plan", text: "Geçerli planınızın kısa adı" },
  { name: "X-Quota-Limit-Day / X-Quota-Remaining-Day", text: "Günlük limit ve kalan istek" },
  { name: "X-Quota-Limit-Month / X-Quota-Remaining-Month", text: "Aylık limit ve kalan istek" },
  { name: "X-Quota-Reset-Day / X-Quota-Reset-Month", text: "Sıfırlanmaya kalan saniye (UTC)" },
  { name: "X-RateLimit-Limit / X-RateLimit-Remaining / X-RateLimit-Reset", text: "Dakikalık sınır, kalan istek ve pencerenin açılmasına kalan saniye" },
  { name: "X-Request-Id", text: "Destek talebinde paylaşabileceğiniz istek kimliği" },
];

const codeBlock =
  "overflow-x-auto rounded-2xl bg-neutral-950 p-4 font-mono text-[13px] leading-relaxed text-neutral-100 dark:bg-black/60";

export default function ApiDocs({ signedIn }: { signedIn: boolean }) {
  const siteUrl = process.env.NEXTAUTH_URL?.replace(/\/$/, "") || "https://edebiharitam.com";

  return (
    <div className="space-y-6">
      <Card>
        <SectionTitle title="Hızlı başlangıç" description="Her isteğe anahtarınızı Authorization başlığıyla ekleyin. Anahtarı tarayıcıda herkese açık kodda paylaşmayın." />
        <pre className={codeBlock}>
{`curl ${siteUrl}/api/markers \\
  -H "Authorization: Bearer ed_har_XXXXXXXXXXXXXXXX"`}
        </pre>
        <pre className={`${codeBlock} mt-3`}>
{`const res = await fetch("${siteUrl}/api/collections", {
  method: "POST",
  headers: {
    Authorization: \`Bearer \${process.env.EDEBI_API_KEY}\`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ title: "Okuma listem" }),
});
console.log(res.headers.get("X-Quota-Remaining-Day"));`}
        </pre>
        <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-neutral-600 dark:text-neutral-400">
          <li>Kota planınıza göre günlük ve aylık sayılır ve tüm anahtarlarınızda ortaktır. Gün ve ay UTC&apos;ye göre sıfırlanır.</li>
          <li>Geçerli bir anahtarla yapılan istekler sitenin genel hız sınırına takılmaz; yalnızca planınızın dakikalık sınırı ile günlük/aylık kotası uygulanır. Kalan dakikalık hak X-RateLimit-Remaining başlığında döner. Geçersiz veya iptal edilmiş anahtarlar genel hız sınırına tabidir.</li>
          <li>Anahtarla gelen istekler oturum çerezlerini kullanmaz; yalnızca seçtiğiniz kapsamlar geçerlidir.</li>
        </ul>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/gelistirici" className={primaryButton}>
            <KeyRound size={16} /> {signedIn ? "Anahtarlarım" : "Anahtar almak için giriş yap"}
          </Link>
          <a href="/api/openapi" target="_blank" rel="noopener" className={secondaryButton}>
            <FileJson size={16} /> OpenAPI şeması
          </a>
        </div>
        <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
          OpenAPI 3.1 şemasını Postman, Insomnia veya Swagger Editor&apos;e aktararak tüm uçlar için hazır istemci oluşturabilirsiniz.
        </p>
      </Card>

      <ApiExplorer baseUrl={siteUrl} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <SectionTitle title="Yanıt başlıkları" />
          <dl className="space-y-3 text-sm">
            {HEADERS.map((h) => (
              <div key={h.name}>
                <dt className="font-mono text-xs text-neutral-900 dark:text-neutral-100">{h.name}</dt>
                <dd className="text-neutral-500 dark:text-neutral-400">{h.text}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <Card>
          <SectionTitle title="Hatalar" description='Tüm hatalar { "error", "code", "status", "requestId" } biçimindedir.' />
          <dl className="space-y-3 text-sm">
            {ERRORS.map((e) => (
              <div key={e.code} className="flex gap-3">
                <dt className="w-10 shrink-0 font-mono text-xs font-semibold text-neutral-900 dark:text-neutral-100">{e.status}</dt>
                <dd>
                  <span className="font-mono text-xs text-neutral-700 dark:text-neutral-300">{e.code}</span>
                  <span className="block text-neutral-500 dark:text-neutral-400">{e.text}</span>
                </dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>
    </div>
  );
}
