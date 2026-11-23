'use client';

import { useState, useRef, useTransition } from 'react';
import dynamic from 'next/dynamic';
import { CheckCircle, XCircle, ChevronDown, Star, Sparkles } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import ReviewDecision from '@/components/admin/ReviewDecision';
import { AdminAiEnrichBar, AiFieldButton } from '@/components/admin/AdminAiEnrichBar';

const MDEditor = dynamic(
  () => import('@uiw/react-md-editor').then((mod) => mod.default),
  { ssr: false }
);



interface ArtistEditReviewFormProps {
  editId: string;
  editStatus: string;
  initialName: string;
  initialContentTr: string;
  initialContentEn: string;
  initialContentEdb: string;
  initialContentEdbEn: string;
  initialReviewNotes: string;
  updateAction: (formData: FormData) => Promise<void>;
}

export default function ArtistEditReviewForm({
  editId,
  editStatus,
  initialName,
  initialContentTr,
  initialContentEn,
  initialContentEdb,
  initialContentEdbEn,
  initialReviewNotes,
  updateAction,
}: ArtistEditReviewFormProps) {
  const [contentTr, setContentTr] = useState(initialContentTr);
  const [contentEn, setContentEn] = useState(initialContentEn);
  const [contentEdb, setContentEdb] = useState(initialContentEdb);
  const [contentEdbEn, setContentEdbEn] = useState(initialContentEdbEn);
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
            ? 'Sanatçı düzenlemesi başarıyla onaylandı ve yayına alındı.'
            : 'Sanatçı düzenlemesi reddedildi ve kullanıcıya bildirim gönderildi.',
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
      <input type="hidden" name="content_tr" value={contentTr} />
      <input type="hidden" name="content_en" value={contentEn} />
      <input type="hidden" name="content_edb" value={contentEdb} />
      <input type="hidden" name="content_edb_en" value={contentEdbEn} />

      {/* Content Fields */}
      <div className="rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] p-6 space-y-6">
        <h2 className="text-[17px] font-semibold tracking-[-0.015em] dark:text-white text-neutral-900 flex items-center gap-2">
          <svg className="w-5 h-5 text-neutral-500 dark:text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
          İçerik Düzenlemeleri
        </h2>

        <AdminAiEnrichBar
          type="artist"
          name={initialName}
          fields={{
            content_tr: contentTr,
            content_en: contentEn,
            content_edb: contentEdb,
            content_edb_en: contentEdbEn,
          }}
          onEnrich={(enriched) => {
            if (enriched.content_tr) setContentTr(enriched.content_tr);
            if (enriched.content_en) setContentEn(enriched.content_en);
            if (enriched.content_edb) setContentEdb(enriched.content_edb);
            if (enriched.content_edb_en) setContentEdbEn(enriched.content_edb_en);
          }}
        />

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
          <label className="block text-[13px] font-medium text-neutral-700 dark:text-neutral-300">Türkçe İçerik</label>
          <div data-color-mode="auto">
            <MDEditor
              value={contentTr}
              onChange={(val) => setContentTr(val || '')}
              height={250}
              preview="edit"
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="block text-[13px] font-medium text-neutral-700 dark:text-neutral-300">İngilizce İçerik</label>
            <AiFieldButton
              label="🤖 AI ile Çevir (EN)"
              action="translate_en"
              type="artist"
              name={initialName}
              fields={{ content_tr: contentTr, content_en: contentEn }}
              onEnrich={(enriched) => enriched.content_en && setContentEn(enriched.content_en)}
            />
          </div>
          <div data-color-mode="auto">
            <MDEditor
              value={contentEn}
              onChange={(val) => setContentEn(val || '')}
              height={250}
              preview="edit"
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="block text-[13px] font-medium text-neutral-700 dark:text-neutral-300">Edebi Biyografi (TR)</label>
            <AiFieldButton
              label="🤖 AI ile Oluştur"
              action="generate_edb"
              type="artist"
              name={initialName}
              fields={{ content_tr: contentTr, content_edb: contentEdb }}
              onEnrich={(enriched) => enriched.content_edb && setContentEdb(enriched.content_edb)}
            />
          </div>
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
          <div className="flex items-center justify-between">
            <label className="block text-[13px] font-medium text-neutral-700 dark:text-neutral-300">Edebi Biyografi (EN)</label>
            <AiFieldButton
              label="🤖 AI ile Çevir (EN)"
              action="translate_edb_en"
              type="artist"
              name={initialName}
              fields={{ content_edb: contentEdb, content_edb_en: contentEdbEn }}
              onEnrich={(enriched) => enriched.content_edb_en && setContentEdbEn(enriched.content_edb_en)}
            />
          </div>
          <div data-color-mode="auto">
            <MDEditor
              value={contentEdbEn}
              onChange={(val) => setContentEdbEn(val || '')}
              height={250}
              preview="edit"
            />
          </div>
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
