import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireBrowserSession } from "@/lib/api-gateway/session";
import { generateApiKey } from "@/lib/api-gateway/crypto";

// API anahtarını iptal et (kayıt istatistikler için saklanır)
export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireBrowserSession();
  if (error) return error;
  const { id } = await context.params;

  const key = await prisma.apiKey.findFirst({ where: { id, userId: session.user.id } });
  if (!key) {
    return NextResponse.json({ error: "Anahtar bulunamadı.", code: "NOT_FOUND" }, { status: 404 });
  }
  if (key.revokedAt) {
    return NextResponse.json({ ok: true, revokedAt: key.revokedAt });
  }

  const updated = await prisma.apiKey.update({
    where: { id },
    data: { revokedAt: new Date(), revokedReason: "Kullanıcı tarafından iptal edildi" },
    select: { revokedAt: true },
  });
  return NextResponse.json({ ok: true, revokedAt: updated.revokedAt });
}

// Anahtarı yenile: aynı ad, kapsam ve bitiş tarihiyle yeni anahtar üretir, eskisini iptal eder.
// Anahtarın kendisi saklanmadığı (yalnızca özeti tutulduğu) için kopyalamanın tek yolu budur.
// İkisi tek işlemde yapılır; arada anahtarsız kalınmaz ve etkin anahtar sayısı değişmez.
export async function POST(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireBrowserSession();
  if (error) return error;
  const { id } = await context.params;

  const old = await prisma.apiKey.findFirst({ where: { id, userId: session.user.id } });
  if (!old) {
    return NextResponse.json({ error: "Anahtar bulunamadı.", code: "NOT_FOUND" }, { status: 404 });
  }
  if (old.revokedAt || (old.expiresAt && old.expiresAt < new Date())) {
    return NextResponse.json({ error: "İptal edilmiş veya süresi dolmuş anahtar yenilenemez.", code: "KEY_INACTIVE" }, { status: 400 });
  }

  const generated = generateApiKey();
  const [, key] = await prisma.$transaction([
    prisma.apiKey.update({
      where: { id },
      data: { revokedAt: new Date(), revokedReason: "Yenilendi" },
    }),
    prisma.apiKey.create({
      data: {
        userId: session.user.id,
        name: old.name,
        prefix: generated.prefix,
        last4: generated.last4,
        hashedKey: generated.hashed,
        scopes: old.scopes,
        expiresAt: old.expiresAt,
      },
      select: { id: true, name: true, prefix: true, last4: true, scopes: true, expiresAt: true, createdAt: true },
    }),
  ]);

  return NextResponse.json(
    { key: { ...key, scopes: key.scopes.split(",") }, token: generated.plain },
    { status: 201, headers: { "Cache-Control": "no-store" } }
  );
}
