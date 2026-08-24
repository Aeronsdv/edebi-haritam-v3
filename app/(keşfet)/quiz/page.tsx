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
  ShieldAlert,
  Shuffle,
  Ban,
  Clock,
  Timer,
} from 'lucide-react';
import aiGif from '@/public/ai.gif';
import { useToast } from '@/components/ui/use-toast';
import { analytics } from '@/lib/analytics';
import { useViewIncrement } from '@/lib/hooks/useViewIncrement';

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

  // Pair each option with whether it is the correct answer
  const paired = question.options.map((opt, idx) => ({
    text: opt,
    isCorrect: idx === validCorrectIndex,
  }));

  // Fisher-Yates shuffle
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

    // 1. Verify daily quiz status via increment-view API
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

    // Reset timer to 15 seconds for new question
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

  // HANDLE TIME EXPIRED (TIMELEFT === 0)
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

  // ANTI-CHEAT: Listen to page blur / visibility change events during active quiz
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
          `⚠️ Sekme değişimi veya odak kaybı tespit edildi! (Uyarı ${nextWarnings}/3). Soru kopyalamayı önlemek için değiştirildi.`
        );
        toast({
          title: `⚠️ Kopyayı Önleme Uyarısı (${nextWarnings}/3)`,
          description: 'Sekme değiştirdiğiniz için soru değiştirildi. 3 uyarıda quiz iptal edilir ve 10 puan ceza kesilir!',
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

  // SWAP QUESTION FUNCTION WHEN BLUR OCCURS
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

  // APPLY -10 POINTS PENALTY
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
    <div className="container mx-auto px-5 py-6 max-w-4xl space-y-6">
      {/* HERO HEADER CARD */}
      <div className="p-6 md:p-8 rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2 max-w-2xl">
            <h1 className="text-2xl md:text-4xl font-black dark:text-white text-neutral-900 tracking-tight leading-tight">
              Edebi Bilgi Yarışması
            </h1>
            <p className="dark:text-neutral-400 text-neutral-600 text-sm md:text-base leading-relaxed">
              Her soru için 15 saniye! Her Soru 10XP!
            </p>
          </div>
        </div>
      </div>

      {/* ALREADY COMPLETED TODAY SCREEN */}
      {alreadyCompleted && !loading && (
        <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-8 md:p-12 text-center space-y-6 shadow-2xl backdrop-blur-xl animate-in zoom-in-95 duration-300">
          <div className="w-20 h-20 rounded-full bg-blue-500/20 text-blue-500 flex items-center justify-center mx-auto border border-blue-500/30">
            <CheckCircle2 size={44} />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl md:text-3xl font-black dark:text-white text-neutral-900">
              Bugünün Günlük Quizini Tamamladınız!
            </h2>
            <p className="text-neutral-600 dark:text-neutral-400 max-w-md mx-auto text-sm md:text-base leading-relaxed">
              Edebi Bilgi Yarışması günde 1 kez yapılabilir. Yeni günlük quiz soruları her gece 00:00'da yenilenecektir.
            </p>
          </div>

          <div className="p-4 rounded-2xl dark:bg-white/5 bg-black/5 border border-blue-500/20 max-w-sm mx-auto flex items-center justify-center gap-2 text-xs text-neutral-400 font-semibold">
            <Timer size={16} className="text-blue-500" />
            <span>Bir Sonraki Quiz: Yarın Gece 00:00</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/topluluk"
              className="px-6 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition-all hover:scale-105 active:scale-95 shadow-md"
            >
              Topluluk Akışına Dön
            </Link>
            <Link
              href="/kullanicilar/skor-tablosu"
              className="px-6 py-3.5 rounded-2xl dark:bg-white/10 bg-black/10 hover:dark:bg-white/20 hover:bg-black/20 text-neutral-900 dark:text-white font-bold text-sm transition-all"
            >
              Skor Tablosunu İncele
            </Link>
          </div>
        </div>
      )}

      {/* DISQUALIFIED SCREEN (3 CHEAT WARNINGS EXCEEDED) */}
      {disqualified && (
        <div className="rounded-3xl dark:bg-red-950/40 bg-red-50 border-2 border-red-500/50 p-8 md:p-12 text-center space-y-6 shadow-2xl backdrop-blur-xl animate-in zoom-in-95 duration-300">
          <div className="w-20 h-20 rounded-full bg-red-500/20 text-red-500 flex items-center justify-center mx-auto border border-red-500/40">
            <Ban size={44} />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl md:text-3xl font-black text-red-600 dark:text-red-400">
              Quiz İptal Edildi & Ceza Uygulandı
            </h2>
            <p className="text-neutral-700 dark:text-neutral-300 max-w-md mx-auto text-sm md:text-base leading-relaxed">
              Quiz sırasında 3 kez sekme değiştirdiğiniz veya odak kaybettiğiniz tespit edildi. Kopyayı önleme sistemi gereğince quiz oturumunuz sonlandırıldı.
            </p>
          </div>

          <div className="p-4 rounded-2xl dark:bg-red-900/30 bg-red-100 border border-red-500/30 max-w-sm mx-auto">
            <span className="text-xs text-red-700 dark:text-red-300 font-bold block">Uygulanan Ceza:</span>
            <span className="text-xl font-black text-red-600 dark:text-red-400">-10 Puan Ceza Kesildi</span>
          </div>

          <div>
            <button
              onClick={fetchQuestions}
              className="px-6 py-3.5 rounded-2xl bg-neutral-900 dark:bg-white text-white dark:text-black font-bold text-sm transition-all hover:scale-105 active:scale-95"
            >
              Yeniden Başla
            </button>
          </div>
        </div>
      )}

      {/* LOADING STATE */}
      {loading && !disqualified && (
        <div className="rounded-3xl dark:bg-white/5 bg-black/5 border dark:border-white/10 border-black/10 p-12 text-center space-y-4 shadow-xl">
          <div className="inline-block relative">
            <Image src={aiGif} alt="AI" width={56} height={56} unoptimized className="mx-auto" />
          </div>
          <h3 className="text-lg font-bold dark:text-white text-neutral-900">
            Edebi Sorular Üretiliyor...
          </h3>
          <p className="text-xs text-neutral-400">
            Yapay zeka Türk ve Dünya edebiyatından özel sorular hazırlıyor.
          </p>
        </div>
      )}

      {/* QUIZ ACTIVE INTERACTION VIEW */}
      {!loading && !results && !disqualified && !alreadyCompleted && currentQuestion && (
        <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-6 md:p-8 backdrop-blur-xl space-y-6 relative overflow-hidden">
          {/* ANTI-CHEAT WARNING BANNER */}
          {warningMessage && (
            <div className="p-4 rounded-2xl dark:bg-amber-500/15 bg-amber-50 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs md:text-sm font-semibold flex items-center justify-between gap-3 animate-in slide-in-from-top-2">
              <div className="flex items-center gap-2">
                <AlertTriangle size={18} className="shrink-0 text-amber-500" />
                <span>{warningMessage}</span>
              </div>
              <button
                onClick={() => setWarningMessage(null)}
                className="text-xs underline text-amber-500 hover:text-amber-400 shrink-0"
              >
                Anladım
              </button>
            </div>
          )}

          {/* STEPPER HEADER & 15S TIMER */}
          <div className="flex flex-wrap justify-between items-center pb-4 border-b dark:border-white/10 border-black/10 gap-3">
            <div className="flex items-center gap-3">
              <span className="font-black text-sm px-3 py-1 rounded-xl bg-blue-500/10 text-blue-500 border border-blue-500/20">
                Soru {currentIndex + 1} / {questions.length}
              </span>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-lg dark:bg-white/5 bg-black/5 text-neutral-400">
                {currentQuestion.category}
              </span>
            </div>

            <div className="flex items-center gap-3">
              {/* 15 SECOND COUNTDOWN TIMER BADGE */}
              <div
                className={`font-black text-sm px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 transition-all shadow-sm ${
                  selectedOption !== null
                    ? 'bg-neutral-500/10 text-neutral-400 border border-neutral-500/20'
                    : timeLeft <= 5
                    ? 'bg-red-500 text-white animate-pulse shadow-red-500/40 scale-105'
                    : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                }`}
              >
                <Clock size={16} className={timeLeft <= 5 && selectedOption === null ? 'animate-spin' : ''} />
                <span>00:{timeLeft < 10 ? `0${timeLeft}` : timeLeft}</span>
              </div>

              {/* WARNING COUNTER BADGE */}
              <div
                className={`text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5 ${
                  warningsCount === 0
                    ? 'bg-emerald-500/10 text-emerald-500'
                    : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                }`}
                title="Sekme değiştirme uyarısı (3 uyarıda quiz iptal edilir ve -10 puan ceza kesilir)"
              >
                <AlertTriangle size={13} /> Uyarı: {warningsCount} / 3
              </div>
            </div>
          </div>

          {/* 15 SECOND TIMER PROGRESS BAR */}
          <div className="w-full h-1.5 rounded-full dark:bg-neutral-800 bg-neutral-200 overflow-hidden">
            <div
              className={`h-full transition-all duration-1000 rounded-full ${
                timeLeft <= 5 ? 'bg-red-500' : 'bg-gradient-to-r from-blue-500 to-indigo-500'
              }`}
              style={{ width: `${(timeLeft / 15) * 100}%` }}
            />
          </div>

          {/* QUESTION TEXT */}
          <div className="py-2">
            <h2 className="text-xl md:text-2xl font-bold dark:text-white text-neutral-900 leading-snug">
              {currentQuestion.question}
            </h2>
          </div>

          {/* OPTIONS GRID */}
          <div className="grid grid-cols-1 gap-3.5">
            {currentQuestion.options.map((optionText, optIdx) => {
              const isSelected = selectedOption === optIdx;
              const isCorrect = optIdx === currentQuestion.correctIndex;
              const answered = selectedOption !== null;

              let cardStyle =
                'dark:bg-white/5 bg-neutral-50 dark:border-white/10 border-neutral-200 hover:dark:bg-white/10 hover:bg-neutral-100 dark:text-neutral-200 text-neutral-800';

              if (answered) {
                if (isCorrect) {
                  cardStyle =
                    'dark:bg-emerald-500/20 bg-emerald-50 border-emerald-500 dark:text-emerald-300 text-emerald-900 font-bold';
                } else if (isSelected && !isCorrect) {
                  cardStyle =
                    'dark:bg-red-500/20 bg-red-50 border-red-500 dark:text-red-300 text-red-900';
                } else {
                  cardStyle =
                    'dark:bg-white/5 bg-neutral-50 dark:border-white/5 border-neutral-200 opacity-60 dark:text-neutral-400 text-neutral-500';
                }
              }

              return (
                <button
                  key={optIdx}
                  onClick={() => handleSelectOption(optIdx)}
                  disabled={answered}
                  className={`w-full p-4 rounded-2xl border text-left transition-all duration-200 flex items-center justify-between gap-4 shadow-sm ${cardStyle}`}
                >
                  <div className="flex items-center gap-3.5">
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-sm shrink-0 transition-colors ${
                        answered && isCorrect
                          ? 'bg-emerald-500 text-white'
                          : answered && isSelected && !isCorrect
                          ? 'bg-red-500 text-white'
                          : 'dark:bg-black/30 bg-white border dark:border-white/10 border-neutral-300 text-neutral-600 dark:text-neutral-300'
                      }`}
                    >
                      {OPTION_LABELS[optIdx]}
                    </span>
                    <span className="text-base font-medium leading-relaxed">{optionText}</span>
                  </div>

                  {answered && isCorrect && (
                    <CheckCircle2 size={22} className="text-emerald-500 shrink-0 animate-in zoom-in" />
                  )}
                  {answered && isSelected && !isCorrect && (
                    <XCircle size={22} className="text-red-500 shrink-0 animate-in zoom-in" />
                  )}
                </button>
              );
            })}
          </div>

          {/* TIMEOUT NOTIFICATION */}
          {selectedOption === -1 && (
            <div className="p-3.5 rounded-2xl bg-red-500/15 border border-red-500/30 text-red-400 text-xs font-semibold flex items-center gap-2">
              <Clock size={16} /> 15 saniyelik cevap süresi dolduğu için bu soru cevapsız sayıldı.
            </div>
          )}

          {/* NEXT / SUBMIT BUTTON */}
          {selectedOption !== null && (
            <div className="pt-4 flex justify-end">
              <button
                onClick={handleNext}
                disabled={submitting}
                className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-base flex items-center gap-2 transition-all hover:scale-105 active:scale-95"
              >
                <span>{currentIndex < questions.length - 1 ? 'Sonraki Soru' : 'Sonuçları Gör'}</span>
                <ArrowRight size={18} />
              </button>
            </div>
          )}
        </div>
      )}

      {/* FINAL RESULTS VIEW */}
      {results && !disqualified && (
        <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-6 md:p-10 backdrop-blur-xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          {/* CELEBRATION HEADER */}
          <div className="text-center space-y-4">
            <div className="inline-flex p-4 rounded-full bg-gradient-to-tr from-blue-500 to-blue-600 text-white">
              <Trophy size={40} />
            </div>

            <h2 className="text-3xl font-black dark:text-white text-neutral-900">
              Quiz Tamamlandı!
            </h2>

            {results.dailyTaskCompleted && (
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-sm font-bold animate-pulse">
                <Award size={18} /> 🎉 Günlük Quiz Görevi Tamamlandı! (+{results.dailyTaskPoints} XP)
              </div>
            )}
          </div>

          {/* STATS CARDS */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 text-center">
              <span className="text-xs text-neutral-400 block font-medium">Doğru Sayısı</span>
              <span className="text-2xl font-black text-violet-500 dark:text-violet-400">
                {results.correctCount} / {results.totalQuestions}
              </span>
            </div>

            <div className="p-4 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 text-center">
              <span className="text-xs text-neutral-400 block font-medium">Başarı Oranı</span>
              <span className="text-2xl font-black text-blue-500 dark:text-blue-400">
                %{results.accuracyPercentage}
              </span>
            </div>

            <div className="p-4 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 text-center">
              <span className="text-xs text-neutral-400 block font-medium">Quiz Puanı</span>
              <span className="text-2xl font-black text-orange-500 dark:text-orange-400">
                +{results.earnedQuizScore} XP
              </span>
            </div>

            <div className="p-4 rounded-2xl dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 text-center">
              <span className="text-xs text-neutral-400 block font-medium">Toplam Kazanılan</span>
              <span className="text-2xl font-black text-neutral-500 dark:text-neutral-400">
                +{results.totalPointsEarned} Puan
              </span>
            </div>
          </div>

          {/* QUESTION REVIEW ACCORDION */}
          <div className="space-y-4">
            <h3 className="font-bold text-lg dark:text-white text-neutral-900 flex items-center gap-2">
              <BookOpen size={20} className="text-blue-500" /> Soru Detayları ve AI Açıklamaları
            </h3>

            <div className="space-y-3">
              {questions.map((q, idx) => {
                const userAns = userAnswers[idx];
                const isCorrect = userAns === q.correctIndex;
                const isExpanded = expandedReviewIndex === idx;

                return (
                  <div
                    key={q.id}
                    className="rounded-2xl border dark:border-white/10 border-neutral-200 overflow-hidden dark:bg-white/5 bg-neutral-50"
                  >
                    <button
                      onClick={() => setExpandedReviewIndex(isExpanded ? null : idx)}
                      className="w-full p-4 text-left flex items-center justify-between gap-3 hover:dark:bg-white/5 hover:bg-neutral-100 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        {isCorrect ? (
                          <CheckCircle2 size={20} className="text-emerald-500 shrink-0" />
                        ) : (
                          <XCircle size={20} className="text-red-500 shrink-0" />
                        )}
                        <span className="font-bold text-sm dark:text-white text-neutral-900 line-clamp-1">
                          Soru {idx + 1}: {q.question}
                        </span>
                      </div>

                      {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </button>

                    {isExpanded && (
                      <div className="p-4 border-t dark:border-white/10 border-neutral-200 space-y-3 dark:bg-black/20 bg-white">
                        <div className="space-y-1.5 text-xs">
                          {q.options.map((opt, optIdx) => (
                            <div
                              key={optIdx}
                              className={`p-2 rounded-xl border flex items-center justify-between ${
                                optIdx === q.correctIndex
                                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 font-bold'
                                  : optIdx === userAns
                                  ? 'bg-red-500/10 border-red-500/30 text-red-400'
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

                        <div className="p-3 rounded-xl dark:bg-purple-950/20 bg-purple-50 border border-purple-500/20 text-xs text-purple-300">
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
          <div className="pt-4 flex flex-col sm:flex-row justify-center items-center gap-4">
            <button
              onClick={fetchQuestions}
              className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-600 hover:from-blue-500 hover:to-blue-500 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all hover:scale-105 active:scale-95"
            >
              <RotateCcw size={16} /> Yeni Quiz Başlat
            </button>

            <Link
              href="/topluluk"
              className="w-full sm:w-auto px-6 py-3.5 rounded-2xl dark:bg-white/10 bg-black/10 hover:dark:bg-white/20 hover:bg-black/20 text-neutral-900 dark:text-white font-bold text-sm flex items-center justify-center gap-2 transition-all"
            >
              Topluluk Akışına Dön
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
