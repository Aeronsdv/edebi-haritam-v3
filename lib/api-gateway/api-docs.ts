/**
 * Geliştirici API'sinin doküman verisi: uçların parametreleri, örnek gövdeleri ve
 * bunlardan üretilen OpenAPI 3.1 şeması ile kod örnekleri.
 * Uç listesinin kendisi scopes.ts'deki TOKEN_ENDPOINTS'tir; burada yalnızca ayrıntı eklenir.
 * İstemci tarafında da kullanılır; Node'a özgü içe aktarma içermemelidir.
 */
import { API_SCOPES, TOKEN_ENDPOINTS, type TokenEndpoint } from "./scopes";

export interface DocParam {
  name: string;
  description: string;
  type?: "string" | "integer";
  example?: string;
  enum?: string[];
}

export interface DocEndpoint extends TokenEndpoint {
  id: string;
  pathParams: DocParam[];
  query: DocParam[];
  body?: Record<string, unknown>;
  bodyFields?: DocParam[];
}

const PAGING: DocParam[] = [
  { name: "page", type: "integer", description: "Sayfa numarası (1'den başlar)", example: "1" },
  { name: "limit", type: "integer", description: "Sayfa başına kayıt", example: "12" },
];

const SORT_VALUES = ["a-z", "z-a", "popular", "newest", "oldest"];

const PATH_PARAM_INFO: Record<string, DocParam> = {
  id: { name: "id", description: "Kaydın kimliği", example: "" },
  reviewId: { name: "reviewId", description: "Yorumun kimliği", example: "" },
};

/** Uç başına ek ayrıntı: "METOT yol" anahtarıyla. */
const DETAILS: Record<string, Partial<Pick<DocEndpoint, "query" | "body" | "bodyFields">>> = {
  "GET /api/artists": {
    query: [
      { name: "search", description: "Ad ve biyografide arama", example: "Orhan" },
      { name: "sort", description: "Sıralama", enum: SORT_VALUES, example: "a-z" },
      ...PAGING,
    ],
  },
  "GET /api/book": {
    query: [
      { name: "search", description: "Eser adı, içerik veya sanatçı adında arama", example: "Huzur" },
      { name: "artistId", description: "Yalnızca bu sanatçının eserleri" },
      { name: "type", description: "Tür filtresi; virgülle birden çok değer verilebilir", example: "Roman" },
      { name: "sort", description: "Sıralama", enum: SORT_VALUES, example: "a-z" },
      ...PAGING,
    ],
  },
  "GET /api/collections": {
    query: [{ name: "search", description: "Başlığa göre arama" }, ...PAGING],
  },
  "GET /api/collections/popular": {
    query: [
      { name: "search", description: "Başlığa göre arama" },
      { name: "sort", description: "Sıralama (varsayılan: popular)", enum: ["popular", "newest", "a-z"] },
      ...PAGING,
    ],
  },
  "GET /api/users/:id/followers": { query: PAGING },
  "GET /api/users/:id/following": { query: PAGING },
  "GET /api/users/:id/reviews": { query: PAGING },

  "POST /api/collections": {
    body: { title: "Okuma listem", description: "Bu yaz okuyacaklarım", bookIds: [], artistIds: [] },
    bodyFields: [
      { name: "title", description: "Koleksiyon başlığı (zorunlu)" },
      { name: "description", description: "Açıklama" },
      { name: "bookIds", description: "Eklenecek eser kimlikleri (dizi)" },
      { name: "artistIds", description: "Eklenecek sanatçı kimlikleri (dizi)" },
    ],
  },
  "PUT /api/collections/:id": {
    body: { title: "Yeni başlık", description: "Güncel açıklama" },
    bodyFields: [
      { name: "title", description: "Koleksiyon başlığı" },
      { name: "description", description: "Açıklama" },
    ],
  },
  "POST /api/collections/:id/items": {
    body: { type: "book", itemId: "" },
    bodyFields: [
      { name: "type", description: "Öğe türü", enum: ["book", "artist"] },
      { name: "itemId", description: "Eser veya sanatçı kimliği" },
    ],
  },
  "DELETE /api/collections/:id/items": {
    query: [
      { name: "type", description: "Öğe türü", enum: ["book", "artist"], example: "book" },
      { name: "itemId", description: "Çıkarılacak eser veya sanatçı kimliği" },
    ],
  },
  "POST /api/users/:id/reviews": {
    body: { content: "Harika bir profil!", rating: 5 },
    bodyFields: [
      { name: "content", description: "Yorum metni (zorunlu)" },
      { name: "rating", type: "integer", description: "1 ile 5 arası puan (zorunlu)" },
    ],
  },
};

