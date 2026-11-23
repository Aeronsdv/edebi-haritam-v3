import { headers } from "next/headers";
import { verifyGatewayIdentity } from "./crypto";
import { GATEWAY_HEADERS } from "./gateway-headers";
import { parseScopes, type ApiScope } from "./scopes";

export interface GatewayIdentity {
  userId: string;
  apiKeyId: string;
  scopes: ApiScope[];
  requestId: string;
}

/**
 * Gateway'in API token'ı ile doğruladığı kimliği okur.
 * Başlıklar proxy'de her istekte temizlenip yeniden yazıldığı ve HMAC ile imzalandığı için
 * istemci tarafından taklit edilemez. Token'sız isteklerde null döner.
 */
export async function getGatewayIdentity(): Promise<GatewayIdentity | null> {
  let h: Headers;
  try {
    h = await headers();
  } catch {
    return null; // İstek bağlamı dışında
  }
  const userId = h.get(GATEWAY_HEADERS.userId);
  const apiKeyId = h.get(GATEWAY_HEADERS.keyId);
  const scopes = h.get(GATEWAY_HEADERS.scopes) ?? "";
  const requestId = h.get(GATEWAY_HEADERS.requestId) ?? "";
  const sig = h.get(GATEWAY_HEADERS.signature);
  if (!userId || !apiKeyId || !sig) return null;
  if (!verifyGatewayIdentity([userId, apiKeyId, scopes, requestId], sig)) return null;
  return { userId, apiKeyId, scopes: parseScopes(scopes), requestId };
}
