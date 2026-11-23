'use client';

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle, XCircle, Loader2 } from "lucide-react";
import { islandConfirm } from "@/lib/island";

interface ClubRequestReviewFormProps {
  requestId: string;
  clubName: string;
  reviewAction: (formData: FormData) => Promise<void>;
}

export default function ClubRequestReviewForm({ requestId, clubName, reviewAction }: ClubRequestReviewFormProps) {
  const [reviewNotes, setReviewNotes] = useState('');
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleSubmit = async (status: 'APPROVED' | 'REJECTED') => {
    if (status === 'REJECTED' && !reviewNotes.trim()) {
      const ok = await islandConfirm({
        title: 'Ret sebebi yazmadınız',
        description: 'Kullanıcıya nedenini bildirmek iyi olur. Yine de reddedilsin mi?',
        confirmLabel: 'Yine de reddet',
        destructive: true,
      });
      if (ok) forceReject();
      return;
    }
    
    startTransition(async () => {
      const formData = new FormData();
      formData.append('id', requestId);
      formData.append('status', status);
      formData.append('reviewNotes', reviewNotes);
      
      await reviewAction(formData);
      router.push('/admin/manage/edits/clubs');
    });
  };

  const forceReject = () => {
    startTransition(async () => {
      const formData = new FormData();
      formData.append('id', requestId);
      formData.append('status', 'REJECTED');
      formData.append('reviewNotes', reviewNotes || 'Reddedildi.');
      
      await reviewAction(formData);
      router.push('/admin/manage/edits/clubs');
    });
  };

  return (
    <div className="space-y-5 rounded-[22px] border border-black/[0.06] bg-white p-6 dark:border-white/[0.07] dark:bg-white/[0.03]">
      <div>
        <h2 className="text-[17px] font-semibold tracking-[-0.015em]">Karar</h2>
        <p className="mt-0.5 text-[13px] text-neutral-500">
          Onaylarsanız &quot;{clubName}&quot; kulübü oluşturulur ve talep eden kişi başkan olur.
        </p>
      </div>

      <div className="space-y-1.5">
        <label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">
          İnceleme notu <span className="font-normal text-neutral-400">· reddederken önerilir</span>
        </label>
        <textarea
          value={reviewNotes}
          onChange={(e) => setReviewNotes(e.target.value)}
          placeholder="Kullanıcıya iletilecek not…"
          rows={3}
          className="w-full resize-none rounded-xl border border-black/[0.08] bg-white px-3.5 py-2.5 text-[14px] outline-none ring-blue-500/30 placeholder:text-neutral-400 focus:border-blue-500/50 focus:ring-4 dark:border-white/10 dark:bg-white/[0.04]"
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          onClick={() => handleSubmit('APPROVED')}
          disabled={isPending}
          className="press inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-blue-600 text-[15px] font-medium text-white hover:bg-blue-500 disabled:opacity-50"
        >
          {isPending ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle className="size-4" />}
          Onayla ve oluştur
        </button>
        <button
          onClick={() => handleSubmit('REJECTED')}
          disabled={isPending}
          className="press inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-red-500/10 text-[15px] font-medium text-red-600 hover:bg-red-500/15 disabled:opacity-50 dark:text-red-400"
        >
          <XCircle className="size-4" />
          Reddet
        </button>
      </div>
    </div>
  );
}
