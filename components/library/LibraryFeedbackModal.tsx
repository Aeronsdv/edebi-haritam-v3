"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  BookOpen,
  CheckCircle2,
  Lightbulb,
  Copy,
  Check,
  RotateCcw,
  X,
  Loader2,
  Bot,
  AlertCircle,
  Award,
  Feather,
  Quote,
} from "lucide-react";
import { LibraryFeedbackResponse } from "@/app/api/ai/library-feedback/route";
import { useToast } from "@/components/ui/use-toast";

interface LibraryFeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  content: string;
  categoryLabel?: string;
}

export function LibraryFeedbackModal({
  isOpen,
  onClose,
  title,
  content,
  categoryLabel = "Edebi Eser",
}: LibraryFeedbackModalProps) {
  const { toast } = useToast();
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<LibraryFeedbackResponse | null>(null);
  const [copied, setCopied] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const fetchFeedback = React.useCallback(async () => {
    if (!content || !content.trim()) {
      setError("Geri bildirim almak için eser içeriği boş olamaz.");
      return;
    }

    setLoading(true);
    setError(null);
    setCopied(false);

    try {
      const response = await fetch("/api/ai/library-feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          content,
          category: categoryLabel,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Geri bildirim oluşturulurken hata oluştu.");
      }

      setFeedback(data.feedback);
    } catch (err: any) {
      setError(err?.message || "AI servisine ulaşılamadı.");
    } finally {
      setLoading(false);
    }
  }, [title, content, categoryLabel]);

  React.useEffect(() => {
    if (isOpen && !feedback && !loading && !error) {
      void fetchFeedback();
    }
  }, [isOpen, feedback, loading, error, fetchFeedback]);

  const handleCopy = () => {
    if (!feedback) return;

    const formattedText = `🤖 AI Edebi Geri Bildirimi: "${title}" (${categoryLabel})
━━━━━━━━━━━━━━━━━━━━━━━
📊 Genel Değerlendirme: ${feedback.rating}/10
${feedback.ratingSummary}

✅ Güçlü Yönler:
${feedback.strengths.map((s) => `- ${s}`).join("\n")}

💡 Öneriler:
${feedback.suggestions.map((s) => `- ${s}`).join("\n")}

📚 İlham Kaynağı:
${feedback.inspiration.author} - "${feedback.inspiration.work}"
${feedback.inspiration.note}`;

    navigator.clipboard.writeText(formattedText).then(() => {
      setCopied(true);
      toast({
        title: "Kopyalandı!",
        description: "AI geri bildirimi panoya kopyalandı.",
      });
      setTimeout(() => setCopied(false), 2500);
    });
  };

  if (!isOpen || !mounted) return null;

  const contentUI = (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-neutral-950/70 p-4 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => !loading && onClose()}
        >
          <motion.div
            className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-black/10 bg-white shadow-2xl dark:border-white/10 dark:bg-neutral-950"
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="relative flex items-center justify-between border-b border-black/5 bg-gradient-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 p-5 dark:border-white/10">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/25">
                  <Bot size={22} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-black tracking-tight text-neutral-900 dark:text-white">
                      AI Eser Geri Bildirimi
                    </h2>
                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-extrabold text-blue-700 dark:bg-blue-500/20 dark:text-blue-300">
                      <Sparkles size={11} />
                      Yapıcı Analiz
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-xs text-neutral-500 dark:text-neutral-400">
                    "{title || "İsimsiz Eser"}" · {categoryLabel}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-black/5 text-neutral-500 hover:bg-black/10 disabled:opacity-50 dark:bg-white/10 dark:hover:bg-white/20 dark:text-neutral-300"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6">
              {loading ? (
                <div className="flex min-h-[22rem] flex-col items-center justify-center text-center">
                  <div className="relative mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-tr from-blue-500/20 to-purple-500/20 dark:from-blue-500/10 dark:to-purple-500/10">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 4, ease: "linear" }}
                      className="absolute inset-0 rounded-3xl border-2 border-dashed border-blue-500/40"
                    />
                    <Bot size={36} className="animate-pulse text-blue-600 dark:text-blue-400" />
                  </div>
                  <h3 className="text-lg font-bold text-neutral-900 dark:text-white">
                    Eseriniz Yapay Zeka Tarafından İnceleniyor...
                  </h3>
                  <p className="mt-2 max-w-sm text-sm text-neutral-500 dark:text-neutral-400">
                    İmge kullanımı, ritim, dil bilgisi ve tematik akış analiz edilip yapıcı geri bildirimler hazırlanıyor.
                  </p>
                  <div className="mt-6 flex items-center gap-2 rounded-full bg-blue-50 px-4 py-1.5 text-xs font-semibold text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                    <Feather size={14} className="animate-bounce" />
                    Öğretici ve teşvik edici edebi analiz üretiliyor
                  </div>
                </div>
              ) : error ? (
                <div className="flex min-h-[18rem] flex-col items-center justify-center text-center">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400">
                    <AlertCircle size={28} />
                  </div>
                  <h3 className="text-base font-bold text-neutral-900 dark:text-white">
                    Analiz Oluşturulamadı
                  </h3>
                  <p className="mt-1 max-w-sm text-sm text-neutral-500 dark:text-neutral-400">
                    {error}
                  </p>
                  <button
                    type="button"
                    onClick={fetchFeedback}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white transition-all hover:bg-blue-700"
                  >
                    <RotateCcw size={15} />
                    Tekrar Dene
                  </button>
                </div>
              ) : feedback ? (
                <div className="space-y-5">
                  {/* Rating Card */}
                  <div className="relative overflow-hidden rounded-2xl border border-blue-500/20 bg-gradient-to-br from-blue-50 to-indigo-50/50 p-5 dark:border-blue-500/20 dark:from-blue-950/30 dark:to-indigo-950/20">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Award size={18} className="text-blue-600 dark:text-blue-400" />
                          <span className="text-xs font-black uppercase tracking-wider text-blue-600 dark:text-blue-400">
                            Genel Değerlendirme
                          </span>
                        </div>
                        <p className="text-sm font-medium leading-relaxed text-neutral-800 dark:text-neutral-200">
                          {feedback.ratingSummary}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center justify-center rounded-2xl bg-white p-3.5 shadow-md shadow-blue-500/10 dark:bg-neutral-900">
                        <div className="text-center">
                          <span className="text-3xl font-black text-blue-600 dark:text-blue-400">
                            {feedback.rating}
                          </span>
                          <span className="text-xs font-bold text-neutral-400">/10</span>
                          <div className="mt-1.5 h-1.5 w-16 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500"
                              style={{ width: `${(feedback.rating / 10) * 100}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Strengths Card */}
                  <div className="rounded-2xl border border-emerald-500/20 bg-emerald-50/50 p-5 dark:border-emerald-500/20 dark:bg-emerald-950/20">
                    <div className="mb-3 flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 size={18} />
                      <h4 className="text-sm font-black uppercase tracking-wide">
                        Güçlü Yönler
                      </h4>
                    </div>
                    <ul className="space-y-2">
                      {feedback.strengths.map((item, index) => (
                        <li
                          key={index}
                          className="flex items-start gap-2 text-sm leading-relaxed text-neutral-800 dark:text-neutral-200"
                        >
                          <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Suggestions Card */}
                  <div className="rounded-2xl border border-amber-500/20 bg-amber-50/50 p-5 dark:border-amber-500/20 dark:bg-amber-950/20">
                    <div className="mb-3 flex items-center gap-2 text-amber-700 dark:text-amber-400">
                      <Lightbulb size={18} />
                      <h4 className="text-sm font-black uppercase tracking-wide">
                        Gelişim Önerileri
                      </h4>
                    </div>
                    <ul className="space-y-2">
                      {feedback.suggestions.map((item, index) => (
                        <li
                          key={index}
                          className="flex items-start gap-2 text-sm leading-relaxed text-neutral-800 dark:text-neutral-200"
                        >
                          <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Inspiration Card */}
                  {feedback.inspiration && (
                    <div className="rounded-2xl border border-purple-500/20 bg-purple-50/50 p-5 dark:border-purple-500/20 dark:bg-purple-950/20">
                      <div className="mb-2.5 flex items-center gap-2 text-purple-700 dark:text-purple-400">
                        <BookOpen size={18} />
                        <h4 className="text-sm font-black uppercase tracking-wide">
                          İlham Kaynağı
                        </h4>
                      </div>
                      <div className="rounded-xl bg-white/80 p-3.5 shadow-sm dark:bg-neutral-900/60">
                        <div className="flex items-center gap-2 font-bold text-purple-900 dark:text-purple-300 text-sm">
                          <Quote size={14} className="shrink-0 text-purple-500" />
                          <span>
                            {feedback.inspiration.author} — "{feedback.inspiration.work}"
                          </span>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                          {feedback.inspiration.note}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Constructive Disclaimer */}
                  <div className="flex items-center justify-center gap-2 text-center text-xs font-medium text-neutral-400">
                    <Sparkles size={13} className="text-blue-500" />
                    <span>AI geri bildirimleri edebi gelişiminize katkı sunmak için yapıcı şekilde tasarlanmıştır.</span>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Modal Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/5 bg-neutral-50 p-4 dark:border-white/10 dark:bg-neutral-900/80">
              <button
                type="button"
                onClick={fetchFeedback}
                disabled={loading}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-black/5 px-4 text-xs font-bold text-neutral-700 hover:bg-black/10 disabled:opacity-50 dark:bg-white/10 dark:text-neutral-300 dark:hover:bg-white/15"
              >
                <RotateCcw size={14} />
                Yeniden Analiz Et
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  disabled={loading || !feedback}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-100 px-4 text-xs font-bold text-blue-700 hover:bg-blue-200 disabled:opacity-50 dark:bg-blue-500/20 dark:text-blue-300 dark:hover:bg-blue-500/30"
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? "Kopyalandı!" : "Kopyala"}
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex h-10 items-center justify-center rounded-xl bg-neutral-900 px-4 text-xs font-bold text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-100"
                >
                  Kapat
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return createPortal(contentUI, document.body);
}
