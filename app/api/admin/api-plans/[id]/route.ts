import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/api-gateway/session";
import { parsePlanInput, type PlanInput } from "@/lib/api-gateway/plans";

type Ctx = { params: Promise<{ id: string }> };

// Planı güncelle (limitler, ad, varsayılan/aktif durumu)
export async function PATCH(request: NextRequest, context: Ctx) {
  const { error } = await requireAdminSession();
  if (error) return error;
  const { id } = await context.params;

  const plan = await prisma.apiPlan.findUnique({ where: { id } });
  if (!plan) return NextResponse.json({ error: "Plan bulunamadı.", code: "NOT_FOUND" }, { status: 404 });

  const body = (await request.json().catch(() => ({}))) as PlanInput;
  const parsed = parsePlanInput(body, true);
  if (parsed.data === null) return NextResponse.json({ error: parsed.error, code: "VALIDATION" }, { status: 400 });
  const data = parsed.data;

  const daily = (data.dailyLimit as number | undefined) ?? plan.dailyLimit;
  const monthly = (data.monthlyLimit as number | undefined) ?? plan.monthlyLimit;
  if (daily > monthly) {
    return NextResponse.json({ error: "Günlük limit aylık limitten büyük olamaz.", code: "VALIDATION" }, { status: 400 });
  }
  if (plan.isDefault && (data.isDefault === false || data.isActive === false)) {
    return NextResponse.json(
      { error: "Varsayılan plan pasifleştirilemez; önce başka bir planı varsayılan yapın.", code: "VALIDATION" },
      { status: 400 }
    );
  }
  if (data.isDefault === true && data.isActive === false) {
    return NextResponse.json({ error: "Pasif bir plan varsayılan olamaz.", code: "VALIDATION" }, { status: 400 });
  }
  if (typeof data.slug === "string" && data.slug !== plan.slug) {
    const exists = await prisma.apiPlan.findUnique({ where: { slug: data.slug } });
    if (exists) return NextResponse.json({ error: "Bu kısa ada sahip bir plan zaten var.", code: "CONFLICT" }, { status: 409 });
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (data.isDefault === true) await tx.apiPlan.updateMany({ where: { id: { not: id } }, data: { isDefault: false } });
    if (data.isDefault === true && !plan.isActive) data.isActive = true;
    return tx.apiPlan.update({ where: { id }, data });
  });
  return NextResponse.json({ plan: updated });
}

// Planı sil (yalnızca atanmış kullanıcısı yoksa ve varsayılan değilse)
export async function DELETE(_request: NextRequest, context: Ctx) {
  const { error } = await requireAdminSession();
  if (error) return error;
  const { id } = await context.params;

  const plan = await prisma.apiPlan.findUnique({ where: { id }, include: { _count: { select: { users: true } } } });
  if (!plan) return NextResponse.json({ error: "Plan bulunamadı.", code: "NOT_FOUND" }, { status: 404 });
  if (plan.isDefault) {
    return NextResponse.json({ error: "Varsayılan plan silinemez.", code: "VALIDATION" }, { status: 400 });
  }
  if (plan._count.users > 0) {
    return NextResponse.json(
      { error: `Bu plana atanmış ${plan._count.users} kullanıcı var. Önce onları başka bir plana taşıyın veya planı pasifleştirin.`, code: "CONFLICT" },
      { status: 409 }
    );
  }
  await prisma.apiPlan.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