export function endpointId(e: Pick<TokenEndpoint, "method" | "path">) {
  return `${e.method.toLowerCase()}-${e.path.replace(/^\/api\//, "").replace(/[/:]+/g, "-").replace(/-+$/, "")}`;
}

export const DOC_ENDPOINTS: DocEndpoint[] = TOKEN_ENDPOINTS.map((e) => {
  const extra = DETAILS[`${e.method} ${e.path}`] ?? {};
  const pathParams = (e.path.match(/:(\w+)/g) ?? []).map(
    (p) => PATH_PARAM_INFO[p.slice(1)] ?? { name: p.slice(1), description: "Yol parametresi" }
  );
  return { ...e, id: endpointId(e), pathParams, query: extra.query ?? [], body: extra.body, bodyFields: extra.bodyFields };
});

/** Örnek değerlerle doldurulmuş yol: /api/artists/:id → /api/artists/{id} veya verilen değer. */
export function buildPath(e: DocEndpoint, values: Record<string, string> = {}, query: Record<string, string> = {}) {
  const path = e.path.replace(/:(\w+)/g, (_, n: string) => (values[n] ? encodeURIComponent(values[n]) : `{${n}}`));
  const qs = new URLSearchParams(Object.entries(query).filter(([, v]) => v !== "")).toString();
  return qs ? `${path}?${qs}` : path;
}

function exampleQuery(e: DocEndpoint) {
  return Object.fromEntries(e.query.filter((q) => q.example).map((q) => [q.name, q.example as string]));
}

export type SnippetLang = "curl" | "javascript" | "python";

export function codeSample(e: DocEndpoint, lang: SnippetLang, baseUrl: string) {
  const url = `${baseUrl}${buildPath(e, {}, exampleQuery(e))}`;
  const body = e.body ? JSON.stringify(e.body, null, 2) : null;
  const hasBody = !!body && e.method !== "GET" && e.method !== "DELETE";

  if (lang === "curl") {
    const lines = [`curl${e.method === "GET" ? "" : ` -X ${e.method}`} "${url}"`, `  -H "Authorization: Bearer $EDEBI_API_KEY"`];
    if (hasBody) lines.push(`  -H "Content-Type: application/json"`, `  -d '${JSON.stringify(e.body)}'`);
    return lines.join(" \\\n");
  }

  if (lang === "javascript") {
    const opts = [
      e.method !== "GET" ? `  method: "${e.method}",` : null,
      `  headers: {`,
      `    Authorization: \`Bearer \${process.env.EDEBI_API_KEY}\`,`,
      hasBody ? `    "Content-Type": "application/json",` : null,
      `  },`,
      hasBody ? `  body: JSON.stringify(${body!.replace(/\n/g, "\n  ")}),` : null,
    ].filter(Boolean);
    return [
      `const res = await fetch("${url}", {`,
      ...opts,
      `});`,
      `if (!res.ok) throw new Error((await res.json()).error);`,
      `const data = await res.json();`,
    ].join("\n");
  }

  const py = [
    `import os, requests`,
    ``,
    `res = requests.${e.method.toLowerCase()}(`,
    `    "${url}",`,
    `    headers={"Authorization": f"Bearer {os.environ['EDEBI_API_KEY']}"},`,
  ];
  if (hasBody) {
    py.push(`    json=${body!.replace(/true/g, "True").replace(/false/g, "False").replace(/null/g, "None").replace(/\n/g, "\n    ")},`);
  }
  py.push(`)`, `res.raise_for_status()`, `data = res.json()`);
  return py.join("\n");
}

