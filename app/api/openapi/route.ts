import { NextRequest, NextResponse } from "next/server";
import { buildOpenApi } from "@/lib/api-gateway/api-docs";

// Herkese açık OpenAPI 3.1 şeması (Postman, Insomnia, Swagger Editor vb. araçlara aktarılabilir).
export async function GET(request: NextRequest) {
  const baseUrl = process.env.NEXTAUTH_URL?.replace(/\/$/, "") || request.nextUrl.origin;
  return NextResponse.json(buildOpenApi(baseUrl), {
    headers: {
      "Cache-Control": "public, max-age=300",
      "Content-Disposition": 'inline; filename="edebi-haritam-openapi.json"',
    },
  });
}
