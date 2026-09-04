import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { awardClubPointsTx, cancelClubPointsTx } from "@/lib/club-points";
import { ClubPointSource } from "@prisma/client";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { id } = await params;
    const { searchParams } = new URL(req.url);

    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "20", 10);
    const source = searchParams.get("source") as ClubPointSource | null;
    const targetUserId = searchParams.get("userId");
    const search = searchParams.get("search")?.trim();

    // Verify membership or manager
    const club = await prisma.club.findUnique({
      where: { id },
      select: { id: true, ownerId: true, vicePresidentId: true, isActive: true }
    });

    if (!club || !club.isActive) {
      return NextResponse.json({ error: "Kulüp bulunamadı." }, { status: 404 });
    }

    const membership = await prisma.clubMember.findUnique({
      where: { clubId_userId: { clubId: id, userId: session.user.id } }
    });

    const isManager =
      club.ownerId === session.user.id ||
      club.vicePresidentId === session.user.id ||
      membership?.role === "MODERATOR";
    if (!isManager && !membership) {
      return NextResponse.json({ error: "Bu kulübün puan geçmişini görme yetkiniz yok." }, { status: 403 });
    }

    const where: any = {
      clubId: id
    };

    if (source) {
      where.source = source;
    }

    if (targetUserId) {
      where.userId = targetUserId;
    }

    if (search) {
      where.OR = [
        { reason: { contains: search } },
        { user: { name: { contains: search } } }
      ];
    }

    const total = await prisma.clubPointLedger.count({ where });
    const entries = await prisma.clubPointLedger.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        user: {
          select: { id: true, name: true, image: true }
        }
      }
    });

    return NextResponse.json({
      entries,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      isManager
    });
  } catch (error) {
    console.error("Club ledger GET error:", error);
    return NextResponse.json({ error: "Puan kayıtları yüklenirken hata oluştu." }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }
    const currentUserId = session.user.id;

    const { id } = await params;
    const body = await req.json();
    const { userId, points, reason } = body;

    if (typeof points !== "number" || !Number.isFinite(points) || points === 0) {
      return NextResponse.json({ error: "Geçerli bir puan miktarı giriniz." }, { status: 400 });
    }

    if (!reason || typeof reason !== "string" || !reason.trim()) {
      return NextResponse.json({ error: "Puan ekleme/çıkarma gerekçesi zorunludur." }, { status: 400 });
    }

    const club = await prisma.club.findUnique({
      where: { id },
      select: { id: true, ownerId: true, vicePresidentId: true }
    });

    if (!club) {
      return NextResponse.json({ error: "Kulüp bulunamadı." }, { status: 404 });
    }

    const membership = await prisma.clubMember.findUnique({
      where: { clubId_userId: { clubId: id, userId: currentUserId } },
      select: { role: true },
    });

    const isManager =
      club.ownerId === currentUserId ||
      club.vicePresidentId === currentUserId ||
      membership?.role === "MODERATOR";
    if (!isManager) {
      return NextResponse.json({ error: "Manuel puan ayarlama yetkiniz yok." }, { status: 403 });
    }

    if (userId) {
      const targetMembership = await prisma.clubMember.findUnique({
        where: { clubId_userId: { clubId: id, userId } },
        select: { id: true }
      });
      if (!targetMembership) {
        return NextResponse.json({ error: "Puan verilecek kullanıcı bu kulübün üyesi değil." }, { status: 400 });
      }
    }

    const ledger = await prisma.$transaction(async (tx) => {
      return await awardClubPointsTx(tx, {
        clubId: id,
        userId: userId || null,
        points,
        source: ClubPointSource.MANUAL_ADJUSTMENT,
        reason: reason.trim(),
        sourceKey: `manual_${id}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        metadata: { adjustedBy: currentUserId }
      });
    });

    return NextResponse.json({ success: true, ledger });
  } catch (error) {
    console.error("Club ledger POST error:", error);
    return NextResponse.json({ error: "Puan işlemi gerçekleştirilemedi." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }
    const currentUserId = session.user.id;

    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const ledgerId = searchParams.get("ledgerId");
    const cancelReason = searchParams.get("reason") || "Yönetici tarafından iptal edildi";

    if (!ledgerId) {
      return NextResponse.json({ error: "Kayıt ID gerekli." }, { status: 400 });
    }

    const club = await prisma.club.findUnique({
      where: { id },
      select: { id: true, ownerId: true, vicePresidentId: true }
    });

    if (!club) {
      return NextResponse.json({ error: "Kulüp bulunamadı." }, { status: 404 });
    }

    const membership = await prisma.clubMember.findUnique({
      where: { clubId_userId: { clubId: id, userId: currentUserId } },
      select: { role: true },
    });

    const isManager =
      club.ownerId === currentUserId ||
      club.vicePresidentId === currentUserId ||
      membership?.role === "MODERATOR";
    if (!isManager) {
      return NextResponse.json({ error: "Puan hareketini iptal etme yetkiniz yok." }, { status: 403 });
    }

    const ledgerEntry = await prisma.clubPointLedger.findFirst({
      where: { id: ledgerId, clubId: id },
      select: { id: true }
    });
    if (!ledgerEntry) {
      return NextResponse.json({ error: "Puan hareketi bulunamadı." }, { status: 404 });
    }

    const cancelled = await prisma.$transaction(async (tx) => {
      return await cancelClubPointsTx(tx, ledgerEntry.id, cancelReason);
    });

    return NextResponse.json({ success: true, cancelled });
  } catch (error) {
    console.error("Club ledger DELETE error:", error);
    return NextResponse.json({ error: "Puan hareketi iptal edilemedi." }, { status: 500 });
  }
}
