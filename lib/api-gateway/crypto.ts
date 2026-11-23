import { createHash, createHmac, randomBytes, timingSafeEqual } from "crypto";
import { API_KEY_PREFIX, API_KEY_PREFIXES } from "./scopes";

/** Yeni bir düz API anahtarı üretir. Düz anahtar yalnızca bir kez kullanıcıya gösterilir. */
export function generateApiKey() {
  const secret = randomBytes(32).toString("base64url");
  const plain = `${API_KEY_PREFIX}${secret}`;
  return {
    plain,
    hashed: hashApiKey(plain),
    prefix: plain.slice(0, API_KEY_PREFIX.length + 6),
    last4: plain.slice(-4),
  };
}

/** Anahtar 256 bit rastgelelik içerdiği için tuzsuz SHA-256 yeterlidir (sabit zamanlı DB araması sağlar). */
export function hashApiKey(plain: string): string {
  return createHash("sha256").update(plain, "utf8").digest("hex");
}

export function looksLikeApiKey(value: string): boolean {
  const prefix = API_KEY_PREFIXES.find((p) => value.startsWith(p));
  return !!prefix && value.length >= prefix.length + 40 && value.length <= 128;
}

const DEV_ONLY_SECRET = "edebi-haritam-dev-only-gateway-secret";
let warnedDevSecret = false;

/**
 * Kimlik başlıklarını imzalayan anahtar. Canlı ortamda API_GATEWAY_SECRET veya
 * NEXTAUTH_SECRET zorunludur; yoksa istekler kodda yazan bir anahtarla imzalanmak
 * yerine hata verir (bu anahtar bilinirse kimlik başlıkları taklit edilebilirdi).
 */
function gatewaySecret(): string {
  const secret = process.env.API_GATEWAY_SECRET || process.env.NEXTAUTH_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "[api-gateway] API_GATEWAY_SECRET veya NEXTAUTH_SECRET tanımlı değil ya da 16 karakterden kısa. Canlı ortamda bu değişken zorunludur."
    );
  }
  if (!warnedDevSecret) {
    console.warn("[api-gateway] Gizli anahtar tanımlı değil; yalnızca geliştirme için sabit bir anahtar kullanılıyor.");
    warnedDevSecret = true;
  }
  return DEV_ONLY_SECRET;
}

/** Gateway'in rota katmanına ilettiği kimlik başlıklarını imzalar. */
export function signGatewayIdentity(parts: string[]): string {
  return createHmac("sha256", gatewaySecret()).update(parts.join("|")).digest("hex");
}

export function verifyGatewayIdentity(parts: string[], signature: string): boolean {
  const expected = Buffer.from(signGatewayIdentity(parts), "hex");
  const given = Buffer.from(signature, "hex");
  return expected.length === given.length && timingSafeEqual(expected, given);
}
