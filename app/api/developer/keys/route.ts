import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireBrowserSession } from "@/lib/api-gateway/session";
import { generateApiKey } from "@/lib/api-gateway/crypto";
import { getUserPlan } from "@/lib/api-gateway/quota";
import { isApiScope } from "@/lib/api-gateway/scopes";

const EXPIRY_OPTIONS = [30, 90, 365];

// Kullanıcının API anahtarları (düz anahtar asla döndürülmez)
export async function GET() {
  const { session, error } = await requireBrowserSession();
  if (error) return error;

  const keys = await prisma.apiKey.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      prefix: true,
      last4: true,
      scopes: true,
      expiresAt: true,
      lastUsedAt: true,
      totalRequests: true,
      revokedAt: true,
      createdAt: true,
    },
  });

  return NextResponse.json({
    keys: keys.map((k) => ({ ...k, scopes: k.scopes.split(",").filter(Boolean) })),
  });
}

// Yeni API anahtarı oluştur — düz anahtar yalnızca bu yanıtta bir kez döner
export async function POST(request: NextRequest) {
  const { session, error } = await requireBrowserSession();
  if (error) return error;

  let body: { name?: unknown; scopes?: unknown; expiresInDays?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Geçersiz istek gövdesi.", code: "BAD_REQUEST" }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (name.length < 1 || name.length > 60) {
    return NextResponse.json({ error: "Anahtar adı 1-60 karakter olmalı.", code: "VALIDATION" }, { status: 400 });
  }

  const scopes = Array.isArray(body.scopes)
    ? [...new Set(body.scopes.filter((s): s is string => typeof s === "string"))]
    : [];
  if (scopes.length === 0 || !scopes.every(isApiScope)) {
    return NextResponse.json({ error: "En az bir geçerli kapsam seçmelisiniz.", code: "VALIDATION" }, { status: 400 });
  }

  let expiresAt: Date | null = null;
  if (body.expiresInDays !== null && body.expiresInDays !== undefined) {
    const days = Number(body.expiresInDays);
    if (!EXPIRY_OPTIONS.includes(days)) {
      return NextResponse.json({ error: "Geçersiz geçerlilik süresi.", code: "VALIDATION" }, { status: 400 });
    }
    expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  }

  const plan = await getUserPlan(session.user.id);
  const activeCount = await prisma.apiKey.count({
    where: {
      userId: session.user.id,
      revokedAt: null,
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
  });
  if (activeCount >= plan.maxKeys) {
    return NextResponse.json(
      {
        error: `${plan.name} planında en fazla ${plan.maxKeys} etkin anahtarınız olabilir. Kullanmadığınız bir anahtarı iptal edin veya planınızı yükseltin.`,
        code: "KEY_LIMIT_REACHED",
      },
      { status: 403 }
    );
  }

  const generated = generateApiKey();
  const key = await prisma.apiKey.create({
    data: {
      userId: session.user.id,
      name,
      prefix: generated.prefix,
      last4: generated.last4,
      hashedKey: generated.hashed,
      scopes: scopes.join(","),
      expiresAt,
    },
    select: { id: true, name: true, prefix: true, last4: true, scopes: true, expiresAt: true, createdAt: true },
  });

  return NextResponse.json(
    { key: { ...key, scopes: key.scopes.split(",") }, token: generated.plain },
    { status: 201, headers: { "Cache-Control": "no-store" } }
  );
}
