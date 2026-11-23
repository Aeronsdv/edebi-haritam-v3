/**
 * Geliştirici API'si kapsamları ve token ile dışarı açılan uçlar.
 * Bu dosya istemci tarafında da kullanılır; Node'a özgü içe aktarma içermemelidir.
 */

export const API_SCOPES = [
  { id: "markers:read", label: "Harita işaretleri", description: "Harita üzerindeki edebî işaretleri okur.", group: "read" },
  { id: "artists:read", label: "Sanatçılar", description: "Sanatçı listesini ve detaylarını okur.", group: "read" },
  { id: "books:read", label: "Eserler", description: "Eser listesini ve detaylarını okur.", group: "read" },
  { id: "routes:read", label: "Rotalar", description: "Edebî rotaları okur.", group: "read" },
  { id: "collections:read", label: "Koleksiyonlar", description: "Kendi ve herkese açık koleksiyonları okur.", group: "read" },
  { id: "users:read", label: "Kullanıcılar", description: "Herkese açık profilleri, takipçileri ve skor tablosunu okur.", group: "read" },
  { id: "collections:write", label: "Koleksiyon yazma", description: "Koleksiyon oluşturur, düzenler, siler; öğe ekler/çıkarır.", group: "write" },
  { id: "reviews:write", label: "Profil yorumu yazma", description: "Kullanıcı profillerine yorum yazar ve kendi yorumlarını siler.", group: "write" },
] as const;

export type ApiScope = (typeof API_SCOPES)[number]["id"];

export const ALL_SCOPE_IDS: ApiScope[] = API_SCOPES.map((s) => s.id);

export function isApiScope(value: string): value is ApiScope {
  return (ALL_SCOPE_IDS as string[]).includes(value);
}

export function parseScopes(raw: string | null | undefined): ApiScope[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(isApiScope);
}

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface TokenEndpoint {
  method: Method;
  /** `:param` ile tek bir yol parçası eşleşir. */
  path: string;
  scope: ApiScope;
  description: string;
}

/**
 * API token'ı ile erişilebilen uçların TAMAMI.
 * Burada olmayan bir uca token ile gelen istek gateway'de 403 ile reddedilir.
 */
export const TOKEN_ENDPOINTS: TokenEndpoint[] = [
  { method: "GET", path: "/api/markers", scope: "markers:read", description: "Tüm harita işaretleri" },

  { method: "GET", path: "/api/artists", scope: "artists:read", description: "Sanatçılar: arama, sıralama, sayfalama" },
  { method: "GET", path: "/api/artists/list", scope: "artists:read", description: "Sanatçı adları listesi" },
  { method: "GET", path: "/api/artists/:id", scope: "artists:read", description: "Sanatçı detayı" },

  { method: "GET", path: "/api/book", scope: "books:read", description: "Eserler" },
  { method: "GET", path: "/api/book/:id", scope: "books:read", description: "Eser detayı" },

  { method: "GET", path: "/api/routes", scope: "routes:read", description: "Rotalar" },
  { method: "GET", path: "/api/routes/:id", scope: "routes:read", description: "Rota detayı" },

  { method: "GET", path: "/api/collections", scope: "collections:read", description: "Kendi koleksiyonlarınız" },
  { method: "GET", path: "/api/collections/popular", scope: "collections:read", description: "Popüler koleksiyonlar" },
  { method: "GET", path: "/api/collections/:id", scope: "collections:read", description: "Koleksiyon detayı" },

  { method: "GET", path: "/api/users/:id", scope: "users:read", description: "Herkese açık profil" },
  { method: "GET", path: "/api/users/:id/followers", scope: "users:read", description: "Takipçiler" },
  { method: "GET", path: "/api/users/:id/following", scope: "users:read", description: "Takip edilenler" },
  { method: "GET", path: "/api/users/:id/reviews", scope: "users:read", description: "Profil yorumları" },
  { method: "GET", path: "/api/leaderboard", scope: "users:read", description: "Skor tablosu" },

  { method: "POST", path: "/api/collections", scope: "collections:write", description: "Koleksiyon oluştur" },
  { method: "PUT", path: "/api/collections/:id", scope: "collections:write", description: "Koleksiyonu düzenle" },
  { method: "DELETE", path: "/api/collections/:id", scope: "collections:write", description: "Koleksiyonu sil" },
  { method: "POST", path: "/api/collections/:id/items", scope: "collections:write", description: "Koleksiyona öğe ekle" },
  { method: "DELETE", path: "/api/collections/:id/items", scope: "collections:write", description: "Koleksiyondan öğe çıkar" },

  { method: "POST", path: "/api/users/:id/reviews", scope: "reviews:write", description: "Profile yorum yaz" },
  { method: "DELETE", path: "/api/users/:id/reviews/:reviewId", scope: "reviews:write", description: "Kendi yorumunu sil" },
];

function matchPath(pattern: string, pathname: string): boolean {
  const a = pattern.split("/").filter(Boolean);
  const b = pathname.replace(/\/+$/, "").split("/").filter(Boolean);
  if (a.length !== b.length) return false;
  return a.every((seg, i) => seg.startsWith(":") || seg === b[i]);
}

/** HEAD istekleri GET kuralına tabidir. */
export function findTokenEndpoint(method: string, pathname: string): TokenEndpoint | null {
  const m = method.toUpperCase() === "HEAD" ? "GET" : method.toUpperCase();
  return TOKEN_ENDPOINTS.find((e) => e.method === m && matchPath(e.path, pathname)) ?? null;
}

/** Herhangi bir metotla bu yol token'a açık mı? (405/403 ayrımı için) */
export function isTokenPath(pathname: string): boolean {
  return TOKEN_ENDPOINTS.some((e) => matchPath(e.path, pathname));
}

/** Yeni anahtarların öneki. */
export const API_KEY_PREFIX = "ed_har_";
/** Kabul edilen tüm önekler: eski "eh_live_" anahtarları iptal edilene kadar çalışmaya devam eder. */
export const API_KEY_PREFIXES = [API_KEY_PREFIX, "eh_live_"] as const;

/** Değer bir API anahtarına benziyor mu (önek + yeterli uzunluk)? İstemcide de kullanılır. */
export function hasApiKeyPrefix(value: string): boolean {
  return API_KEY_PREFIXES.some((p) => value.startsWith(p));
}
