import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ClubAdmissionMode } from "@prisma/client";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;
    const { id } = await params;

    const club = await prisma.club.findFirst({
      where: {
        OR: [
          { id },
          { slug: id }
        ]
      },
      include: {
        questions: {
          orderBy: { order: "asc" }
        },
        _count: {
          select: { members: true }
        }
      }
    });

    if (!club || !club.isActive) {
      return NextResponse.json({ error: "Kulüp bulunamadı." }, { status: 404 });
    }

    let parsedCriteria = {
      minAccountAgeDays: 0,
      minUserPoints: 0,
      requireVerifiedProfile: false,
      requireCompleteProfile: false
    };

    if (club.admissionCriteria) {
      try {
        parsedCriteria = { ...parsedCriteria, ...JSON.parse(club.admissionCriteria) };
      } catch {}
    }

    let userCheck = null;
    let alreadyMember = false;
    let existingApplication = null;

    if (userId) {
      const member = await prisma.clubMember.findUnique({
        where: { clubId_userId: { clubId: club.id, userId } }
      });
      alreadyMember = !!member;

      const app = await prisma.clubJoinRequest.findFirst({
        where: { clubId: club.id, userId, status: "PENDING" },
        include: { answers: true }
      });
      existingApplication = app;

      // Check criteria against user
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { userStats: true }
      });

      if (user) {
        const accountAgeDays = Math.floor((Date.now() - new Date(user.createdAt).getTime()) / (1000 * 60 * 60 * 24));
        const userScore = user.userStats?.[0]?.score || 0;
        const isVerified = user.verified;
        const isComplete = !!(user.name && user.image && user.bio);

        const meetsAccountAge = accountAgeDays >= (parsedCriteria.minAccountAgeDays || 0);
        const meetsUserPoints = userScore >= (parsedCriteria.minUserPoints || 0);
        const meetsVerified = !parsedCriteria.requireVerifiedProfile || isVerified;
        const meetsComplete = !parsedCriteria.requireCompleteProfile || isComplete;

        const isEligible = meetsAccountAge && meetsUserPoints && meetsVerified && meetsComplete;

        userCheck = {
          accountAgeDays,
          userScore,
          isVerified,
          isComplete,
          meetsAccountAge,
          meetsUserPoints,
          meetsVerified,
          meetsComplete,
          isEligible
        };
      }
    }

    const isManager = userId ? (club.ownerId === userId || club.vicePresidentId === userId) : false;

    return NextResponse.json({
      club: {
        id: club.id,
        name: club.name,
        slug: club.slug,
        description: club.description,
        rules: club.rules,
        logo: club.logo,
        cover: club.cover,
        capacity: club.capacity,
        memberCount: club._count.members,
        privacy: club.privacy,
        admissionMode: club.admissionMode,
        admissionCriteria: parsedCriteria,
        questions: club.questions
      },
      userCheck,
      alreadyMember,
      existingApplication,
      isManager
    });
  } catch (error) {
    console.error("Admission info GET error:", error);
    return NextResponse.json({ error: "Başvuru bilgileri alınamadı." }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    const { admissionMode, criteria, privacy } = body;

    const club = await prisma.club.findFirst({
      where: {
        OR: [
          { id },
          { slug: id }
        ]
      },
      select: { id: true, ownerId: true, vicePresidentId: true }
    });

    if (!club) {
      return NextResponse.json({ error: "Kulüp bulunamadı." }, { status: 404 });
    }

    const isManager = club.ownerId === session.user.id || club.vicePresidentId === session.user.id;
    if (!isManager) {
      return NextResponse.json({ error: "Bu ayarları değiştirme yetkiniz yok." }, { status: 403 });
    }

    const validModes: ClubAdmissionMode[] = ["DIRECT_JOIN", "APPLICATION", "INVITATION_ONLY", "CLOSED"];
    if (admissionMode && !validModes.includes(admissionMode)) {
      return NextResponse.json({ error: "Geçersiz üye alım modu." }, { status: 400 });
    }

    const validPrivacyModes = ["acik", "onayli", "davetli", "kapali"];
    if (privacy && !validPrivacyModes.includes(privacy)) {
      return NextResponse.json({ error: "Geçersiz kulüp gizlilik modu." }, { status: 400 });
    }

    let normalizedCriteria = criteria;
    if (criteria !== undefined) {
      if (!criteria || typeof criteria !== "object" || Array.isArray(criteria)) {
        return NextResponse.json({ error: "Üyelik kriterleri geçersiz." }, { status: 400 });
      }
      const minAccountAgeDays = Number(criteria.minAccountAgeDays ?? 0);
      const minUserPoints = Number(criteria.minUserPoints ?? 0);
      if (!Number.isInteger(minAccountAgeDays) || minAccountAgeDays < 0 || minAccountAgeDays > 36500 || !Number.isFinite(minUserPoints) || minUserPoints < 0) {
        return NextResponse.json({ error: "Üyelik kriteri değerleri geçersiz." }, { status: 400 });
      }
      normalizedCriteria = {
        minAccountAgeDays,
        minUserPoints,
        requireVerifiedProfile: !!criteria.requireVerifiedProfile,
        requireCompleteProfile: !!criteria.requireCompleteProfile
      };
    }

    let syncedPrivacy: string | undefined = privacy;
    let syncedAdmissionMode: ClubAdmissionMode | undefined = admissionMode;

    if (admissionMode) {
      if (admissionMode === "DIRECT_JOIN") syncedPrivacy = "acik";
      else if (admissionMode === "APPLICATION") syncedPrivacy = "onayli";
      else if (admissionMode === "INVITATION_ONLY") syncedPrivacy = "davetli";
      else if (admissionMode === "CLOSED") syncedPrivacy = "kapali";
    } else if (privacy) {
      if (privacy === "acik") syncedAdmissionMode = "DIRECT_JOIN";
      else if (privacy === "onayli") syncedAdmissionMode = "APPLICATION";
      else if (privacy === "davetli") syncedAdmissionMode = "INVITATION_ONLY";
      else if (privacy === "kapali") syncedAdmissionMode = "CLOSED";
    }

    const updated = await prisma.club.update({
      where: { id: club.id },
      data: {
        ...(syncedAdmissionMode ? { admissionMode: syncedAdmissionMode } : {}),
        ...(syncedPrivacy ? { privacy: syncedPrivacy } : {}),
        ...(criteria !== undefined ? { admissionCriteria: JSON.stringify(normalizedCriteria) } : {})
      }
    });

    return NextResponse.json({ success: true, club: updated });
  } catch (error) {
    console.error("Admission settings PUT error:", error);
    return NextResponse.json({ error: "Ayarlar güncellenemedi." }, { status: 500 });
  }
}
