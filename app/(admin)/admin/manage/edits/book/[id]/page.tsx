import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

async function updateEdit(formData: FormData) {
  'use server'
  
  const id = formData.get('id') as string
  const status = formData.get('status') as 'APPROVED' | 'REJECTED' | 'PENDING'
  const reviewNotes = formData.get('reviewNotes') as string
  const score = parseInt(formData.get('score') as string)
  const name = formData.get('name') as string
  const content = formData.get('content') as string
  const content_info = formData.get('content_info') as string
  const content_summary = formData.get('content_summary') as string
  const content_section = formData.get('content_section') as string
  const content_critism = formData.get('content_critism') as string
  const content_edb = formData.get('content_edb') as string
  const book_type = formData.get('book_type') as string
  const book_date = formData.get('book_date') as string
  
  const edit = await prisma.bookEdit.findUnique({
    where: { id },
    include: { user: true }
  })

  if (!edit) return

  await prisma.bookEdit.update({
    where: { id },
    data: {
      status,
      reviewNotes,
      name,
      content,
      content_info,
      content_summary,
      content_section,
      content_critism,
      content_edb,
      book_type,
      book_date
    }
  })

  // Update user's score
  const pointsToAdd = status === 'APPROVED' ? score : Math.floor(score / 5)
  await prisma.userStat.upsert({
    where: { id: edit.userId },
    create: {
      id: edit.userId,
      score: pointsToAdd,
    },
    update: {
      score: {
        increment: pointsToAdd
      }
    }
  })

  // If approved, update the book content
  if (status === 'APPROVED') {
    await prisma.book.update({
      where: { id: edit.bookId },
      data: {
        name,
        content,
        content_info,
        content_summary,
        content_section,
        content_critism,
        content_edb,
        book_type,
        book_date,
      }
    })
  }

  revalidatePath('/admin/manage/edits/book')
  redirect('/admin/manage/edits/book')
}

async function BookEditReviewPage({ params }: { params: { id: string } }) {
  const edit = await prisma.bookEdit.findUnique({
    where: { id: params.id },
    include: {
      book: true,
      user: true,
    },
  });

  if (!edit) {
    notFound();
  }

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Eser Düzenleme İncelemesi</h1>

      <div className="bg-neutral-900 shadow-md rounded-3xl p-6">
        <div className="grid grid-cols-2 gap-6 mb-6">
          <div>
            <h2 className="text-xl font-semibold mb-2">Düzenleme Bilgileri</h2>
            <p><strong>Eser:</strong> {edit.book.name}</p>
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
            <h3 className="text-lg font-semibold mb-2">İçerik</h3>
            <textarea
              name="content"
              className="w-full p-4 rounded-xl border-2 border-neutral-800 min-h-[200px]"
              defaultValue={edit.content || ""}
            />
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-2">Kitap Bilgileri</h3>
            <textarea
              name="content_info"
              className="w-full p-4 rounded-xl border-2 border-neutral-800 min-h-[200px]"
              defaultValue={edit.content_info || ""}
            />
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-2">Özet</h3>
            <textarea
              name="content_summary"
              className="w-full p-4 rounded-xl border-2 border-neutral-800 min-h-[200px]"
              defaultValue={edit.content_summary || ""}
            />
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-2">Bölümler</h3>
            <textarea
              name="content_section"
              className="w-full p-4 rounded-xl border-2 border-neutral-800 min-h-[200px]"
              defaultValue={edit.content_section || ""}
            />
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-2">Eleştiriler</h3>
            <textarea
              name="content_critism"
              className="w-full p-4 rounded-xl border-2 border-neutral-800 min-h-[200px]"
              defaultValue={edit.content_critism || ""}
            />
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-2">Edebi İnceleme</h3>
            <textarea
              name="content_edb"
              className="w-full p-4 rounded-xl border-2 border-neutral-800 min-h-[200px]"
              defaultValue={edit.content_edb || ""}
            />
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-2">Kitap Türü</h3>
            <input
              type="text"
              name="book_type"
              className="w-full p-4 rounded-xl border-2 border-neutral-800"
              defaultValue={edit.book_type || ""}
            />
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-2">Yayın Tarihi</h3>
            <input
              type="text"
              name="book_date"
              className="w-full p-4 rounded-xl border-2 border-neutral-800"
              defaultValue={edit.book_date || ""}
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
                <option value="PENDING">Beklemede</option>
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

            <div className="flex space-x-4">
              <button
                type="submit"
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                onClick={(e) => {
                  const form = e.currentTarget.form;
                  if (form) {
                    const statusSelect = form.querySelector('[name="status"]') as HTMLSelectElement;
                    statusSelect.value = 'APPROVED';
                  }
                }}
              >
                Kaydet ve Onayla
              </button>
              <button
                type="submit"
                className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
                onClick={(e) => {
                  const form = e.currentTarget.form;
                  if (form) {
                    const statusSelect = form.querySelector('[name="status"]') as HTMLSelectElement;
                    statusSelect.value = 'REJECTED';
                  }
                }}
              >
                Reddet
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default BookEditReviewPage;
