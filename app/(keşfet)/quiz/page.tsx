'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { AlertTriangle, ArrowRight, Award, Ban, BookOpen, CheckCircle2, ChevronDown, ChevronUp, Clock, GraduationCap, RotateCcw, Sparkles, Timer, Trophy, XCircle } from 'lucide-react';
import aiGif from '@/public/ai.gif';
import { useToast } from '@/components/ui/use-toast';
import { analytics } from '@/lib/analytics';
import { useViewIncrement } from '@/lib/hooks/useViewIncrement';
import { motion, AnimatePresence } from 'framer-motion';

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  category: string;
  difficulty: 'Kolay' | 'Orta' | 'Zor';
}

interface QuizResultPayload {
  success: boolean;
  correctCount: number;
  totalQuestions: number;
  accuracyPercentage: number;
  earnedQuizScore: number;
  dailyTaskCompleted: boolean;
  dailyTaskPoints: number;
  totalPointsEarned: number;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

function shuffleQuestionOptions<T extends { options: string[]; correctIndex: number }>(question: T): T {
  if (!Array.isArray(question.options) || question.options.length <= 1) {
    return question;
  }

  const validCorrectIndex =
    typeof question.correctIndex === 'number' &&
    question.correctIndex >= 0 &&
    question.correctIndex < question.options.length
      ? question.correctIndex
      : 0;

  const paired = question.options.map((opt, idx) => ({
    text: opt,
    isCorrect: idx === validCorrectIndex,
  }));

  for (let i = paired.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [paired[i], paired[j]] = [paired[j], paired[i]];
  }

  const newCorrectIndex = paired.findIndex((p) => p.isCorrect);

  return {
    ...question,
    options: paired.map((p) => p.text),
    correctIndex: newCorrectIndex >= 0 ? newCorrectIndex : 0,
  };
}

const REPLACEMENT_QUESTIONS_POOL: QuizQuestion[] = [
  {
    id: 'rep-1',
    question: 'Türk edebiyatında "Şair-i Azam" unvanı ile tanınan Tanzimat dönemi yazarı kimdir?',
    options: ['Abdülhak Hâmit Tarhan', 'Recaizade Mahmut Ekrem', 'Muallim Naci', 'Cenap Şahabettin'],
    correctIndex: 0,
    explanation: 'Abdülhak Hâmit Tarhan, Makber ve Eşber gibi eserleriyle edebiyatımızda Şair-i Azam (Büyük Şair) olarak anılmaktadır.',
    category: 'Tanzimat Edebiyatı',
    difficulty: 'Orta',
  },
  {
    id: 'rep-2',
    question: 'Milli Edebiyat akımının bildirisini Genç Kalemler dergisinde yayımlayan usta öykücü kimdir?',
    options: ['Ömer Seyfettin', 'Ziya Gökalp', 'Ali Canip Yöntem', 'Refik Halit Karay'],
    correctIndex: 0,
    explanation: 'Ömer Seyfettin, Yeni Lisan makalesi ile sade Türkçenin ve milli edebiyatın öncülüğünü yapmıştır.',
    category: 'Milli Edebiyat',
    difficulty: 'Kolay',
  },
  {
    id: 'rep-3',
    question: 'Fecr-i Âti topluluğunun en önemli temsilcisi sayılan "Merdiven" ve "O Belde" şairi kimdir?',
    options: ['Ahmet Haşim', 'Yahya Kemal Beyatlı', 'Faruk Nafiz Çamlıbel', 'Ahmet Kutsi Tecer'],
    correctIndex: 0,
    explanation: 'Ahmet Haşim, saf şiir anlayışının ve akşam hüznünün edebiyatımızdaki en büyük ustalarındandır.',
    category: 'Fecr-i Âti',
    difficulty: 'Orta',
  },
  {
    id: 'rep-4',
    question: '"Mai ve Siyah" ile "Aşk-ı Memnu" romanlarının yazarı kimdir?',
    options: ['Halit Ziya Uşaklıgil', 'Mehmet Rauf', 'Hüseyin Cahit Yalçın', 'Ahmet Hikmet Müftüoğlu'],
    correctIndex: 0,
    explanation: 'Halit Ziya Uşaklıgil, Türk edebiyatında Batılı anlamda ilk yetkin ve kusursuz roman örneklerini vermiştir.',
    category: 'Servet-i Fünun',
    difficulty: 'Kolay',
  },
  {
    id: 'rep-5',
    question: '"Sözde Kızlar" ve "Dokuzuncu Hariciye Koğuşu" romanlarıyla tanınan yazar kimdir?',
    options: ['Peyami Safa', 'Ahmet Hamdi Tanpınar', 'Refik Halit Karay', 'Yakup Kadri Karaosmanoğlu'],
    correctIndex: 0,
    explanation: 'Peyami Safa, psikolojik tahlilleri ve Doğu-Batı sentezini romanlarında derinlemesine incelemiştir.',
    category: 'Cumhuriyet Dönemi',
    difficulty: 'Orta',
  },
];

export default function QuizPage() {
  const { data: session } = useSession();
  const { toast } = useToast();
  const { incrementQuizView } = useViewIncrement();

  const [loading, setLoading] = useState(true);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [isAiGenerated, setIsAiGenerated] = useState(true);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<number[]>([]);
  const [showExplanation, setShowExplanation] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [results, setResults] = useState<QuizResultPayload | null>(null);
  const [expandedReviewIndex, setExpandedReviewIndex] = useState<number | null>(null);

  // ANTI-CHEAT & ANALYTICS STATE
  const [warningsCount, setWarningsCount] = useState(0);
  const [disqualified, setDisqualified] = useState(false);
  const [warningMessage, setWarningMessage] = useState<string | null>(null);
  const isBlurredRef = useRef(false);
  const warningsCountRef = useRef(0);

  // 15 SECONDS COUNTDOWN TIMER STATE
  const [timeLeft, setTimeLeft] = useState(15);

  const [alreadyCompleted, setAlreadyCompleted] = useState(false);

  const fetchQuestions = async () => {
    setLoading(true);
    setResults(null);
    setCurrentIndex(0);
    setUserAnswers([]);
    setShowExplanation(false);
    setWarningsCount(0);
    warningsCountRef.current = 0;
    setDisqualified(false);
    setWarningMessage(null);
    setTimeLeft(15);
    isBlurredRef.current = false;

    const todayStr = new Date().toLocaleDateString('sv-SE');

    const viewCheck = await incrementQuizView();
    if (viewCheck.alreadyCompleted) {
      setAlreadyCompleted(true);
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/ai/quiz/generate');
      const text = await res.text();
      let data: any = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = {};
      }

      if (data.alreadyCompleted) {
        setAlreadyCompleted(true);
        if (typeof window !== 'undefined') {
          localStorage.setItem('edebi_quiz_completed_date', todayStr);
        }
      } else if (data.success && Array.isArray(data.questions)) {
        setQuestions(data.questions);
        setIsAiGenerated(Boolean(data.isAiGenerated));
      }
    } catch (err) {
      console.error('Quiz fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuestions();
  }, []);

  // 15 SECONDS TIMER TICKER PER QUESTION
  useEffect(() => {
    const isQuizActive = !loading && !results && !disqualified && questions.length > 0;
    const isAnswered = userAnswers[currentIndex] !== undefined;

    if (!isQuizActive || isAnswered) {
      return;
    }

    setTimeLeft(15);

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [currentIndex, questions, loading, results, disqualified, userAnswers]);

  // HANDLE TIME EXPIRED
  useEffect(() => {
    const isQuizActive = !loading && !results && !disqualified && questions.length > 0;
    if (!isQuizActive) return;

    if (timeLeft === 0 && userAnswers[currentIndex] === undefined) {
      setUserAnswers((prevAns) => {
        const updated = [...prevAns];
        updated[currentIndex] = -1;
        return updated;
      });

      setShowExplanation(true);

      toast({
        title: '⏰ Süre Doldu! (15s)',
        description: 'Bu soru için ayrılan 15 saniyelik süre sona erdi.',
        variant: 'destructive',
      });
    }
  }, [timeLeft, currentIndex, loading, results, disqualified, questions.length, userAnswers, toast]);

  // ANTI-CHEAT
  useEffect(() => {
    const isQuizActive = !loading && !results && !disqualified && questions.length > 0;
    if (!isQuizActive) return;

    const handleFocusLoss = async () => {
      if (isBlurredRef.current) return;
      isBlurredRef.current = true;

      const nextWarnings = warningsCountRef.current + 1;
      warningsCountRef.current = nextWarnings;
      setWarningsCount(nextWarnings);

      analytics.trackEvent({
        eventType: 'INTERACTION',
        eventName: 'quiz_cheat_blur_detected',
        path: '/quiz',
        additionalData: {
          warningNumber: nextWarnings,
          questionIndex: currentIndex,
          questionId: questions[currentIndex]?.id,
        },
      });

      if (nextWarnings >= 3) {
        setDisqualified(true);
        applyPenalty('3 kez sekme değiştirme / odak kaybı tespiti');
      } else {
        swapCurrentQuestion();
        setWarningMessage(
          `⚠️ Sekme değişimi tespit edildi! (Uyarı ${nextWarnings}/3). Soru değiştirildi.`
        );
        toast({
          title: `⚠️ Kopyayı Önleme Uyarısı (${nextWarnings}/3)`,
          description: 'Sekme değiştirdiğiniz için soru değiştirildi. 3 uyarıda quiz iptal edilir!',
          variant: 'destructive',
        });
      }

      setTimeout(() => {
        isBlurredRef.current = false;
      }, 1500);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        handleFocusLoss();
      }
    };

    const onWindowBlur = () => {
      handleFocusLoss();
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', onWindowBlur);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, [loading, results, disqualified, questions, currentIndex, toast]);

  const swapCurrentQuestion = () => {
    if (questions.length === 0) return;
    const replacement =
      REPLACEMENT_QUESTIONS_POOL[Math.floor(Math.random() * REPLACEMENT_QUESTIONS_POOL.length)];
    const shuffledReplacement = shuffleQuestionOptions(replacement);

    setQuestions((prevQuestions) => {
      const updated = [...prevQuestions];
      updated[currentIndex] = {
        ...shuffledReplacement,
        id: `swapped-${Date.now()}`,
        question: `[DEĞİŞTİRİLDİ 🔄] ${shuffledReplacement.question}`,
      };
      return updated;
    });

    setUserAnswers((prevAnswers) => {
      const updated = [...prevAnswers];
      updated[currentIndex] = undefined as any;
      return updated;
    });
    setShowExplanation(false);
    setTimeLeft(15);
  };

  const applyPenalty = async (reason: string) => {
    try {
      await fetch('/api/quiz/penalty', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      });
      analytics.trackEvent({
        eventType: 'INTERACTION',
        eventName: 'quiz_disqualified_penalty_applied',
        path: '/quiz',
        additionalData: { penaltyPoints: 10, reason },
      });
    } catch (err) {
      console.error('Apply penalty error:', err);
    }
  };

  const currentQuestion = questions[currentIndex];
  const selectedOption = userAnswers[currentIndex] ?? null;

  const handleSelectOption = (index: number) => {
    if (selectedOption !== null) return;
    const updated = [...userAnswers];
    updated[currentIndex] = index;
    setUserAnswers(updated);
    setShowExplanation(true);
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setShowExplanation(userAnswers[currentIndex + 1] !== undefined);
      setTimeLeft(15);
    } else {
      submitQuiz();
    }
  };

  const submitQuiz = async () => {
    setSubmitting(true);
    try {
      const answersPayload = questions.map((q, idx) => ({
        questionId: q.id,
        selectedIndex: userAnswers[idx] ?? -1,
        correctIndex: q.correctIndex,
      }));

      const res = await fetch('/api/quiz/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: answersPayload }),
      });

      const text = await res.text();
      let data: any = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = {};
      }

      if (res.ok && data.success) {
        setResults(data);
        if (typeof window !== 'undefined') {
          localStorage.setItem('edebi_quiz_completed_date', new Date().toLocaleDateString('sv-SE'));
        }
        if (data.dailyTaskCompleted) {
          toast({
            title: 'Günlük görev tamamlandı',
            description: `Günlük Edebi Quiz görevi tamamlandı! +${data.dailyTaskPoints} XP kazandınız.`,
          });
        }
      }
    } catch (err) {
      console.error('Submit quiz error:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const answeredCount = userAnswers.filter((a) => a !== undefined).length;
  const urgent = timeLeft <= 5 && selectedOption === null;

  return (
    <div className="mx-auto max-w-2xl px-5 pb-24">
      {/* Başlık */}
      <header className="pb-8 pt-6 text-center lg:pt-10">
        <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-blue-600 dark:text-blue-400">Günlük yarışma</p>
        <h1 className="mt-1 text-4xl font-semibold tracking-[-0.04em] sm:text-[48px]">Edebî Quiz</h1>
        <p className="mx-auto mt-2 max-w-md text-[15px] text-neutral-500 dark:text-neutral-400">
          Her soru için 15 saniyen var. Her doğru cevap +10 XP.
        </p>
      </header>

      <AnimatePresence mode="wait">
        {/* Bugün tamamlandı */}
        {alreadyCompleted && !loading ? (
          <motion.section key="done" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="rounded-[28px] border border-black/[0.06] bg-white p-8 text-center dark:border-white/[0.07] dark:bg-white/[0.03] sm:p-12">
            <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-[#30d158]/12 text-[#1f8f47] dark:text-[#4cc98f]">
              <CheckCircle2 className="size-8" />
            </span>
            <h2 className="mt-5 text-[24px] font-semibold tracking-[-0.02em]">Bugünkü quiz tamam</h2>
            <p className="mx-auto mt-2 max-w-sm text-[15px] text-neutral-500">Yarışma günde bir kez çözülebilir. Yeni sorular gece 00.00&apos;da geliyor.</p>
            <div className="mt-7 flex flex-wrap justify-center gap-2">
              <Link href="/kullanicilar/skor-tablosu" className="press inline-flex h-11 items-center gap-2 rounded-full bg-neutral-900 px-5 text-[15px] font-medium text-white dark:bg-white dark:text-neutral-900">
                <Trophy className="size-4" /> Skor tablosu
              </Link>
              <Link href="/topluluk" className="press inline-flex h-11 items-center rounded-full bg-black/[0.05] px-5 text-[15px] font-medium dark:bg-white/[0.08]">
                Topluluğa dön
              </Link>
            </div>
          </motion.section>
        ) : disqualified ? (
          /* Diskalifiye */
          <motion.section key="dq" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="rounded-[28px] border border-red-500/20 bg-red-500/[0.04] p-8 text-center sm:p-12">
            <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-red-500/10 text-red-600 dark:text-red-400">
              <Ban className="size-8" />
            </span>
            <h2 className="mt-5 text-[24px] font-semibold tracking-[-0.02em]">Quiz iptal edildi</h2>
            <p className="mx-auto mt-2 max-w-sm text-[15px] text-neutral-600 dark:text-neutral-400">Quiz sırasında üç kez başka sekmeye geçildi. Kopya önleme kuralı gereği 10 puan düşüldü.</p>
            <button onClick={fetchQuestions} className="press mt-7 inline-flex h-11 items-center gap-2 rounded-full bg-neutral-900 px-5 text-[15px] font-medium text-white dark:bg-white dark:text-neutral-900">
              <RotateCcw className="size-4" /> Yeniden başla
            </button>
          </motion.section>
        ) : loading ? (
          /* Yükleniyor */
          <motion.section key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="rounded-[28px] border border-black/[0.06] bg-white p-12 text-center dark:border-white/[0.07] dark:bg-white/[0.03]">
            <Image src={aiGif} alt="" width={44} height={44} unoptimized className="mx-auto" />
            <p className="mt-4 text-[16px] font-semibold">Sorular hazırlanıyor…</p>
            <p className="mt-1 text-[14px] text-neutral-500">Yapay zekâ Türk ve dünya edebiyatından sorular seçiyor.</p>
          </motion.section>
        ) : results ? (
          /* Sonuç */
          <motion.section key="results" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="space-y-8">
            <div className="rounded-[28px] border border-black/[0.06] bg-white p-8 text-center dark:border-white/[0.07] dark:bg-white/[0.03]">
              <div className="relative mx-auto size-40">
                <svg viewBox="0 0 120 120" className="size-full -rotate-90">
                  <circle cx="60" cy="60" r="52" fill="none" strokeWidth="10" className="stroke-black/[0.06] dark:stroke-white/[0.08]" />
                  <motion.circle
                    cx="60"
                    cy="60"
                    r="52"
                    fill="none"
                    strokeWidth="10"
                    strokeLinecap="round"
                    className="stroke-blue-600 dark:stroke-blue-400"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: (results.accuracyPercentage || 0) / 100 }}
                    transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[40px] font-semibold leading-none tracking-[-0.04em] tabular-nums">
                    {results.correctCount}
                    <span className="text-[22px] text-neutral-400">/{results.totalQuestions}</span>
                  </span>
                  <span className="mt-1 text-[13px] text-neutral-500">doğru</span>
                </div>
              </div>
              <h2 className="mt-5 text-[24px] font-semibold tracking-[-0.02em]">
                {results.accuracyPercentage >= 80 ? 'Harika!' : results.accuracyPercentage >= 50 ? 'Güzel iş' : 'Yarın tekrar dene'}
              </h2>
              {results.dailyTaskCompleted && <p className="mt-1 text-[14px] text-neutral-500">Günlük görev tamamlandı · +{results.dailyTaskPoints} XP</p>}
              <div className="mx-auto mt-6 grid max-w-md grid-cols-3 divide-x divide-black/[0.06] rounded-2xl bg-black/[0.03] py-3 dark:divide-white/[0.08] dark:bg-white/[0.04]">
                {[
                  { l: 'Başarı', v: `%${results.accuracyPercentage}` },
                  { l: 'Quiz XP', v: `+${results.earnedQuizScore}` },
                  { l: 'Toplam', v: `+${results.totalPointsEarned}` },
                ].map((s) => (
                  <div key={s.l}>
                    <p className="text-[20px] font-semibold tabular-nums tracking-[-0.02em]">{s.v}</p>
                    <p className="text-[12px] text-neutral-500">{s.l}</p>
                  </div>
                ))}
              </div>
              <div className="mt-7 flex flex-wrap justify-center gap-2">
                <Link href="/kullanicilar/skor-tablosu" className="press inline-flex h-11 items-center gap-2 rounded-full bg-neutral-900 px-5 text-[15px] font-medium text-white dark:bg-white dark:text-neutral-900">
                  <Trophy className="size-4" /> Skor tablosu
                </Link>
                <Link href="/topluluk" className="press inline-flex h-11 items-center rounded-full bg-black/[0.05] px-5 text-[15px] font-medium dark:bg-white/[0.08]">
                  Topluluğa dön
                </Link>
              </div>
            </div>

            <div>
              <h3 className="mb-3 text-[20px] font-semibold tracking-[-0.02em]">Cevaplar</h3>
              <ul className="divide-y divide-black/[0.05] overflow-hidden rounded-[22px] border border-black/[0.06] bg-white dark:divide-white/[0.06] dark:border-white/[0.07] dark:bg-white/[0.03]">
                {questions.map((q, idx) => {
                  const userAns = userAnswers[idx];
                  const ok = userAns === q.correctIndex;
                  const open = expandedReviewIndex === idx;
                  return (
                    <li key={q.id}>
                      <button onClick={() => setExpandedReviewIndex(open ? null : idx)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                        {ok ? <CheckCircle2 className="size-5 shrink-0 text-[#1f8f47] dark:text-[#4cc98f]" /> : <XCircle className="size-5 shrink-0 text-red-500" />}
                        <span className="min-w-0 flex-1 truncate text-[14.5px] font-medium">{q.question}</span>
                        <ChevronDown className={`size-4 shrink-0 text-neutral-400 transition-transform ${open ? 'rotate-180' : ''}`} />
                      </button>
                      <AnimatePresence initial={false}>
                        {open && (
                          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                            <div className="space-y-1.5 px-4 pb-4">
                              {q.options.map((opt, optIdx) => (
                                <p
                                  key={optIdx}
                                  className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-[14px] ${
                                    optIdx === q.correctIndex ? 'bg-[#30d158]/10 font-medium text-[#1f8f47] dark:text-[#4cc98f]' : optIdx === userAns ? 'bg-red-500/10 text-red-600 dark:text-red-400' : 'text-neutral-500'
                                  }`}
                                >
                                  <span>
                                    {OPTION_LABELS[optIdx]}. {opt}
                                  </span>
                                  {optIdx === q.correctIndex ? <span className="text-[12px]">Doğru</span> : optIdx === userAns ? <span className="text-[12px]">Senin cevabın</span> : null}
                                </p>
                              ))}
                              {q.explanation && <p className="mt-2 rounded-xl bg-black/[0.03] px-3 py-2.5 text-[14px] leading-relaxed text-neutral-600 dark:bg-white/[0.04] dark:text-neutral-300">{q.explanation}</p>}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </li>
                  );
                })}
              </ul>
            </div>
          </motion.section>
        ) : currentQuestion ? (
          /* Soru */
          <motion.section key={`q-${currentIndex}`} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}>
            {/* İlerleme */}
            <div className="mb-5 flex gap-1.5">
              {questions.map((_, i) => (
                <span
                  key={i}
                  className={`h-1 flex-1 rounded-full transition-colors ${
                    i < currentIndex || (i === currentIndex && selectedOption !== null)
                      ? userAnswers[i] === questions[i].correctIndex
                        ? 'bg-[#30d158]'
                        : 'bg-red-500'
                      : i === currentIndex
                        ? 'bg-neutral-900 dark:bg-white'
                        : 'bg-black/[0.08] dark:bg-white/[0.12]'
                  }`}
                />
              ))}
            </div>

            <AnimatePresence>
              {warningMessage && (
                <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mb-4 flex items-center justify-between gap-3 rounded-2xl bg-[#ff9f0a]/10 px-4 py-3 text-[14px]">
                  <span className="flex items-center gap-2">
                    <AlertTriangle className="size-4 shrink-0 text-[#b86e00] dark:text-[#ffb340]" /> {warningMessage}
                  </span>
                  <button onClick={() => setWarningMessage(null)} className="shrink-0 text-[13px] font-medium text-neutral-600 hover:text-neutral-900 dark:text-neutral-300">
                    Tamam
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="rounded-[28px] border border-black/[0.06] bg-white p-6 dark:border-white/[0.07] dark:bg-white/[0.03] sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[13px] font-medium text-neutral-500">
                    Soru {currentIndex + 1} / {questions.length} · {currentQuestion.category}
                  </p>
                  <h2 className="mt-2 text-balance text-[22px] font-semibold leading-snug tracking-[-0.02em] sm:text-[24px]">{currentQuestion.question}</h2>
                </div>
                {/* Dairesel sayaç */}
                <div className={`relative size-14 shrink-0 ${urgent ? 'animate-pulse' : ''}`} title={`Uyarı: ${warningsCount}/3`}>
                  <svg viewBox="0 0 48 48" className="size-full -rotate-90">
                    <circle cx="24" cy="24" r="20" fill="none" strokeWidth="4" className="stroke-black/[0.06] dark:stroke-white/[0.08]" />
                    <motion.circle
                      cx="24"
                      cy="24"
                      r="20"
                      fill="none"
                      strokeWidth="4"
                      strokeLinecap="round"
                      className={selectedOption !== null ? 'stroke-neutral-300 dark:stroke-neutral-600' : urgent ? 'stroke-red-500' : 'stroke-blue-600 dark:stroke-blue-400'}
                      initial={false}
                      animate={{ pathLength: timeLeft / 15 }}
                      transition={{ duration: 1, ease: 'linear' }}
                    />
                  </svg>
                  <span className={`absolute inset-0 flex items-center justify-center text-[16px] font-semibold tabular-nums ${urgent ? 'text-red-500' : ''}`}>{timeLeft}</span>
                </div>
              </div>

              <div className="mt-6 space-y-2.5">
                {currentQuestion.options.map((optionText, optIdx) => {
                  const isSelected = selectedOption === optIdx;
                  const isCorrect = optIdx === currentQuestion.correctIndex;
                  const answered = selectedOption !== null;
                  const state = !answered ? 'idle' : isCorrect ? 'correct' : isSelected ? 'wrong' : 'dim';
                  return (
                    <motion.button
                      key={optIdx}
                      onClick={() => handleSelectOption(optIdx)}
                      disabled={answered}
                      whileTap={!answered ? { scale: 0.98 } : undefined}
                      animate={state === 'wrong' ? { x: [0, -6, 6, -4, 4, 0] } : {}}
                      transition={{ duration: 0.4 }}
                      className={`flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
                        state === 'idle'
                          ? 'border-black/[0.08] hover:border-blue-500/50 hover:bg-blue-500/[0.04] dark:border-white/10'
                          : state === 'correct'
                            ? 'border-[#30d158] bg-[#30d158]/10'
                            : state === 'wrong'
                              ? 'border-red-500 bg-red-500/10'
                              : 'border-black/[0.05] opacity-45 dark:border-white/[0.06]'
                      }`}
                    >
                      <span
                        className={`flex size-8 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold ${
                          state === 'correct' ? 'bg-[#30d158] text-white' : state === 'wrong' ? 'bg-red-500 text-white' : 'bg-black/[0.05] text-neutral-600 dark:bg-white/[0.08] dark:text-neutral-300'
                        }`}
                      >
                        {state === 'correct' ? <CheckCircle2 className="size-4" /> : state === 'wrong' ? <XCircle className="size-4" /> : OPTION_LABELS[optIdx]}
                      </span>
                      <span className="text-[15.5px] font-medium leading-snug">{optionText}</span>
                    </motion.button>
                  );
                })}
              </div>

              {selectedOption === -1 && <p className="mt-4 flex items-center gap-2 text-[14px] text-red-600 dark:text-red-400"><Clock className="size-4" /> Süre doldu; bu soru boş sayıldı.</p>}

              <AnimatePresence>
                {selectedOption !== null && (
                  <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-6 flex flex-col gap-4 border-t border-black/[0.06] pt-5 dark:border-white/[0.08] sm:flex-row sm:items-end sm:justify-between">
                    {currentQuestion.explanation ? (
                      <p className="text-[14px] leading-relaxed text-neutral-600 dark:text-neutral-400">{currentQuestion.explanation}</p>
                    ) : (
                      <span />
                    )}
                    <button
                      onClick={handleNext}
                      disabled={submitting}
                      className="press inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-blue-600 px-5 text-[15px] font-medium text-white hover:bg-blue-500 disabled:opacity-50"
                    >
                      {submitting ? 'Gönderiliyor…' : currentIndex < questions.length - 1 ? 'Sonraki' : 'Sonuçları gör'}
                      <ArrowRight className="size-4" />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <p className="mt-4 flex items-center justify-center gap-2 text-[12.5px] text-neutral-500">
              <AlertTriangle className="size-3.5" /> Başka sekmeye geçmek uyarı sayılır · {warningsCount}/3 · {answeredCount} cevaplandı
            </p>
          </motion.section>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
