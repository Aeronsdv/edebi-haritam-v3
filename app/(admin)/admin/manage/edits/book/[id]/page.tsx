import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { logActivity } from "@/lib/activity-logger";
import Link from "next/link";
import { ExternalLink, MessageSquareText } from "lucide-react";
import { Pill, Thumb, btn } from "@/components/admin/list-kit";
import BookEditReviewForm from "./BookEditReviewForm";
import { invalidatePublicData } from '@/lib/public-data';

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
  const pointsToAdd = status === 'APPROVED' ? score : -Math.floor(score / 2)
  await prisma.userStat.upsert({
    where: { id: edit.userId },
    create: {
      id: edit.userId,
      score: pointsToAdd,
    },
    update: {
      score: {
        increment: pointsToAdd
      },
      updatedAt: new Date()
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
        updatedAt: new Date(),
        lastUpdateUser: { userId: edit.user.id, userName: edit.user.name, userMail: edit.user.email },
      }
    })
    invalidatePublicData('artists', 'books', 'markers');
  }

  // Send notification to user about their edit
  await prisma.notification.create({
    data: {
      userId: edit.userId,
      type: status === 'APPROVED' ? 'BOOK_APPROVED' : 'BOOK_REJECTED',
      title: status === 'APPROVED' ? 'Eser düzenlemeniz onaylandı' : 'Eser düzenlemeniz reddedildi',
      message: status === 'APPROVED' 
        ? `"${name}" için yaptığınız düzenleme onaylandı ve yayına alındı. (✨${pointsToAdd})`
        : `"${name}" için yaptığınız düzenleme reddedildi. Detaylar için tıklayın.`,
      url: `/eser/${edit.bookId}`,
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
        action: status === 'APPROVED' ? 'ADMIN_BOOK_EDIT_APPROVE' : 'ADMIN_BOOK_EDIT_REJECT',
        entityType: 'BOOK',
        entityId: edit.bookId,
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

  revalidatePath('/admin/manage/edits/book')
}

async function BookEditReviewPage({ 
  params 
}: { 
  params: Promise<{ id: string }> 
}) {
  const { id } = await params;
  
  const edit = await prisma.bookEdit.findUnique({
    where: { id },
    include: {
      book: true,
      user: true,
    },
  });

  if (!edit) {
    notFound();
  }

  const statusLabel = edit.status === "PENDING" ? "Beklemede" : edit.status === "APPROVED" ? "Onaylandı" : "Reddedildi";

  return (
    <div className="space-y-6">
      {/* Başlık */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-4">
          <Thumb src={edit.book.image} text={edit.book.name} className="size-16 rounded-[18px]" />
          <div className="min-w-0">
            <p className="text-[13px] font-medium text-neutral-500">Eser düzenleme isteği</p>
            <h1 className="truncate text-3xl font-semibold tracking-[-0.035em] sm:text-[34px]">{edit.book.name}</h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-neutral-500">
              <Pill tone={edit.status === "PENDING" ? "warn" : edit.status === "APPROVED" ? "good" : "bad"}>{statusLabel}</Pill>
              <Link href={`/admin/manage/users/${edit.user.id}`} className="hover:text-neutral-900 hover:underline dark:hover:text-white">{edit.user.name || "Bilinmeyen"}</Link>
              <span>{new Date(edit.createdAt).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
            </div>
          </div>
        </div>
        <Link href={`C:/Program Files/Git/eser/${edit.book.id}`} target="_blank" className={btn.secondary}>
          <ExternalLink className="size-4" /> Yayındaki sayfa
        </Link>
      </div>

      {edit.userNotes && (
        <section className="rounded-[22px] bg-black/[0.03] p-5 dark:bg-white/[0.04]">
          <h2 className="mb-1 flex items-center gap-2 text-[13px] font-medium text-neutral-500"><MessageSquareText className="size-4" /> Kullanıcının notu</h2>
          <p className="whitespace-pre-wrap text-[14.5px] leading-relaxed">{edit.userNotes}</p>
        </section>
      )}

      {/* Content Edit Form */}
      <BookEditReviewForm
        editId={edit.id}
        editStatus={edit.status}
        initialName={edit.name}
        initialContent={edit.content || ""}
        initialContentInfo={edit.content_info || ""}
        initialContentSummary={edit.content_summary || ""}
        initialContentSection={edit.content_section || ""}
        initialContentCritism={edit.content_critism || ""}
        initialContentEdb={edit.content_edb || ""}
        initialBookType={edit.book_type || ""}
        initialBookDate={edit.book_date || ""}
        initialReviewNotes={edit.reviewNotes || ""}
        updateAction={updateEdit}
      />
    </div>
  );
}

export default BookEditReviewPage;