import { prisma } from "@/lib/prisma";
import { ClubAdmissionMode } from "@prisma/client";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import Link from "next/link";
import { ShieldCheck, MessageSquareText, CheckCircle2, ExternalLink, CalendarDays, Users } from "lucide-react";
import { Pill } from "@/components/admin/list-kit";
import ClubRequestReviewForm from "./ClubRequestReviewForm";
import { logActivity } from "@/lib/activity-logger";

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ı/g, "i")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim();
}

async function reviewClubRequest(formData: FormData) {
  'use server'
  
  const id = formData.get('id') as string;
  const status = formData.get('status') as 'APPROVED' | 'REJECTED';
  const reviewNotes = formData.get('reviewNotes') as string;

  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return;

  const adminUser = await prisma.user.findUnique({
    where: { email: session.user.email }
  });
  if (!adminUser?.isAdmin) return;

  const request = await prisma.clubRequest.findUnique({
    where: { id },
    include: { user: true }
  });

  if (!request) return;

  if (status === 'APPROVED') {
    // Generate unique slug
    let baseSlug = generateSlug(request.name);
    let slug = baseSlug;
    let counter = 1;
    while (await prisma.club.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    // Create the club
    let initialAdmissionMode: ClubAdmissionMode = "DIRECT_JOIN";
    if (request.privacy === "onayli") initialAdmissionMode = "APPLICATION";
    else if (request.privacy === "davetli") initialAdmissionMode = "INVITATION_ONLY";
    else if (request.privacy === "kapali") initialAdmissionMode = "CLOSED";

    const club = await prisma.club.create({
      data: {
        name: request.name,
        slug,
        description: request.description,
        logo: request.logo,
        category: request.category,
        rules: request.rules,
        capacity: request.capacity ? parseInt(request.capacity) || 50 : 50,
        privacy: request.privacy,
        admissionMode: initialAdmissionMode,
        ownerId: request.userId,
      }
    });

    // Add the requester as president
    await prisma.clubMember.create({
      data: {
        clubId: club.id,
        userId: request.userId,
        role: 'PRESIDENT',
      }
    });

    // Log the activity
    await logActivity({
      userId: adminUser.id,
      action: "ADMIN_CLUB_ADD",
      entityType: "CLUB",
      entityId: club.id,
      entityName: club.name,
      metadata: { slug },
    });

    // Update the request with club link
    await prisma.clubRequest.update({
      where: { id },
      data: {
        status: 'APPROVED',
        reviewNotes,
        reviewedBy: adminUser.id,
        reviewedAt: new Date(),
        clubId: club.id,
      }
    });

    // Notify user
    await prisma.notification.create({
      data: {
        userId: request.userId,
        type: 'ADMIN',
        title: 'Kulüp talebiniz onaylandı! 🎉',
        message: `"${request.name}" kulübünüz başarıyla oluşturuldu. Artık kulübünüzü yönetebilirsiniz.`,
        url: `/topluluk/kuluplerim/${slug}`,
      }
    });

    // Daily task & achievement tracking for club owner
    try {
      const { progressDailyTask } = await import("@/lib/daily-tasks");
      await progressDailyTask(request.userId, "JOIN_CLUB");
    } catch (taskErr) {
      console.error("Daily task error for approved club owner:", taskErr);
    }

    try {
      const { AchievementManager } = await import("@/lib/achievements/manager");
      await AchievementManager.trackEvent(request.userId, 'CREATE_CLUB');
      await AchievementManager.trackEvent(request.userId, 'JOIN_CLUB');
    } catch (achErr) {
      console.error("Achievement error for approved club owner:", achErr);
    }

  } else {
    // Rejected
    await prisma.clubRequest.update({
      where: { id },
      data: {
        status: 'REJECTED',
        reviewNotes,
        reviewedBy: adminUser.id,
        reviewedAt: new Date(),
      }
    });

    // Notify user
    await prisma.notification.create({
      data: {
        userId: request.userId,
        type: 'ADMIN',
        title: 'Kulüp talebiniz reddedildi',
        message: reviewNotes
          ? `"${request.name}" kulüp talebiniz reddedildi. Sebep: ${reviewNotes}`
          : `"${request.name}" kulüp talebiniz reddedildi.`,
        url: `/topluluk/basvurularim`,
      }
    });
  }

  revalidatePath('/admin/manage/edits/clubs');
  revalidatePath('/admin');
}

async function ClubRequestReviewPage({ 
  params 
}: { 
  params: Promise<{ id: string }> 
}) {
  const { id } = await params;
  
  const request = await prisma.clubRequest.findUnique({
    where: { id },
    include: {
      user: true,
      club: true,
    },
  });

  if (!request) {
    notFound();
  }

  const statusLabel = request.status === "PENDING" ? "Beklemede" : request.status === "APPROVED" ? "Onaylandı" : "Reddedildi";
  const privacyLabels: Record<string, string> = {
    acik: "Açık",
    kapali: "Kapalı",
    davetli: "Davetli",
  };

  const categoryLabels: Record<string, string> = {
    siir: "Şiir",
    roman: "Roman",
    hikaye: "Hikaye",
    deneme: "Deneme",
    elestiri: "Eleştiri",
    genel: "Genel Edebiyat",
    ceviri: "Çeviri",
    diger: "Diğer",
  };

  const fmtDate = (d: Date) => new Date(d).toLocaleDateString("tr-TR", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" });
  const tone = request.status === "PENDING" ? "warn" : request.status === "APPROVED" ? "good" : "bad";

  return (
    <div className="space-y-6">
      {/* Başlık */}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-[22px] bg-black/[0.04] dark:bg-white/[0.06]">
          {request.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={request.logo} alt={request.name} className="size-full object-cover" />
          ) : (
            <ShieldCheck className="size-9 text-neutral-400" strokeWidth={1.5} />
          )}
        </div>
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-neutral-500">Kulüp başvurusu</p>
          <h1 className="text-3xl font-semibold tracking-[-0.035em] sm:text-[34px]">{request.name}</h1>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Pill tone={tone}>{statusLabel}</Pill>
            {request.category && <Pill>{categoryLabels[request.category] || request.category}</Pill>}
            <Pill>{privacyLabels[request.privacy] || request.privacy}</Pill>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <section className="rounded-[22px] border border-black/[0.06] bg-white p-6 dark:border-white/[0.07] dark:bg-white/[0.03]">
            <h2 className="mb-2 text-[15px] font-semibold">Açıklama</h2>
            <p className="whitespace-pre-wrap text-[14.5px] leading-relaxed text-neutral-700 dark:text-neutral-300">{request.description}</p>
            <h2 className="mb-2 mt-6 text-[15px] font-semibold">Kurallar</h2>
            <p className="whitespace-pre-wrap text-[14.5px] leading-relaxed text-neutral-700 dark:text-neutral-300">
              {request.rules || <span className="text-neutral-400">Kural belirtilmemiş.</span>}
            </p>
          </section>

          {request.status === 'PENDING' && (
            <ClubRequestReviewForm requestId={request.id} clubName={request.name} reviewAction={reviewClubRequest} />
          )}

          {request.reviewNotes && (
            <section className="rounded-[22px] bg-black/[0.03] p-5 dark:bg-white/[0.04]">
              <h2 className="mb-1 flex items-center gap-2 text-[13px] font-medium text-neutral-500"><MessageSquareText className="size-4" /> Yönetici notu</h2>
              <p className="whitespace-pre-wrap text-[14.5px]">{request.reviewNotes}</p>
            </section>
          )}

          {request.status === 'APPROVED' && request.club && (
            <Link href={`/topluluk/kulupler/${request.club.id}`} target="_blank" className="flex items-center gap-3 rounded-[22px] bg-[#30d158]/10 p-5 transition-colors hover:bg-[#30d158]/15">
              <CheckCircle2 className="size-6 text-[#1f8f47] dark:text-[#4cc98f]" />
              <div className="flex-1">
                <p className="font-semibold">Kulüp oluşturuldu</p>
                <p className="text-[13px] text-neutral-500">&quot;{request.club.name}&quot; aktif. Kulüp sayfasını açmak için dokunun.</p>
              </div>
              <ExternalLink className="size-4 text-neutral-400" />
            </Link>
          )}
        </div>

        <aside className="h-fit divide-y divide-black/[0.05] rounded-[22px] border border-black/[0.06] bg-white dark:divide-white/[0.06] dark:border-white/[0.07] dark:bg-white/[0.03]">
          <Link href={`/admin/manage/users/${request.user.id}`} className="flex items-center gap-3 p-4 transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
            <span className="flex size-10 items-center justify-center overflow-hidden rounded-full bg-black/[0.05] text-[15px] font-semibold dark:bg-white/[0.08]">
              {request.user.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={request.user.image} alt="" className="size-full object-cover" />
              ) : (
                (request.user.name || "?").charAt(0)
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] text-neutral-500">Talep eden</p>
              <p className="truncate text-[14.5px] font-medium">{request.user.name || "Bilinmeyen"}</p>
            </div>
          </Link>
          {[
            { icon: CalendarDays, label: "Talep tarihi", value: fmtDate(request.createdAt) },
            request.capacity ? { icon: Users, label: "Kapasite", value: `${request.capacity} kişi` } : null,
            request.reviewedAt ? { icon: CheckCircle2, label: "İnceleme tarihi", value: fmtDate(request.reviewedAt) } : null,
          ]
            .filter(Boolean)
            .map((row) => {
              const r = row as { icon: typeof Users; label: string; value: string };
              return (
                <div key={r.label} className="flex items-center gap-3 p-4">
                  <r.icon className="size-[18px] text-neutral-400" />
                  <div>
                    <p className="text-[12px] text-neutral-500">{r.label}</p>
                    <p className="text-[14px]">{r.value}</p>
                  </div>
                </div>
              );
            })}
        </aside>
      </div>
    </div>
  );
}

export default ClubRequestReviewPage;
