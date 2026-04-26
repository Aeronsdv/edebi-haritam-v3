'use client';

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { CheckCircle, XCircle, Loader2, AlertTriangle } from "lucide-react";

interface ClubRequestReviewFormProps {
  requestId: string;
  clubName: string;
  reviewAction: (formData: FormData) => Promise<void>;
}

export default function ClubRequestReviewForm({ requestId, clubName, reviewAction }: ClubRequestReviewFormProps) {
  const [reviewNotes, setReviewNotes] = useState('');
  const [isPending, startTransition] = useTransition();
  const [confirmAction, setConfirmAction] = useState<'APPROVED' | 'REJECTED' | null>(null);
  const router = useRouter();

  const handleSubmit = (status: 'APPROVED' | 'REJECTED') => {
    if (status === 'REJECTED' && !reviewNotes.trim()) {
      setConfirmAction('REJECTED');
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
    <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-6 space-y-6">
      <h2 className="text-lg font-semibold dark:text-white text-neutral-900 flex items-center gap-2">
        <svg className="w-5 h-5 dark:text-violet-400 text-violet-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
        İnceleme
      </h2>

      {/* Review Notes */}
      <div className="space-y-2">
        <label className="text-sm font-medium dark:text-neutral-300 text-neutral-700">
          İnceleme Notu
          <span className="text-xs dark:text-neutral-500 text-neutral-400 ml-2">(Reddederken zorunlu, onaylarken opsiyonel)</span>
        </label>
        <textarea
          value={reviewNotes}
          onChange={(e) => setReviewNotes(e.target.value)}
          placeholder="İnceleme notunuzu yazın..."
          rows={4}
          className="w-full dark:bg-white/5 bg-black/5 border-2 dark:border-white/10 border-black/10 rounded-2xl p-4 dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400 resize-none focus:outline-none focus:ring-2 dark:focus:ring-violet-500/30 focus:ring-violet-300 transition-all text-sm"
        />
      </div>

      {/* Confirm dialog for reject without notes */}
      {confirmAction === 'REJECTED' && (
        <div className="dark:bg-orange-500/10 bg-orange-50 border-2 dark:border-orange-500/20 border-orange-200 rounded-2xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 dark:text-orange-400 text-orange-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm dark:text-orange-300 text-orange-700 font-medium">
              Reddetme sebebi belirtmediniz
            </p>
            <p className="text-xs dark:text-orange-400/70 text-orange-600 mt-1">
              Kullanıcıya neden reddedildiğini bildirmek iyi bir uygulama olacaktır. Yine de devam etmek istiyor musunuz?
            </p>
            <div className="flex items-center gap-2 mt-3">
              <Button
                size="sm"
                onClick={forceReject}
                disabled={isPending}
                className="bg-red-600 hover:bg-red-700 text-white rounded-xl hover:scale-105 active:scale-95 transition-all text-xs"
              >
                {isPending ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <XCircle className="w-3 h-3 mr-1" />}
                Yine de Reddet
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setConfirmAction(null)}
                className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-neutral-300 text-neutral-700 rounded-xl hover:scale-105 active:scale-95 transition-all text-xs"
              >
                İptal
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex items-center gap-3 pt-2">
        <Button
          onClick={() => handleSubmit('APPROVED')}
          disabled={isPending}
          className="flex-1 bg-green-600 hover:bg-green-700 text-white rounded-2xl py-6 hover:scale-[1.02] active:scale-[0.98] transition-all font-semibold text-base"
        >
          {isPending ? (
            <Loader2 className="w-5 h-5 animate-spin mr-2" />
          ) : (
            <CheckCircle className="w-5 h-5 mr-2" />
          )}
          Onayla ve Kulübü Oluştur
        </Button>
        <Button
          onClick={() => handleSubmit('REJECTED')}
          disabled={isPending}
          className="flex-1 bg-red-600 hover:bg-red-700 text-white rounded-2xl py-6 hover:scale-[1.02] active:scale-[0.98] transition-all font-semibold text-base"
        >
          {isPending ? (
            <Loader2 className="w-5 h-5 animate-spin mr-2" />
          ) : (
            <XCircle className="w-5 h-5 mr-2" />
          )}
          Reddet
        </Button>
      </div>

      <p className="text-xs dark:text-neutral-500 text-neutral-400 text-center">
        &quot;{clubName}&quot; kulüp talebini inceliyorsunuz. Onayladığınızda kulüp otomatik olarak oluşturulacak ve talep eden kullanıcı başkan olarak atanacak.
      </p>
    </div>
  );
}
