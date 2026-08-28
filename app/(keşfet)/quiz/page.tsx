'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import {
  GraduationCap,
  Sparkles,
  CheckCircle2,
  XCircle,
  Trophy,
  ArrowRight,
  RotateCcw,
  Award,
  BookOpen,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Ban,
  Clock,
  Timer,
} from 'lucide-react';
import aiGif from '@/public/ai.gif';
import { useToast } from '@/components/ui/use-toast';
import { analytics } from '@/lib/analytics';
import { useViewIncrement } from '@/lib/hooks/useViewIncrement';
import { PageBreadcrumb } from '@/components/ui/PageBreadcrumb';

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
            title: '🎉 Günlük Görev Tamamlandı!',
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

  return (
    <div className="min-h-screen pb-24 pt-4">
      <div className="mx-auto max-w-4xl px-5 sm:px-10 space-y-6">
        
        {/* Breadcrumb Navigation */}
        <PageBreadcrumb
          backHref="/topluluk"
          backTitle="Topluluğa Dön"
          className="w-full"
          items={[
            { label: 'Keşfet', href: '/topluluk' },
            { label: 'Edebi Quiz', isCurrent: true },
          ]}
        />

        {/* HERO HEADER CARD */}
        <div className="p-6 sm:p-7 rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 relative overflow-hidden">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative z-10">
            <div className="space-y-1.5 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-xl bg-blue-500/10 px-3 py-1 text-xs font-bold text-blue-600 dark:bg-blue-500/20 dark:text-blue-400">
                <GraduationCap size={14} />
                <span>Günlük Edebi Yarışma</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">
                Edebi Bilgi Yarışması
              </h1>
              <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
                Her soru için 15 saniye süre! Doğru bildiğin her soru için +10 XP kazan ve günlük sıralamada yüksel.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-2xl bg-white/60 dark:bg-black/30 px-3.5 py-2 text-xs font-bold text-neutral-700 dark:text-neutral-300 border-2 border-black/5 dark:border-white/5 shrink-0">
              <Timer size={14} className="text-blue-500" />
              <span>15 sn / Soru</span>
            </div>
          </div>
        </div>

        {/* ALREADY COMPLETED TODAY SCREEN */}
        {alreadyCompleted && !loading && (
          <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-8 sm:p-12 text-center space-y-5 backdrop-blur-xl animate-in zoom-in-95 duration-300">
            <div className="w-16 h-16 rounded-2xl bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto border-2 border-blue-500/20">
              <CheckCircle2 size={36} />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-white">
                Bugünün Quizini Tamamladınız!
              </h2>
              <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 max-w-md mx-auto leading-relaxed">
                Edebi Bilgi Yarışması günde 1 kez çözülebilir. Yeni günlük quiz soruları her gece 00:00'da yenilenecektir.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-white/60 dark:bg-black/30 border border-black/5 dark:border-white/5 max-w-xs mx-auto flex items-center justify-center gap-2 text-xs text-neutral-500 dark:text-neutral-400 font-semibold">
              <Timer size={14} className="text-blue-500" />
              <span>Sıradaki Quiz: Gece 00:00</span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/topluluk"
                className="px-5 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm transition-all active:scale-95 shadow-md shadow-blue-500/20"
              >
                Topluluk Akışına Dön
              </Link>
              <Link
                href="/kullanicilar/skor-tablosu"
                className="px-5 py-2.5 rounded-2xl bg-white dark:bg-white/10 hover:bg-neutral-50 dark:hover:bg-white/15 text-neutral-900 dark:text-white font-bold text-xs sm:text-sm transition-all shadow-sm"
              >
                Skor Tablosunu İncele
              </Link>
            </div>
          </div>
        )}

        {/* DISQUALIFIED SCREEN */}
        {disqualified && (
          <div className="rounded-3xl dark:bg-red-950/20 bg-red-50 border-2 border-red-500/30 p-8 sm:p-12 text-center space-y-5 backdrop-blur-xl animate-in zoom-in-95 duration-300">
            <div className="w-16 h-16 rounded-2xl bg-red-500/15 text-red-500 flex items-center justify-center mx-auto border-2 border-red-500/30">
              <Ban size={36} />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xl sm:text-2xl font-bold text-red-600 dark:text-red-400">
                Quiz İptal Edildi
              </h2>
              <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 max-w-md mx-auto leading-relaxed">
                Quiz sırasında 3 kez sekme değiştirdiğiniz tespit edildi. Kopyayı önleme sistemi gereğince oturumunuz sonlandırıldı.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-red-100 dark:bg-red-900/30 border border-red-500/20 max-w-xs mx-auto">
              <span className="text-xs text-red-600 dark:text-red-300 font-bold block mb-0.5">Uygulanan Ceza:</span>
              <span className="text-base font-bold text-red-600 dark:text-red-400">-10 Puan Kesildi</span>
            </div>

            <div className="pt-2">
              <button
                onClick={fetchQuestions}
                className="px-6 py-2.5 rounded-2xl bg-neutral-900 dark:bg-white text-white dark:text-black font-bold text-xs sm:text-sm transition-all active:scale-95 shadow-sm"
              >
                Yeniden Başla
              </button>
            </div>
          </div>
        )}

        {/* LOADING STATE */}
        {loading && !disqualified && (
          <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-12 text-center space-y-4 shadow-sm">
            <div className="inline-block relative">
              <Image src={aiGif} alt="AI" width={48} height={48} unoptimized className="mx-auto" />
            </div>
            <h3 className="text-base font-bold dark:text-white text-neutral-900">
              Edebi Sorular Hazırlanıyor...
            </h3>
            <p className="text-xs text-neutral-400">
              Yapay zeka Türk ve Dünya edebiyatından özel sorular hazırlıyor.
            </p>
          </div>
        )}

        {/* QUIZ ACTIVE INTERACTION VIEW */}
        {!loading && !results && !disqualified && !alreadyCompleted && currentQuestion && (
          <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-5 sm:p-8 backdrop-blur-xl space-y-5 relative overflow-hidden">
            
            {/* ANTI-CHEAT WARNING BANNER */}
            {warningMessage && (
              <div className="p-3.5 rounded-2xl dark:bg-amber-500/15 bg-amber-50 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-semibold flex items-center justify-between gap-3 animate-in slide-in-from-top-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle size={16} className="shrink-0 text-amber-500" />
                  <span>{warningMessage}</span>
                </div>
                <button
                  onClick={() => setWarningMessage(null)}
                  className="text-xs underline text-amber-500 hover:text-amber-400 shrink-0 font-bold"
                >
                  Anladım
                </button>
              </div>
            )}

            {/* STEPPER HEADER & 15S TIMER */}
            <div className="flex flex-wrap justify-between items-center pb-4 border-b dark:border-white/5 border-black/5 gap-3">
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs px-3 py-1 rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-500/20">
                  Soru {currentIndex + 1} / {questions.length}
                </span>
                <span className="text-xs font-bold px-2.5 py-1 rounded-xl bg-white/60 dark:bg-black/30 text-neutral-600 dark:text-neutral-400 border border-black/5 dark:border-white/5">
                  {currentQuestion.category}
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                {/* 15 SECOND COUNTDOWN TIMER BADGE */}
                <div
                  className={`font-bold text-xs px-3 py-1 rounded-xl flex items-center gap-1.5 transition-all shadow-sm ${
                    selectedOption !== null
                      ? 'bg-neutral-500/10 text-neutral-400'
                      : timeLeft <= 5
                      ? 'bg-red-500 text-white animate-pulse shadow-red-500/30'
                      : 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                  }`}
                >
                  <Clock size={14} className={timeLeft <= 5 && selectedOption === null ? 'animate-spin' : ''} />
                  <span>00:{timeLeft < 10 ? `0${timeLeft}` : timeLeft}</span>
                </div>

                {/* WARNING COUNTER BADGE */}
                <div
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-xl flex items-center gap-1.5 ${
                    warningsCount === 0
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : 'bg-amber-500/20 text-amber-500 border border-amber-500/20'
                  }`}
                  title="Sekme değiştirme uyarısı (3 uyarıda quiz iptal edilir)"
                >
                  <AlertTriangle size={12} /> {warningsCount}/3
                </div>
              </div>
            </div>

            {/* 15 SECOND TIMER PROGRESS BAR */}
            <div className="w-full h-1.5 rounded-full dark:bg-white/5 bg-black/5 overflow-hidden">
              <div
                className={`h-full transition-all duration-1000 rounded-full ${
                  timeLeft <= 5 ? 'bg-red-500' : 'bg-blue-600'
                }`}
                style={{ width: `${(timeLeft / 15) * 100}%` }}
              />
            </div>

            {/* QUESTION TEXT */}
            <div className="py-2">
              <h2 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white leading-relaxed">
                {currentQuestion.question}
              </h2>
            </div>

            {/* OPTIONS GRID */}
            <div className="grid grid-cols-1 gap-2.5">
              {currentQuestion.options.map((optionText, optIdx) => {
                const isSelected = selectedOption === optIdx;
                const isCorrect = optIdx === currentQuestion.correctIndex;
                const answered = selectedOption !== null;

                let cardStyle =
                  'border-2 border-black/5 bg-white/60 dark:border-white/5 dark:bg-black/30 hover:border-black/15 hover:bg-white dark:hover:border-white/15 dark:hover:bg-black/50 text-neutral-800 dark:text-neutral-200';

                if (answered) {
                  if (isCorrect) {
                    cardStyle =
                      'border-2 border-emerald-500 bg-emerald-500/15 text-emerald-900 dark:text-emerald-300 font-bold';
                  } else if (isSelected && !isCorrect) {
                    cardStyle =
                      'border-2 border-red-500 bg-red-500/15 text-red-900 dark:text-red-300';
                  } else {
                    cardStyle =
                      'border-2 border-black/5 bg-black/5 dark:border-white/5 dark:bg-white/5 opacity-50 text-neutral-400';
                  }
                }

                return (
                  <button
                    key={optIdx}
                    onClick={() => handleSelectOption(optIdx)}
                    disabled={answered}
                    className={`w-full p-3.5 rounded-2xl text-left transition-all flex items-center justify-between gap-3 shadow-sm ${cardStyle}`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 transition-colors ${
                          answered && isCorrect
                            ? 'bg-emerald-500 text-white'
                            : answered && isSelected && !isCorrect
                            ? 'bg-red-500 text-white'
                            : 'bg-black/5 dark:bg-white/10 text-neutral-700 dark:text-neutral-300'
                        }`}
                      >
                        {OPTION_LABELS[optIdx]}
                      </span>
                      <span className="text-xs sm:text-sm font-semibold leading-snug">{optionText}</span>
                    </div>

                    {answered && isCorrect && (
                      <CheckCircle2 size={20} className="text-emerald-500 shrink-0" />
                    )}
                    {answered && isSelected && !isCorrect && (
                      <XCircle size={20} className="text-red-500 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* TIMEOUT NOTIFICATION */}
            {selectedOption === -1 && (
              <div className="p-3 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs font-semibold flex items-center gap-2">
                <Clock size={14} /> 15 saniyelik cevap süresi dolduğu için bu soru cevapsız sayıldı.
              </div>
            )}

            {/* NEXT / SUBMIT BUTTON */}
            {selectedOption !== null && (
              <div className="pt-2 flex justify-end">
                <button
                  onClick={handleNext}
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm flex items-center gap-2 transition-all active:scale-95 shadow-md shadow-blue-500/20"
                >
                  <span>{currentIndex < questions.length - 1 ? 'Sonraki Soru' : 'Sonuçları Gör'}</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            )}
          </div>
        )}

        {/* FINAL RESULTS VIEW */}
        {results && !disqualified && (
          <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-6 sm:p-10 backdrop-blur-xl space-y-6 animate-in fade-in duration-500">
            {/* CELEBRATION HEADER */}
            <div className="text-center space-y-3">
              <div className="inline-flex p-3.5 rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-500/30">
                <Trophy size={32} />
              </div>

              <h2 className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-white">
                Quiz Tamamlandı!
              </h2>

              {results.dailyTaskCompleted && (
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-xs font-bold">
                  <Award size={15} /> 🎉 Günlük Quiz Görevi Tamamlandı! (+{results.dailyTaskPoints} XP)
                </div>
              )}
            </div>

            {/* STATS CARDS */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-4 rounded-2xl border-2 border-black/5 bg-white/60 dark:border-white/5 dark:bg-black/30 text-center">
                <span className="text-[11px] text-neutral-500 block font-bold mb-0.5">Doğru Sayısı</span>
                <span className="text-lg sm:text-xl font-black text-neutral-900 dark:text-white">
                  {results.correctCount} / {results.totalQuestions}
                </span>
              </div>

              <div className="p-4 rounded-2xl border-2 border-black/5 bg-white/60 dark:border-white/5 dark:bg-black/30 text-center">
                <span className="text-[11px] text-neutral-500 block font-bold mb-0.5">Başarı Oranı</span>
                <span className="text-lg sm:text-xl font-black text-blue-600 dark:text-blue-400">
                  %{results.accuracyPercentage}
                </span>
              </div>

              <div className="p-4 rounded-2xl border-2 border-black/5 bg-white/60 dark:border-white/5 dark:bg-black/30 text-center">
                <span className="text-[11px] text-neutral-500 block font-bold mb-0.5">Quiz XP</span>
                <span className="text-lg sm:text-xl font-black text-emerald-600 dark:text-emerald-400">
                  +{results.earnedQuizScore} XP
                </span>
              </div>

              <div className="p-4 rounded-2xl border-2 border-black/5 bg-white/60 dark:border-white/5 dark:bg-black/30 text-center">
                <span className="text-[11px] text-neutral-500 block font-bold mb-0.5">Toplam Puan</span>
                <span className="text-lg sm:text-xl font-black text-purple-600 dark:text-purple-400">
                  +{results.totalPointsEarned}
                </span>
              </div>
            </div>

            {/* QUESTION REVIEW ACCORDION */}
            <div className="space-y-3 pt-2">
              <h3 className="font-bold text-sm sm:text-base text-neutral-900 dark:text-white flex items-center gap-2">
                <BookOpen size={18} className="text-blue-500" /> Soru Detayları ve AI Açıklamaları
              </h3>

              <div className="space-y-2.5">
                {questions.map((q, idx) => {
                  const userAns = userAnswers[idx];
                  const isCorrect = userAns === q.correctIndex;
                  const isExpanded = expandedReviewIndex === idx;

                  return (
                    <div
                      key={q.id}
                      className="rounded-2xl border-2 border-black/5 dark:border-white/5 overflow-hidden bg-white/60 dark:bg-black/30"
                    >
                      <button
                        onClick={() => setExpandedReviewIndex(isExpanded ? null : idx)}
                        className="w-full p-3.5 text-left flex items-center justify-between gap-3 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {isCorrect ? (
                            <CheckCircle2 size={18} className="text-emerald-500 shrink-0" />
                          ) : (
                            <XCircle size={18} className="text-red-500 shrink-0" />
                          )}
                          <span className="font-bold text-xs sm:text-sm text-neutral-900 dark:text-white truncate">
                            Soru {idx + 1}: {q.question}
                          </span>
                        </div>

                        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </button>

                      {isExpanded && (
                        <div className="p-3.5 border-t border-black/5 dark:border-white/5 space-y-2.5 bg-black/5 dark:bg-black/20">
                          <div className="space-y-1 text-xs">
                            {q.options.map((opt, optIdx) => (
                              <div
                                key={optIdx}
                                className={`p-2 rounded-xl border flex items-center justify-between ${
                                  optIdx === q.correctIndex
                                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-bold'
                                    : optIdx === userAns
                                    ? 'bg-red-500/10 border-red-500/30 text-red-600 dark:text-red-400'
                                    : 'border-transparent text-neutral-400'
                                }`}
                              >
                                <span>
                                  {OPTION_LABELS[optIdx]}) {opt}
                                </span>
                                {optIdx === q.correctIndex && <span>Doğru Cevap</span>}
                                {optIdx === userAns && optIdx !== q.correctIndex && <span>Senin Cevabın</span>}
                              </div>
                            ))}
                          </div>

                          <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 text-xs text-purple-700 dark:text-purple-300 leading-relaxed">
                            <span className="font-bold block mb-0.5">AI Açıklama:</span>
                            {q.explanation}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ACTION BUTTONS */}
            <div className="pt-2 flex flex-col sm:flex-row justify-center items-center gap-3">
              <button
                onClick={fetchQuestions}
                className="w-full sm:w-auto px-6 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all active:scale-95 shadow-md shadow-blue-500/20"
              >
                <RotateCcw size={15} /> Yeni Quiz Başlat
              </button>

              <Link
                href="/topluluk"
                className="w-full sm:w-auto px-6 py-2.5 rounded-2xl bg-white dark:bg-white/10 hover:bg-neutral-50 dark:hover:bg-white/15 text-neutral-900 dark:text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all shadow-sm"
              >
                Topluluk Akışına Dön
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
