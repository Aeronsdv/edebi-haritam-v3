'use client';

import { useState, useRef, useTransition } from 'react';
import dynamic from 'next/dynamic';
import { CheckCircle, XCircle, ChevronDown, Star, Sparkles } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

const MDEditor = dynamic(
  () => import('@uiw/react-md-editor').then((mod) => mod.default),
  { ssr: false }
);

const STATUS_OPTIONS = [
  { value: 'APPROVED', label: 'Onayla', icon: CheckCircle, iconClass: 'dark:text-green-400 text-green-600' },
  { value: 'REJECTED', label: 'Reddet', icon: XCircle, iconClass: 'dark:text-red-400 text-red-600' },
];

const SCORE_OPTIONS = [
  { value: '5', label: '5 Puan' },
  { value: '10', label: '10 Puan' },
  { value: '15', label: '15 Puan' },
  { value: '20', label: '20 Puan' },
  { value: '25', label: '25 Puan' },
];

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
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [showScoreDropdown, setShowScoreDropdown] = useState(false);
  const [isPending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const { toast } = useToast();

  const handleSubmit = async (formData: FormData) => {
    startTransition(async () => {
      try {
        await updateAction(formData);
        toast({
          title: status === 'APPROVED' ? '✅ Düzenleme onaylandı' : '❌ Düzenleme reddedildi',
          description: status === 'APPROVED'
            ? 'Eser düzenlemesi başarıyla onaylandı ve yayına alındı.'
            : 'Eser düzenlemesi reddedildi ve kullanıcıya bildirim gönderildi.',
        });
      } catch {
        toast({
          title: '⚠️ Hata',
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
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-6 space-y-6">
        <h2 className="text-lg font-semibold dark:text-white text-neutral-900 flex items-center gap-2">
          <svg className="w-5 h-5 dark:text-violet-400 text-violet-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
          İçerik Düzenlemeleri
        </h2>

        <div className="space-y-2">
          <label className="block text-sm font-medium dark:text-neutral-300 text-neutral-700">Yeni İsim</label>
          <textarea
            name="name"
            rows={1}
            className="w-full p-3 rounded-xl dark:bg-white/5 bg-black/5 dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400 focus:ring-2 focus:ring-blue-500/40 outline-none transition-all text-sm"
            defaultValue={initialName}
          />
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium dark:text-neutral-300 text-neutral-700">İçerik</label>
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
          <label className="block text-sm font-medium dark:text-neutral-300 text-neutral-700">Kitap Bilgileri</label>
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
          <label className="block text-sm font-medium dark:text-neutral-300 text-neutral-700">Özet</label>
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
          <label className="block text-sm font-medium dark:text-neutral-300 text-neutral-700">Bölümler</label>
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
          <label className="block text-sm font-medium dark:text-neutral-300 text-neutral-700">Eleştiriler</label>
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
          <label className="block text-sm font-medium dark:text-neutral-300 text-neutral-700">Edebi İnceleme</label>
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
          <label className="block text-sm font-medium dark:text-neutral-300 text-neutral-700">Kitap Türü</label>
          <textarea
            name="book_type"
            rows={1}
            className="w-full p-3 rounded-xl dark:bg-white/5 bg-black/5 dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400 focus:ring-2 focus:ring-blue-500/40 outline-none transition-all text-sm"
            defaultValue={initialBookType}
          />
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium dark:text-neutral-300 text-neutral-700">Yayın Tarihi</label>
          <textarea
            name="book_date"
            rows={1}
            className="w-full p-3 rounded-xl dark:bg-white/5 bg-black/5 dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400 focus:ring-2 focus:ring-blue-500/40 outline-none transition-all text-sm"
            defaultValue={initialBookDate}
          />
        </div>
      </div>

      {/* Review Section */}
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-6 space-y-6">
        <h2 className="text-lg font-semibold dark:text-white text-neutral-900 flex items-center gap-2">
          <svg className="w-5 h-5 dark:text-green-400 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>
          İnceleme Kararı
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium dark:text-neutral-300 text-neutral-700 flex items-center gap-2">
              <CheckCircle className="w-4 h-4" />
              Durum
            </label>
            <input type="hidden" name="status" value={status} />
            <div className="relative">
              {(() => {
                const selected = STATUS_OPTIONS.find(o => o.value === status) || STATUS_OPTIONS[0];
                const SelectedIcon = selected.icon;
                return (
                  <>
                    <SelectedIcon className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${selected.iconClass} pointer-events-none z-10`} />
                    <button
                      type="button"
                      onClick={() => setShowStatusDropdown(!showStatusDropdown)}
                      className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:text-white text-neutral-900 pl-10 pr-8 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none"
                    >
                      {selected.label}
                    </button>
                  </>
                );
              })()}
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none" />
              {showStatusDropdown && (
                <>
                  <div className="fixed inset-0 z-[9998]" onClick={() => setShowStatusDropdown(false)} />
                  <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto">
                    {STATUS_OPTIONS.map((option) => {
                      const Icon = option.icon;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => {
                            setStatus(option.value);
                            setShowStatusDropdown(false);
                          }}
                          className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${
                            status === option.value ? 'dark:bg-white/10 bg-black/10' : ''
                          }`}
                        >
                          <div className="w-7 h-7 rounded-full dark:bg-white/5 bg-black/5 flex items-center justify-center flex-shrink-0">
                            <Icon className={`w-3.5 h-3.5 ${option.iconClass}`} />
                          </div>
                          <span className="dark:text-white text-neutral-900">{option.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium dark:text-neutral-300 text-neutral-700 flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              Puan
            </label>
            <input type="hidden" name="score" value={score} />
            <div className="relative">
              <Star className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-amber-400 text-amber-600 pointer-events-none z-10" />
              <button
                type="button"
                onClick={() => setShowScoreDropdown(!showScoreDropdown)}
                className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:text-white text-neutral-900 pl-10 pr-8 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none"
              >
                {SCORE_OPTIONS.find(o => o.value === score)?.label}
              </button>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none" />
              {showScoreDropdown && (
                <>
                  <div className="fixed inset-0 z-[9998]" onClick={() => setShowScoreDropdown(false)} />
                  <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto">
                    {SCORE_OPTIONS.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => {
                          setScore(option.value);
                          setShowScoreDropdown(false);
                        }}
                        className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${
                          score === option.value ? 'dark:bg-white/10 bg-black/10' : ''
                        }`}
                      >
                        <div className="w-7 h-7 rounded-full dark:bg-white/5 bg-black/5 flex items-center justify-center flex-shrink-0">
                          <Star className={`w-3.5 h-3.5 ${
                            parseInt(option.value) >= 20 ? 'dark:text-amber-400 text-amber-600' :
                            parseInt(option.value) >= 10 ? 'dark:text-blue-400 text-blue-600' :
                            'dark:text-neutral-400 text-neutral-500'
                          }`} />
                        </div>
                        <span className="dark:text-white text-neutral-900">{option.label}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium dark:text-neutral-300 text-neutral-700">İnceleme Notları</label>
          <textarea
            name="reviewNotes"
            rows={4}
            className="w-full p-3 rounded-xl dark:bg-white/5 bg-black/5 dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400 focus:ring-2 focus:ring-blue-500/40 outline-none transition-all text-sm"
            placeholder="İnceleme notlarınızı buraya yazın..."
            defaultValue={initialReviewNotes}
          />
        </div>

        {editStatus === "PENDING" && (
          <button
            type="submit"
            disabled={isPending}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-2.5 rounded-xl font-medium hover:scale-105 active:scale-95 active:rounded-3xl transition-all"
          >
            {isPending ? 'Gönderiliyor...' : 'Kaydet ve Gönder'}
          </button>
        )}
      </div>
    </form>
  );
}
