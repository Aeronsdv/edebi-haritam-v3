'use client';

import { useState, useRef, useTransition } from 'react';
import dynamic from 'next/dynamic';
import { CheckCircle, XCircle, ChevronDown, Star, Sparkles } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import ReviewDecision from '@/components/admin/ReviewDecision';

const MDEditor = dynamic(
  () => import('@uiw/react-md-editor').then((mod) => mod.default),
  { ssr: false }
);



interface BookEditReviewFormProps {
  editId: string;
  editStatus: string;
  initialName: string;
  initialContent: string;
  initialContentInfo: string;
  initialContentSummary: string;
  initialContentSection: string;
  initialContentCritism: string;
  initialContentEdb: string;
  initialBookType: string;
  initialBookDate: string;
  initialReviewNotes: string;
  updateAction: (formData: FormData) => Promise<void>;
}

export default function BookEditReviewForm({
  editId,
  editStatus,
  initialName,
  initialContent,
  initialContentInfo,
  initialContentSummary,
  initialContentSection,
  initialContentCritism,
  initialContentEdb,
  initialBookType,
  initialBookDate,
  initialReviewNotes,
  updateAction,
}: BookEditReviewFormProps) {
  const [content, setContent] = useState(initialContent);
  const [contentInfo, setContentInfo] = useState(initialContentInfo);
  const [contentSummary, setContentSummary] = useState(initialContentSummary);
  const [contentSection, setContentSection] = useState(initialContentSection);
  const [contentCritism, setContentCritism] = useState(initialContentCritism);
  const [contentEdb, setContentEdb] = useState(initialContentEdb);
  const [status, setStatus] = useState(editStatus === 'PENDING' ? 'APPROVED' : editStatus);
  const [score, setScore] = useState('10');
  const [isPending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const { toast } = useToast();

  const handleSubmit = async (formData: FormData) => {
    startTransition(async () => {
      try {
        await updateAction(formData);
        toast({
          title: status === 'APPROVED' ? 'Düzenleme onaylandı' : 'Düzenleme reddedildi',
          description: status === 'APPROVED'
            ? 'Eser düzenlemesi başarıyla onaylandı ve yayına alındı.'
            : 'Eser düzenlemesi reddedildi ve kullanıcıya bildirim gönderildi.',
        });
      } catch {
        toast({
          title: 'İşlem başarısız',
          description: 'İşlem sırasında bir hata oluştu. Lütfen tekrar deneyin.',
          variant: 'destructive',
        });
      }
    });
  };

  return (
    <form ref={formRef} action={handleSubmit} className="space-y-6">
      <input type="hidden" name="id" value={editId} />
      <input type="hidden" name="content" value={content} />
      <input type="hidden" name="content_info" value={contentInfo} />
      <input type="hidden" name="content_summary" value={contentSummary} />
      <input type="hidden" name="content_section" value={contentSection} />
      <input type="hidden" name="content_critism" value={contentCritism} />
      <input type="hidden" name="content_edb" value={contentEdb} />

      {/* Content Fields */}
      <div className="rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] p-6 space-y-6">
        <h2 className="text-[17px] font-semibold tracking-[-0.015em] dark:text-white text-neutral-900 flex items-center gap-2">
          <svg className="w-5 h-5 text-neutral-500 dark:text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
          İçerik Düzenlemeleri
        </h2>

        <div className="space-y-2">
          <label className="block text-[13px] font-medium text-neutral-700 dark:text-neutral-300">Yeni İsim</label>
          <textarea
            name="name"
            rows={1}
            className="w-full p-3 rounded-xl bg-white dark:bg-white/[0.04] border border-black/[0.08] dark:border-white/10 dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400 focus:ring-2 focus:ring-blue-500/40 outline-none transition-all text-sm"
            defaultValue={initialName}
          />
        </div>

        <div className="space-y-2">
          <label className="block text-[13px] font-medium text-neutral-700 dark:text-neutral-300">İçerik</label>
          <div data-color-mode="auto">
            <MDEditor
              value={content}
              onChange={(val) => setContent(val || '')}
              height={250}
              preview="edit"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-[13px] font-medium text-neutral-700 dark:text-neutral-300">Kitap Bilgileri</label>
          <div data-color-mode="auto">
            <MDEditor
              value={contentInfo}
              onChange={(val) => setContentInfo(val || '')}
              height={250}
              preview="edit"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-[13px] font-medium text-neutral-700 dark:text-neutral-300">Özet</label>
          <div data-color-mode="auto">
            <MDEditor
              value={contentSummary}
              onChange={(val) => setContentSummary(val || '')}
              height={250}
              preview="edit"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-[13px] font-medium text-neutral-700 dark:text-neutral-300">Bölümler</label>
          <div data-color-mode="auto">
            <MDEditor
              value={contentSection}
              onChange={(val) => setContentSection(val || '')}
              height={250}
              preview="edit"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-[13px] font-medium text-neutral-700 dark:text-neutral-300">Eleştiriler</label>
          <div data-color-mode="auto">
            <MDEditor
              value={contentCritism}
              onChange={(val) => setContentCritism(val || '')}
              height={250}
              preview="edit"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-[13px] font-medium text-neutral-700 dark:text-neutral-300">Edebi İnceleme</label>
          <div data-color-mode="auto">
            <MDEditor
              value={contentEdb}
              onChange={(val) => setContentEdb(val || '')}
              height={250}
              preview="edit"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-[13px] font-medium text-neutral-700 dark:text-neutral-300">Kitap Türü</label>
          <textarea
            name="book_type"
            rows={1}
            className="w-full p-3 rounded-xl bg-white dark:bg-white/[0.04] border border-black/[0.08] dark:border-white/10 dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400 focus:ring-2 focus:ring-blue-500/40 outline-none transition-all text-sm"
            defaultValue={initialBookType}
          />
        </div>

        <div className="space-y-2">
          <label className="block text-[13px] font-medium text-neutral-700 dark:text-neutral-300">Yayın Tarihi</label>
          <textarea
            name="book_date"
            rows={1}
            className="w-full p-3 rounded-xl bg-white dark:bg-white/[0.04] border border-black/[0.08] dark:border-white/10 dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400 focus:ring-2 focus:ring-blue-500/40 outline-none transition-all text-sm"
            defaultValue={initialBookDate}
          />
        </div>
      </div>

      <ReviewDecision
        status={status}
        setStatus={setStatus}
        score={score}
        setScore={setScore}
        initialReviewNotes={initialReviewNotes}
        isPending={isPending}
        editable={editStatus === "PENDING"}
      />
    </form>
  );
}
