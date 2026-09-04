import { prisma } from "@/lib/prisma";
import { ClubAdmissionMode } from "@prisma/client";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import BackButton from "@/components/BackButton";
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
  const statusColor = request.status === "PENDING"
    ? "dark:bg-yellow-500/15 bg-yellow-100 dark:text-yellow-400 text-yellow-700"
    : request.status === "APPROVED"
    ? "dark:bg-green-500/15 bg-green-100 dark:text-green-400 text-green-700"
    : "dark:bg-red-500/15 bg-red-100 dark:text-red-400 text-red-700";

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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BackButton />
          <div>
            <h1 className="text-2xl font-bold dark:text-white text-neutral-900">
              Kulüp Talebi İncelemesi
            </h1>
            <p className="dark:text-neutral-400 text-neutral-500 mt-1 text-sm">
              Kulüp oluşturma talebini inceleyin ve onaylayın/reddedin
            </p>
          </div>
        </div>
      </div>

      {/* Club Request Details */}
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left Column - Club Info */}
          <div className="space-y-6">
            <h2 className="text-lg font-semibold dark:text-white text-neutral-900 flex items-center gap-2">
              <svg className="w-5 h-5 dark:text-blue-400 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              Kulüp Bilgileri
            </h2>
            
            {/* Club name & logo */}
            <div className="flex items-start gap-4">
              <div className="w-16 h-16 rounded-2xl dark:bg-white/5 bg-black/5 flex items-center justify-center overflow-hidden flex-shrink-0 border-2 dark:border-white/10 border-black/10">
                {request.logo ? (
                  <img
                    src={request.logo}
                    alt={request.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <svg className="w-8 h-8 dark:text-neutral-500 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" /></svg>
                )}
              </div>
              <div className="flex-1">
                <div className="text-xl font-bold dark:text-white text-neutral-900">{request.name}</div>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${statusColor}`}>
                    {statusLabel}
                  </span>
                  {request.category && (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium dark:bg-violet-500/15 bg-violet-100 dark:text-violet-400 text-violet-700">
                      {categoryLabels[request.category] || request.category}
                    </span>
                  )}
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-400 text-neutral-500">
                    {privacyLabels[request.privacy] || request.privacy}
                  </span>
                </div>
              </div>
            </div>

            {/* Info Grid */}
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl dark:bg-white/5 bg-black/5 flex items-center justify-center flex-shrink-0">
                  <svg className="w-5 h-5 dark:text-neutral-400 text-neutral-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                </div>
                <div>
                  <div className="text-xs dark:text-neutral-500 text-neutral-400">Talep Eden</div>
                  <div className="font-medium dark:text-white text-neutral-900">{request.user.name || 'Bilinmeyen'}</div>
                  <div className="text-xs dark:text-neutral-500 text-neutral-400">{request.user.email}</div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl dark:bg-white/5 bg-black/5 flex items-center justify-center flex-shrink-0">
                  <svg className="w-5 h-5 dark:text-neutral-400 text-neutral-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                </div>
                <div>
                  <div className="text-xs dark:text-neutral-500 text-neutral-400">Talep Tarihi</div>
                  <div className="font-medium dark:text-white text-neutral-900">
                    {new Date(request.createdAt).toLocaleDateString("tr-TR", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                  </div>
                </div>
              </div>

              {request.capacity && (
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl dark:bg-white/5 bg-black/5 flex items-center justify-center flex-shrink-0">
                    <svg className="w-5 h-5 dark:text-neutral-400 text-neutral-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                  </div>
                  <div>
                    <div className="text-xs dark:text-neutral-500 text-neutral-400">Kapasite</div>
                    <div className="font-medium dark:text-white text-neutral-900">{request.capacity} kişi</div>
                  </div>
                </div>
              )}

              {request.reviewedAt && (
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl dark:bg-white/5 bg-black/5 flex items-center justify-center flex-shrink-0">
                    <svg className="w-5 h-5 dark:text-neutral-400 text-neutral-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  </div>
                  <div>
                    <div className="text-xs dark:text-neutral-500 text-neutral-400">İnceleme Tarihi</div>
                    <div className="font-medium dark:text-white text-neutral-900">
                      {new Date(request.reviewedAt).toLocaleDateString("tr-TR", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Description & Rules */}
          <div className="space-y-6">
            {/* Description */}
            <div className="space-y-3">
              <h2 className="text-lg font-semibold dark:text-white text-neutral-900 flex items-center gap-2">
                <svg className="w-5 h-5 dark:text-amber-400 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h7" /></svg>
                Açıklama
              </h2>
              <div className="dark:bg-white/5 bg-black/5 rounded-2xl p-4 min-h-[100px]">
                <p className="whitespace-pre-wrap dark:text-neutral-300 text-neutral-600 text-sm leading-relaxed">
                  {request.description}
                </p>
              </div>
            </div>

            {/* Rules */}
            <div className="space-y-3">
              <h2 className="text-lg font-semibold dark:text-white text-neutral-900 flex items-center gap-2">
                <svg className="w-5 h-5 dark:text-orange-400 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                Kurallar
              </h2>
              <div className="dark:bg-white/5 bg-black/5 rounded-2xl p-4 min-h-[100px]">
                <p className="whitespace-pre-wrap dark:text-neutral-300 text-neutral-600 text-sm leading-relaxed">
                  {request.rules || "Kural belirtilmemiş"}
                </p>
              </div>
            </div>

            {/* Review Notes (if already reviewed) */}
            {request.reviewNotes && (
              <div className="space-y-3">
                <h2 className="text-lg font-semibold dark:text-white text-neutral-900 flex items-center gap-2">
                  <svg className="w-5 h-5 dark:text-purple-400 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" /></svg>
                  Admin Notu
                </h2>
                <div className="dark:bg-purple-500/10 bg-purple-50 border dark:border-purple-500/20 border-purple-200 rounded-2xl p-4">
                  <p className="whitespace-pre-wrap dark:text-purple-300 text-purple-700 text-sm leading-relaxed">
                    {request.reviewNotes}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Review Form - Only show for pending requests */}
      {request.status === 'PENDING' && (
        <ClubRequestReviewForm
          requestId={request.id}
          clubName={request.name}
          reviewAction={reviewClubRequest}
        />
      )}

      {/* Approved Club Link */}
      {request.status === 'APPROVED' && request.club && (
        <div className="dark:bg-green-500/10 bg-green-50 border-2 dark:border-green-500/20 border-green-200 rounded-3xl p-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl dark:bg-green-500/20 bg-green-200 flex items-center justify-center">
              <svg className="w-6 h-6 dark:text-green-400 text-green-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </div>
            <div>
              <div className="font-semibold dark:text-green-300 text-green-800">Kulüp Oluşturuldu</div>
              <div className="text-sm dark:text-green-400 text-green-600">
                &quot;{request.club.name}&quot; kulübü başarıyla oluşturuldu ve aktif.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ClubRequestReviewPage;
