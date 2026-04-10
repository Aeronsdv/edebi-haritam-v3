import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { logActivity } from "@/lib/activity-logger";
import BackButton from "@/components/BackButton";
import ArtistEditReviewForm from "./ArtistEditReviewForm";

async function updateEdit(formData: FormData) {
  'use server'
  
  const id = formData.get('id') as string
  const status = formData.get('status') as 'APPROVED' | 'REJECTED' | 'PENDING'
  const reviewNotes = formData.get('reviewNotes') as string
  const score = parseInt(formData.get('score') as string)
  const name = formData.get('name') as string
  const content_tr = formData.get('content_tr') as string
  const content_en = formData.get('content_en') as string
  const content_edb = formData.get('content_edb') as string
  const content_edb_en = formData.get('content_edb_en') as string
  
  const edit = await prisma.artistEdit.findUnique({
    where: { id },
    include: { user: true }
  })

  if (!edit) return

  await prisma.artistEdit.update({
    where: { id },
    data: {
      status,
      reviewNotes,
      name,
      content_tr,
      content_en,
      content_edb,
      content_edb_en
    }
  })

  // Update user's score
  const pointsToAdd = status === 'APPROVED' ? score : -Math.floor(score / 2)
  await prisma.userStat.upsert({
    where: { id: edit.userId },
    create: {
      id: edit.userId,
      score: pointsToAdd
    },
    update: {
      score: {
        increment: pointsToAdd
      }
    }
  })

  // If approved, update the artist content
  if (status === 'APPROVED') {
    await prisma.artist.update({
      where: { id: edit.artistId },
      data: {
        name,
        content_tr,
        content_en,
        content_edb,
        content_edb_en,
        updatedAt: new Date(),
        lastUpdateUser: { userId: edit.user.id, userName: edit.user.name, userMail: edit.user.email },
      }
    });
  }

  // Send notification to user about their edit
  await prisma.notification.create({
    data: {
      userId: edit.userId,
      type: status === 'APPROVED' ? 'ARTIST_APPROVED' : 'ARTIST_REJECTED',
      title: status === 'APPROVED' ? 'Sanatçı düzenlemeniz onaylandı' : 'Sanatçı düzenlemeniz reddedildi',
      message: status === 'APPROVED' 
        ? `"${name}" için yaptığınız düzenleme onaylandı ve yayına alındı. (✨${pointsToAdd})`
        : `"${name}" için yaptığınız düzenleme reddedildi. Detaylar için tıklayın.`,
      url: `/sanatci/${edit.artistId}`,
    }
  });

  // Activity log
  const session = await getServerSession(authOptions);
  if (session?.user?.email) {
    const adminUser = await prisma.user.findUnique({
      where: { email: session.user.email }
    });
    if (adminUser) {
      await logActivity({
        userId: adminUser.id,
        action: status === 'APPROVED' ? 'ADMIN_ARTIST_EDIT_APPROVE' : 'ADMIN_ARTIST_EDIT_REJECT',
        entityType: 'ARTIST',
        entityId: edit.artistId,
        entityName: name,
        isAdmin: true,
        metadata: {
          editId: id,
          editUserId: edit.userId,
          editUserName: edit.user?.name,
          status,
          reviewNotes,
          pointsAdded: pointsToAdd
        }
      });
    }
  }

  revalidatePath('/admin/manage/edits/artist')
}

async function ArtistEditReviewPage({ 
  params 
}: { 
  params: Promise<{ id: string }> 
}) {
  const { id } = await params;
  
  const edit = await prisma.artistEdit.findUnique({
    where: { id },
    include: {
      artist: true,
      user: true,
    },
  });

  if (!edit) {
    notFound();
  }

  const statusLabel = edit.status === "PENDING" ? "Beklemede" : edit.status === "APPROVED" ? "Onaylandı" : "Reddedildi";
  const statusColor = edit.status === "PENDING"
    ? "dark:bg-yellow-500/15 bg-yellow-100 dark:text-yellow-400 text-yellow-700"
    : edit.status === "APPROVED"
    ? "dark:bg-green-500/15 bg-green-100 dark:text-green-400 text-green-700"
    : "dark:bg-red-500/15 bg-red-100 dark:text-red-400 text-red-700";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BackButton />
          <div>
            <h1 className="text-2xl font-bold dark:text-white text-neutral-900">
              Sanatçı Düzenleme İncelemesi
            </h1>
            <p className="dark:text-neutral-400 text-neutral-500 mt-1 text-sm">
              Düzenleme talebini inceleyin, düzenleyin ve onaylayın/reddedin
            </p>
          </div>
        </div>
      </div>

      {/* Info Cards */}
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Edit Info */}
          <div className="space-y-4">
            <h2 className="text-lg font-semibold dark:text-white text-neutral-900 flex items-center gap-2">
              <svg className="w-5 h-5 dark:text-blue-400 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              Düzenleme Bilgileri
            </h2>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl dark:bg-white/5 bg-black/5 flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-semibold dark:text-neutral-300 text-neutral-600">
                    {edit.artist.name.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div>
                  <div className="text-xs dark:text-neutral-500 text-neutral-400">Sanatçı</div>
                  <div className="font-medium dark:text-white text-neutral-900">{edit.artist.name}</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl dark:bg-white/5 bg-black/5 flex items-center justify-center flex-shrink-0">
                  <svg className="w-5 h-5 dark:text-neutral-400 text-neutral-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                </div>
                <div>
                  <div className="text-xs dark:text-neutral-500 text-neutral-400">Düzenleyen</div>
                  <div className="font-medium dark:text-white text-neutral-900">{edit.user.name}</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl dark:bg-white/5 bg-black/5 flex items-center justify-center flex-shrink-0">
                  <svg className="w-5 h-5 dark:text-neutral-400 text-neutral-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                </div>
                <div>
                  <div className="text-xs dark:text-neutral-500 text-neutral-400">Tarih</div>
                  <div className="font-medium dark:text-white text-neutral-900">
                    {new Date(edit.createdAt).toLocaleDateString("tr-TR", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl dark:bg-white/5 bg-black/5 flex items-center justify-center flex-shrink-0">
                  <svg className="w-5 h-5 dark:text-neutral-400 text-neutral-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
                <div>
                  <div className="text-xs dark:text-neutral-500 text-neutral-400">Durum</div>
                  <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${statusColor}`}>
                    {statusLabel}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* User Notes */}
          <div className="space-y-4">
            <h2 className="text-lg font-semibold dark:text-white text-neutral-900 flex items-center gap-2">
              <svg className="w-5 h-5 dark:text-amber-400 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" /></svg>
              Kullanıcı Notları
            </h2>
            <div className="dark:bg-white/5 bg-black/5 rounded-2xl p-4 min-h-[120px]">
              <p className="whitespace-pre-wrap dark:text-neutral-300 text-neutral-600 text-sm leading-relaxed">
                {edit.userNotes || "Not bulunmuyor"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Content Edit Form */}
      <ArtistEditReviewForm
        editId={edit.id}
        editStatus={edit.status}
        initialName={edit.name}
        initialContentTr={edit.content_tr || ""}
        initialContentEn={edit.content_en || ""}
        initialContentEdb={edit.content_edb || ""}
        initialContentEdbEn={edit.content_edb_en || ""}
        initialReviewNotes={edit.reviewNotes || ""}
        updateAction={updateEdit}
      />
    </div>
  );
}

export default ArtistEditReviewPage;