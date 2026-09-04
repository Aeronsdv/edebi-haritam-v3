import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, verifyUserSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ClubAdmissionMode } from "@prisma/client";
import { createNotificationsForUsers, notifyClubMembers } from "@/lib/notifications";
import { CLUB_DESCRIPTION_MAX_LENGTH, CLUB_NAME_MAX_LENGTH } from "@/lib/club-limits";
import { logActivity } from "@/lib/activity-logger";

// Kulüp detaylarını getir (yönetim için)
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const clubId = searchParams.get("clubId");

    if (!clubId) {
      return NextResponse.json({ error: "Kulüp ID gerekli." }, { status: 400 });
    }

    const club = await prisma.club.findUnique({
      where: { id: clubId },
      include: {
        owner: { select: { id: true, name: true, image: true, email: true } },
        vicePresident: { select: { id: true, name: true, image: true, email: true } },
        members: {
          include: {
            user: { select: { id: true, name: true, image: true, email: true } },
          },
          orderBy: { joinedAt: "asc" },
        },
        _count: { select: { members: true } },
      },
    });

    if (!club) {
      return NextResponse.json({ error: "Kulüp bulunamadı." }, { status: 404 });
    }

    // Yetki kontrolü
    const userId = session.user.id;
    const isOwner = club.ownerId === userId;
    const isVP = club.vicePresidentId === userId;
    const isModerator = club.members.some((m) => m.userId === userId && m.role === "MODERATOR");

    if (!isOwner && !isVP && !isModerator) {
      return NextResponse.json({ error: "Bu kulübü yönetme yetkiniz yok." }, { status: 403 });
    }

    // Bekleyen katılma istekleri
    let joinRequests: any[] = [];
    try {
      joinRequests = await (prisma as any).clubJoinRequest.findMany({
        where: { clubId, status: "PENDING" },
        include: {
          user: { select: { id: true, name: true, image: true, email: true } },
        },
        orderBy: { createdAt: "asc" },
      });
    } catch {
      // Model not generated yet
    }

    return NextResponse.json({
      club: {
        ...club,
        points: club.points,
      },
      joinRequests,
    });
  } catch (error) {
    console.error("Club manage GET error:", error);
    return NextResponse.json({ error: "Bir hata oluştu." }, { status: 500 });
  }
}