/* ------------------------------------------------------------------ */
/* OpenAPI 3.1                                                         */
/* ------------------------------------------------------------------ */

const ERROR_CODES: Array<[number, string]> = [
  [401, "Anahtar yok, geçersiz, iptal edilmiş veya süresi dolmuş"],
  [403, "Uç anahtara açık değil veya anahtarda gereken kapsam yok"],
  [429, "Dakikalık sınır ya da günlük/aylık kota aşıldı (Retry-After başlığına bakın)"],
];

export function buildOpenApi(baseUrl: string) {
  const paths: Record<string, Record<string, unknown>> = {};

  for (const e of DOC_ENDPOINTS) {
    const oaPath = e.path.replace(/:(\w+)/g, "{$1}");
    const parameters = [
      ...e.pathParams.map((p) => ({ name: p.name, in: "path", required: true, description: p.description, schema: { type: "string" } })),
      ...e.query.map((q) => ({
        name: q.name,
        in: "query",
        required: false,
        description: q.description,
        schema: { type: q.type ?? "string", ...(q.enum ? { enum: q.enum } : {}) },
        ...(q.example ? { example: q.type === "integer" ? Number(q.example) : q.example } : {}),
      })),
    ];

    const responses: Record<string, unknown> = {
      "200": {
        description: "Başarılı",
        headers: {
          "X-Quota-Remaining-Day": { $ref: "#/components/headers/QuotaRemainingDay" },
          "X-Quota-Remaining-Month": { $ref: "#/components/headers/QuotaRemainingMonth" },
          "X-RateLimit-Remaining": { $ref: "#/components/headers/RateLimitRemaining" },
        },
        content: { "application/json": { schema: { type: "object" } } },
      },
    };
    for (const [status, description] of ERROR_CODES) {
      responses[String(status)] = { description, content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } };
    }

    const op: Record<string, unknown> = {
      operationId: e.id,
      summary: e.description,
      tags: [e.scope],
      security: [{ bearerAuth: [e.scope] }],
      parameters,
      responses,
    };
    if (e.body && e.method !== "GET" && e.method !== "DELETE") {
      op.requestBody = {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: Object.fromEntries(
                (e.bodyFields ?? []).map((f) => [
                  f.name,
                  { description: f.description, ...(f.enum ? { enum: f.enum } : {}), ...(f.type === "integer" ? { type: "integer" } : {}) },
                ])
              ),
            },
            example: e.body,
          },
        },
      };
    }
    (paths[oaPath] ??= {})[e.method.toLowerCase()] = op;
  }

  return {
    openapi: "3.1.0",
    info: {
      title: "Edebî Haritam API",
      version: "1.0.0",
      description:
        "Edebî Haritam verilerine API anahtarıyla erişim. Her istek planınızın dakikalık sınırına ve günlük/aylık kotasına sayılır.",
    },
    servers: [{ url: baseUrl }],
    tags: API_SCOPES.map((s) => ({ name: s.id, description: s.description })),
    paths,
    components: {
      securitySchemes: {
        bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "ed_har_…", description: "Authorization: Bearer <API anahtarı>" },
      },
      headers: {
        QuotaRemainingDay: { description: "Bugün kalan istek", schema: { type: "integer" } },
        QuotaRemainingMonth: { description: "Bu ay kalan istek", schema: { type: "integer" } },
        RateLimitRemaining: { description: "Bu dakika kalan istek", schema: { type: "integer" } },
      },
      schemas: {
        Error: {
          type: "object",
          required: ["error", "code", "status"],
          properties: {
            error: { type: "string", description: "Okunabilir hata mesajı" },
            code: { type: "string", description: "Makine tarafından okunabilir hata kodu", example: "INSUFFICIENT_SCOPE" },
            status: { type: "integer" },
            requestId: { type: "string", description: "Destek için istek kimliği" },
          },
        },
      },
    },
  };
}
