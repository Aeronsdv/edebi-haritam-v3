import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { logActivity } from "@/lib/activity-logger";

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
  const pointsToAdd = status === 'APPROVED' ? score : -Math.floor(score / 5)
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

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Sanatçı Düzenleme İncelemesi</h1>

      <div className="bg-neutral-900 shadow-md rounded-3xl p-6">
        <div className="grid grid-cols-2 gap-6 mb-6">
          <div>
            <h2 className="text-xl font-semibold mb-2">Düzenleme Bilgileri</h2>
            <p><strong>Sanatçı:</strong> {edit.artist.name}</p>
            <p><strong>Düzenleyen:</strong> {edit.user.name}</p>
            <p><strong>Tarih:</strong> {new Date(edit.createdAt).toLocaleDateString("tr-TR")}</p>
            <p><strong>Durum:</strong> {
              edit.status === "PENDING" ? "Beklemede" :
              edit.status === "APPROVED" ? "Onaylandı" :
              "Reddedildi"
            }</p>
          </div>
          <div>
            <h2 className="text-xl font-semibold mb-2">Kullanıcı Notları</h2>
            <p className="whitespace-pre-wrap">{edit.userNotes || "Not bulunmuyor"}</p>
          </div>
        </div>

        <form action={updateEdit} className="space-y-6">
          <input type="hidden" name="id" value={edit.id} />
          
          <div>
            <h3 className="text-lg font-semibold mb-2">Yeni İsim</h3>
            <textarea
              name="name"
              className="w-full p-4 rounded-xl border-2 border-neutral-800"
              defaultValue={edit.name}
            />
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-2">Türkçe İçerik</h3>
            <textarea
              name="content_tr"
              className="w-full p-4 rounded-xl border-2 border-neutral-800 min-h-[200px]"
              defaultValue={edit.content_tr || ""}
            />
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-2">İngilizce İçerik</h3>
            <textarea
              name="content_en"
              className="w-full p-4 rounded-xl border-2 border-neutral-800 min-h-[200px]"
              defaultValue={edit.content_en || ""}
            />
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-2">Edebi Biyografi (TR)</h3>
            <textarea
              name="content_edb"
              className="w-full p-4 rounded-xl border-2 border-neutral-800 min-h-[200px]"
              defaultValue={edit.content_edb || ""}
            />
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-2">Edebi Biyografi (EN)</h3>
            <textarea
              name="content_edb_en"
              className="w-full p-4 rounded-xl border-2 border-neutral-800 min-h-[200px]"
              defaultValue={edit.content_edb_en || ""}
            />
          </div>

          <div className="mt-8 space-y-4">
            <h2 className="text-xl font-semibold mb-4">İnceleme</h2>

            <div>
              <label className="block text-sm font-medium mb-2">Durum</label>
              <select 
                name="status"
                className="w-full bg-neutral-800 p-2 border-2 border-neutral-800 rounded-xl"
                defaultValue={edit.status}
              >
                <option value="APPROVED">Onayla</option>
                <option value="REJECTED">Reddet</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Puan</label>
              <select 
                name="score"
                className="w-full bg-neutral-800 p-2 border-2 border-neutral-800 rounded-xl"
                defaultValue="10"
              >
                <option value="5">5 Puan</option>
                <option value="10">10 Puan</option>
                <option value="15">15 Puan</option>
                <option value="20">20 Puan</option>
                <option value="25">25 Puan</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">İnceleme Notları</label>
              <textarea
                name="reviewNotes"
                className="w-full bg-neutral-800 p-2 border-2 border-neutral-800 rounded-xl"
                rows={4}
                defaultValue={edit.reviewNotes || ""}
              />
            </div>

            {edit.status === "PENDING" && (
              <button
                type="submit"
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
              >
                Kaydet
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

export default ArtistEditReviewPage;