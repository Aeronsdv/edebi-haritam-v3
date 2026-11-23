"use client";

import * as React from "react";
import { widthPct } from "@/lib/tw";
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
import { promptSignInIfNeeded } from "@/lib/sign-in-prompt";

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
      if (response.status === 401) {
        setError("Yapay zekâ geri bildirimi için giriş yapmanız gerekiyor.");
        void promptSignInIfNeeded(response);
        return;
      }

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

💡 Gelişim Önerileri:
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
            className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[24px] bg-white shadow-2xl dark:bg-neutral-950 border dark:border-white/10 border-black/5"
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="relative flex items-center justify-between bg-neutral-50/90 p-5 dark:bg-neutral-900/90 backdrop-blur-xl">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white">
                  <Bot size={22} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold tracking-tight text-neutral-900 dark:text-white">
                      AI Eser Geri Bildirimi
                    </h2>

                  </div>
                  <p className="mt-0.5 line-clamp-1 text-xs text-neutral-500 dark:text-neutral-400">
                    &ldquo;{title || "İsimsiz Eser"}&rdquo; · {categoryLabel}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-black/5 text-neutral-500 hover:bg-black/10 disabled:opacity-50 dark:bg-white/10 dark:hover:bg-white/20 dark:text-neutral-300 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
              {loading ? (
                <div className="flex min-h-[22rem] flex-col items-center justify-center text-center">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
                    <Loader2 size={28} className="animate-spin" />
                  </div>
                  <h3 className="text-lg font-semibold text-neutral-900 dark:text-white">
                    Eseriniz Yapay Zeka Tarafından İnceleniyor...
                  </h3>
                  <p className="mt-2 max-w-sm text-sm text-neutral-500 dark:text-neutral-400">
                    İmge kullanımı, ritim, dil bilgisi ve tematik akış analiz edilip yapıcı geri bildirimler hazırlanıyor.
                  </p>
                </div>
              ) : error ? (
                <div className="flex min-h-[18rem] flex-col items-center justify-center text-center">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400">
                    <AlertCircle size={28} />
                  </div>
                  <h3 className="text-base font-semibold text-neutral-900 dark:text-white">
                    Analiz Oluşturulamadı
                  </h3>
                  <p className="mt-1 max-w-sm text-sm text-neutral-500 dark:text-neutral-400">
                    {error}
                  </p>
                  <button
                    type="button"
                    onClick={fetchFeedback}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-blue-700"
                  >
                    <RotateCcw size={15} />
                    Tekrar Dene
                  </button>
                </div>
              ) : feedback ? (
                <div className="space-y-5">
                  {/* 1. Genel Değerlendirme Card - VIOLET */}
                  <div className="relative overflow-hidden rounded-[24px] bg-blue-50/80 p-5 dark:bg-blue-950/30">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <Award size={18} className="text-blue-600 dark:text-blue-400" />
                          <span className="text-xs font-semibold uppercase tracking-[0.06em] text-blue-600 dark:text-blue-400">
                            Genel Değerlendirme
                          </span>
                        </div>
                        <p className="text-sm font-medium leading-relaxed text-neutral-800 dark:text-neutral-200">
                          {feedback.ratingSummary}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center justify-center rounded-2xl bg-white p-4 shadow-sm dark:bg-neutral-900">
                        <div className="text-center">
                          <span className="text-3xl font-semibold text-blue-600 dark:text-blue-400">
                            {feedback.rating}
                          </span>
                          <span className="text-xs font-semibold text-neutral-400">/10</span>
                          <div className="mt-1.5 h-1.5 w-16 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
                            <div
                              className={`h-full rounded-full bg-blue-600 ${widthPct((feedback.rating / 10) * 100)}`}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 2. Güçlü Yönler Card - BLUE */}
                  <div className="rounded-[24px] bg-blue-50/80 p-5 dark:bg-blue-950/30">
                    <div className="mb-3 flex items-center gap-2 text-blue-600 dark:text-blue-400">
                      <CheckCircle2 size={18} />
                      <h4 className="text-xs font-semibold uppercase tracking-[0.06em]">
                        Güçlü Yönler
                      </h4>
                    </div>
                    <ul className="space-y-2">
                      {feedback.strengths.map((item, index) => (
                        <li
                          key={index}
                          className="flex items-start gap-2.5 text-sm leading-relaxed text-neutral-800 dark:text-neutral-200"
                        >
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* 3. Gelişim Önerileri Card - ORANGE */}
                  <div className="rounded-[24px] bg-black/[0.03] p-5 dark:bg-white/[0.04]">
                    <div className="mb-3 flex items-center gap-2 text-neutral-500 dark:text-neutral-500">
                      <Lightbulb size={18} />
                      <h4 className="text-xs font-semibold uppercase tracking-[0.06em]">
                        Gelişim Önerileri
                      </h4>
                    </div>
                    <ul className="space-y-2">
                      {feedback.suggestions.map((item, index) => (
                        <li
                          key={index}
                          className="flex items-start gap-2.5 text-sm leading-relaxed text-neutral-800 dark:text-neutral-200"
                        >
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-neutral-900" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* 4. İlham Kaynağı Card - NEUTRAL */}
                  {feedback.inspiration && (
                    <div className="rounded-[24px] bg-neutral-100/80 p-5 dark:bg-neutral-900/60">
                      <div className="mb-3 flex items-center gap-2 text-neutral-700 dark:text-neutral-300">
                        <BookOpen size={18} />
                        <h4 className="text-xs font-semibold uppercase tracking-[0.06em]">
                          İlham Kaynağı
                        </h4>
                      </div>
                      <div className="rounded-2xl bg-white/90 p-4 shadow-sm dark:bg-black/30">
                        <div className="flex items-center gap-2 font-semibold text-neutral-900 dark:text-white text-sm">
                          <Quote size={14} className="shrink-0 text-blue-500" />
                          <span>
                            {feedback.inspiration.author} — &ldquo;{feedback.inspiration.work}&rdquo;
                          </span>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                          {feedback.inspiration.note}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Constructive Disclaimer */}
                  <div className="flex items-center justify-center gap-2 text-center text-xs font-medium text-neutral-400 pt-1">
                    <Sparkles size={13} className="text-blue-500" />
                    <span>AI geri bildirimleri edebi gelişiminize katkı sunmak için yapıcı şekilde tasarlanmıştır.</span>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Modal Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-neutral-50 p-4 dark:bg-neutral-900/80">
              <button
                type="button"
                onClick={fetchFeedback}
                disabled={loading}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-black/5 px-4 text-xs font-semibold text-neutral-700 hover:bg-black/10 disabled:opacity-50 dark:bg-white/10 dark:text-neutral-300 dark:hover:bg-white/15 transition-colors"
              >
                <RotateCcw size={14} />
                Yeniden Analiz Et
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  disabled={loading || !feedback}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-100 px-4 text-xs font-semibold text-blue-700 hover:bg-blue-200 disabled:opacity-50 dark:bg-blue-500/20 dark:text-blue-300 dark:hover:bg-blue-500/30 transition-colors"
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? "Kopyalandı!" : "Kopyala"}
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex h-10 items-center justify-center rounded-xl bg-neutral-900 px-4 text-xs font-semibold text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-100 transition-colors"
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