// Kulüp bilgilerini güncelle
export async function PUT(req: NextRequest) {
  try {
    const { session, error, status } = await verifyUserSession();
    if (error || !session?.user?.id) {
      return NextResponse.json({ error: error || "Giriş yapmalısınız." }, { status: status || 401 });
    }

    const body = await req.json();
    const { clubId, name, description, rules, capacity, privacy, logo, cover, category } = body;
    const trimmedName = typeof name === "string" ? name.trim() : undefined;
    const trimmedDescription = typeof description === "string" ? description.trim() : undefined;

    if (!clubId) {
      return NextResponse.json({ error: "Kulüp ID gerekli." }, { status: 400 });
    }

    if (trimmedName !== undefined && !trimmedName) {
      return NextResponse.json({ error: "Kulüp adı boş bırakılamaz." }, { status: 400 });
    }

    if (trimmedName && trimmedName.length > CLUB_NAME_MAX_LENGTH) {
      return NextResponse.json({ error: `Kulüp adı en fazla ${CLUB_NAME_MAX_LENGTH} karakter olabilir.` }, { status: 400 });
    }

    if (trimmedDescription !== undefined && trimmedDescription.length > CLUB_DESCRIPTION_MAX_LENGTH) {
      return NextResponse.json({ error: `Açıklama en fazla ${CLUB_DESCRIPTION_MAX_LENGTH} karakter olabilir.` }, { status: 400 });
    }

    const club = await prisma.club.findUnique({
      where: { id: clubId },
      select: { name: true, ownerId: true, vicePresidentId: true },
    });

    if (!club) {
      return NextResponse.json({ error: "Kulüp bulunamadı." }, { status: 404 });
    }

    const userId = session.user.id;
    const isOwner = club.ownerId === userId;
    const isVP = club.vicePresidentId === userId;
    const membership = await prisma.clubMember.findUnique({
      where: { clubId_userId: { clubId, userId } },
      select: { role: true },
    });
    const isModerator = membership?.role === "MODERATOR";

    if (!isOwner && !isVP && !isModerator) {
      return NextResponse.json({ error: "Yetkiniz yok." }, { status: 403 });
    }

    let derivedAdmissionMode: ClubAdmissionMode | undefined = undefined;
    let normalizedPrivacy = privacy;

    if (privacy) {
      if (privacy === "acik") derivedAdmissionMode = "DIRECT_JOIN";
      else if (privacy === "onayli") derivedAdmissionMode = "APPLICATION";
      else if (privacy === "davetli") derivedAdmissionMode = "INVITATION_ONLY";
      else if (privacy === "kapali") derivedAdmissionMode = "CLOSED";
    } else if (body.admissionMode) {
      derivedAdmissionMode = body.admissionMode as ClubAdmissionMode;
      if (derivedAdmissionMode === "DIRECT_JOIN") normalizedPrivacy = "acik";
      else if (derivedAdmissionMode === "APPLICATION") normalizedPrivacy = "onayli";
      else if (derivedAdmissionMode === "INVITATION_ONLY") normalizedPrivacy = "davetli";
      else if (derivedAdmissionMode === "CLOSED") normalizedPrivacy = "kapali";
    }

    const updated = await prisma.club.update({
      where: { id: clubId },
      data: {
        ...(trimmedName !== undefined && { name: trimmedName }),
        ...(trimmedDescription !== undefined && { description: trimmedDescription }),
        ...(rules !== undefined && { rules: rules?.trim() || null }),
        ...(capacity !== undefined && { capacity: parseInt(capacity) || 50 }),
        ...(normalizedPrivacy && { privacy: normalizedPrivacy }),
        ...(derivedAdmissionMode && { admissionMode: derivedAdmissionMode }),
        ...(logo !== undefined && { logo }),
        ...(cover !== undefined && { cover }),
        ...(category !== undefined && { category: category?.trim() || null }),
      },
    });

    return NextResponse.json({ success: true, club: updated });
  } catch (error) {
    console.error("Club manage PUT error:", error);
    return NextResponse.json({ error: "Güncelleme sırasında bir hata oluştu." }, { status: 500 });
  }
}

