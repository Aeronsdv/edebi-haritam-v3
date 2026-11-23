/** Gateway'in rotalara ilettiği iç başlıklar. İstemciden gelenler her istekte silinir. */
export const GATEWAY_HEADERS = {
  requestId: "x-request-id",
  userId: "x-eh-gw-user",
  keyId: "x-eh-gw-key",
  scopes: "x-eh-gw-scopes",
  signature: "x-eh-gw-sig",
} as const;