// Üye yönetimi (rol değiştir, çıkar, vb.)
export async function POST(req: NextRequest) {
  try {
    const { session, error, status } = await verifyUserSession();
    if (error || !session?.user?.id) {
      return NextResponse.json({ error: error || "Giriş yapmalısınız." }, { status: status || 401 });
    }

    const body = await req.json();
    const { action, clubId, memberId, targetUserId, role, requestId, reviewNotes } = body;

    if (!clubId) {
      return NextResponse.json({ error: "Kulüp ID gerekli." }, { status: 400 });
    }

    const club = await prisma.club.findUnique({
      where: { id: clubId },
      select: { name: true, ownerId: true, vicePresidentId: true },
    });

    if (!club) {
      return NextResponse.json({ error: "Kulüp bulunamadı." }, { status: 404 });
    }

    const userId = session.user.id;
    const isOwner = club.ownerId === userId;
    const isVP = club.vicePresidentId === userId;
    const userMembership = await prisma.clubMember.findUnique({
      where: { clubId_userId: { clubId, userId } },
      select: { role: true },
    });
    const isModerator = userMembership?.role === "MODERATOR";

    if (!isOwner && !isVP && !isModerator) {
      return NextResponse.json({ error: "Yetkiniz yok." }, { status: 403 });
    }

    switch (action) {
      case "CHANGE_ROLE": {
        if (!isOwner && !isVP) {
          return NextResponse.json({ error: "Rol değiştirme yetkisi yalnızca başkan ve başkan yardımcısına aittir." }, { status: 403 });
        }
        if (!memberId || !role) {
          return NextResponse.json({ error: "Eksik bilgi." }, { status: 400 });
        }
        const member = await prisma.clubMember.findUnique({
          where: { id: memberId },
          select: { userId: true },
        });
        await prisma.clubMember.update({
          where: { id: memberId },
          data: { role },
        });
        if (member?.userId) {
          await createNotificationsForUsers({
            userIds: [member.userId],
            title: `${club.name} rolün güncellendi`,
            message: `Kulüp rolün ${role} olarak güncellendi.`,
            url: `/topluluk/kuluplerim/${clubId}`
          });
        }
        return NextResponse.json({ success: true, message: "Rol güncellendi." });
      }

      case "REMOVE_MEMBER": {
        if (!memberId) {
          return NextResponse.json({ error: "Üye ID gerekli." }, { status: 400 });
        }
        const member = await prisma.clubMember.findUnique({
          where: { id: memberId },
          select: { userId: true, role: true },
        });
        if (
          isModerator &&
          (member?.role === "PRESIDENT" ||
            member?.role === "VICE_PRESIDENT" ||
            member?.role === "MODERATOR" ||
            member?.userId === club.ownerId ||
            member?.userId === club.vicePresidentId)
        ) {
          return NextResponse.json({ error: "Moderatörler diğer yöneticileri kulüpten çıkaramaz." }, { status: 403 });
        }
        await prisma.$transaction([
          prisma.clubMember.delete({ where: { id: memberId } }),
          ...(member?.userId === club.vicePresidentId
            ? [
              prisma.club.update({
                where: { id: clubId },
                data: { vicePresidentId: null },
              }),
            ]
            : []),
          ...(member?.userId
            ? [
              (prisma as any).clubJoinRequest.deleteMany({
                where: { clubId, userId: member.userId },
              }),
            ]
            : []),
        ]);
        if (member?.userId) {
          await createNotificationsForUsers({
            userIds: [member.userId],
            title: `${club.name} kulübünden çıkarıldın`,
            message: "Kulüp yönetimi üyeliğini sonlandırdı.",
            url: `/topluluk/kuluplerim/${clubId}`
          });
          try {
            const { decrementDailyTask } = await import("@/lib/daily-tasks");
            await decrementDailyTask(member.userId, "JOIN_CLUB");
          } catch (taskErr) {
            console.error("Daily task decrement error for JOIN_CLUB:", taskErr);
          }
        }
        return NextResponse.json({ success: true, message: "Üye çıkarıldı." });
      }

      case "SET_VICE_PRESIDENT": {
        if (!isOwner) {
          return NextResponse.json({ error: "Sadece başkan bu işlemi yapabilir." }, { status: 403 });
        }
        if (!targetUserId) {
          return NextResponse.json({ error: "Hedef kullanıcı gerekli." }, { status: 400 });
        }
        await prisma.club.update({
          where: { id: clubId },
          data: { vicePresidentId: targetUserId },
        });
        // Üye rolünü de güncelle
        await prisma.clubMember.updateMany({
          where: { clubId, userId: targetUserId },
          data: { role: "VICE_PRESIDENT" },
        });
        await createNotificationsForUsers({
          userIds: [targetUserId],
          title: `${club.name} başkan yardımcısı oldun`,
          message: "Kulüp başkanı seni başkan yardımcısı olarak atadı.",
          url: `/topluluk/kuluplerim/yonet/${clubId}`
        });
        return NextResponse.json({ success: true, message: "Başkan yardımcısı atandı." });
      }

      case "REMOVE_VICE_PRESIDENT": {
        if (!isOwner) {
          return NextResponse.json({ error: "Sadece başkan bu işlemi yapabilir." }, { status: 403 });
        }
        const vpId = club.vicePresidentId;
        await prisma.club.update({
          where: { id: clubId },
          data: { vicePresidentId: null },
        });
        if (vpId) {
          await prisma.clubMember.updateMany({
            where: { clubId, userId: vpId },
            data: { role: "MEMBER" },
          });
          await createNotificationsForUsers({
            userIds: [vpId],
            title: `${club.name} rolün güncellendi`,
            message: "Başkan yardımcısı rolün kaldırıldı.",
            url: `/topluluk/kuluplerim/${clubId}`
          });
        }
        return NextResponse.json({ success: true, message: "Başkan yardımcısı kaldırıldı." });
      }

      case "APPROVE_REQUEST": {
        if (!requestId) {
          return NextResponse.json({ error: "Başvuru ID gerekli." }, { status: 400 });
        }
        try {
          const joinReq = await (prisma as any).clubJoinRequest.findUnique({ where: { id: requestId } });
          if (!joinReq || joinReq.clubId !== clubId) {
            return NextResponse.json({ error: "Başvuru bulunamadı." }, { status: 404 });
          }
          // Başvuruyu onayla
          await (prisma as any).clubJoinRequest.update({
            where: { id: requestId },
            data: { status: "APPROVED", reviewedBy: userId, reviewedAt: new Date(), reviewNotes: reviewNotes || null },
          });
          // Üye olarak ekle
          await prisma.clubMember.create({
            data: { clubId, userId: joinReq.userId, role: "MEMBER" },
          });
          await createNotificationsForUsers({
            userIds: [joinReq.userId],
            title: `${club.name} başvurun onaylandı`,
            message: "Artık kulübün bir üyesisin.",
            url: `/topluluk/kuluplerim/${clubId}`
          });
          // Fetch target user for log context
          const targetUser = await prisma.user.findUnique({
            where: { id: joinReq.userId },
            select: { name: true },
          });

          // Daily task progress & achievement tracking for approved member
          try {
            const { progressDailyTask } = await import("@/lib/daily-tasks");
            await progressDailyTask(joinReq.userId, "JOIN_CLUB");
          } catch (taskErr) {
            console.error("Daily task error for JOIN_CLUB on approve:", taskErr);
          }

          try {
            const { AchievementManager } = await import("@/lib/achievements/manager");
            await AchievementManager.trackEvent(joinReq.userId, 'JOIN_CLUB');
          } catch (achErr) {
            console.error("Achievement error for JOIN_CLUB on approve:", achErr);
          }

          // Log the activity
          await logActivity({
            userId,
            action: "USER_CLUB_REQUEST_APPROVE",
            entityType: "CLUB",
            entityId: clubId,
            entityName: `${club.name} (Üye: ${targetUser?.name || 'Bilinmeyen'})`,
          });

          return NextResponse.json({ success: true, message: "Başvuru onaylandı ve üye eklendi." });
        } catch (e) {
          console.error("Approve request error:", e);
          return NextResponse.json({ error: "Başvuru onaylanırken hata oluştu." }, { status: 500 });
        }
      }

      case "REJECT_REQUEST": {
        if (!requestId) {
          return NextResponse.json({ error: "Başvuru ID gerekli." }, { status: 400 });
        }
        try {
          const joinReq = await (prisma as any).clubJoinRequest.update({
            where: { id: requestId },
            data: { status: "REJECTED", reviewedBy: userId, reviewedAt: new Date(), reviewNotes: reviewNotes || null },
          });
          if (joinReq?.userId && joinReq.clubId === clubId) {
            await createNotificationsForUsers({
              userIds: [joinReq.userId],
              title: `${club.name} başvurun reddedildi`,
              message: reviewNotes?.trim() || "Kulüp yönetimi başvurunu reddetti.",
              url: "/topluluk/basvurularim"
            });
          }
          // Fetch target user for log context
          const targetUser = await prisma.user.findUnique({
            where: { id: joinReq.userId },
            select: { name: true },
          });

          // Log the activity
          await logActivity({
            userId,
            action: "USER_CLUB_REQUEST_REJECT",
            entityType: "CLUB",
            entityId: clubId,
            entityName: `${club.name} (Üye: ${targetUser?.name || 'Bilinmeyen'})`,
          });

          return NextResponse.json({ success: true, message: "Başvuru reddedildi." });
        } catch (e) {
          console.error("Reject request error:", e);
          return NextResponse.json({ error: "Başvuru reddedilirken hata oluştu." }, { status: 500 });
        }
      }

      case "DELETE_CLUB": {
        if (!isOwner) {
          return NextResponse.json({ error: "Sadece başkan kulübü silebilir." }, { status: 403 });
        }
        await notifyClubMembers({
          clubId,
          excludeUserIds: [userId],
          title: `${club.name} kapatıldı`,
          message: "Üyesi olduğun kulüp yönetim tarafından kapatıldı.",
          url: "/topluluk/kuluplerim"
        });
        await prisma.club.update({
          where: { id: clubId },
          data: { isActive: false },
        });
        return NextResponse.json({ success: true, message: "Kulüp silindi." });
      }

      default:
        return NextResponse.json({ error: "Geçersiz işlem." }, { status: 400 });
    }
  } catch (error) {
    console.error("Club manage POST error:", error);
    return NextResponse.json({ error: "İşlem sırasında bir hata oluştu." }, { status: 500 });
  }
}
