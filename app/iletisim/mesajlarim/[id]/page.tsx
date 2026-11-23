"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import MDEditor from "@uiw/react-md-editor";
import toast from "react-hot-toast";
import { motion } from "framer-motion";
import { useTheme } from "next-themes";
import { AlertCircle, ArrowUp, Check, CheckCircle, ChevronLeft, Clock, Copy, Loader2, Plus } from "lucide-react";

interface ContactMessage {
  id: string;
  content: string;
  isFromUser: boolean;
  authorName: string;
  authorEmail: string;
  createdAt: string;
}

interface ContactDetail {
  id: string;
  title: string;
  category: string;
  status: string;
  name: string;
  email: string;
  content: string;
  createdAt: string;
  messages: ContactMessage[];
}

const CARD = "border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]";

const STATUS = {
  OPEN: { label: "Açık", dot: "bg-[#30d158]", tone: "text-[#248a3d] dark:text-[#30d158]" },
  IN_PROGRESS: { label: "İşlemde", dot: "bg-amber-500", tone: "text-amber-600 dark:text-amber-400" },
  CLOSED: { label: "Kapalı", dot: "bg-neutral-400", tone: "text-neutral-500" },
} as const;

const CATEGORY_LABELS: Record<string, string> = {
  FEEDBACK: "Geri bildirim",
  COMPLAINT: "Şikayet",
  REQUEST: "İstek",
  GENERAL: "Genel",
};

const MD = "md-bubble";

export default function MyContactDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = React.use(params);
  const { data: session, status } = useSession();
  const router = useRouter();
  const { resolvedTheme } = useTheme();
  // Tema yalnızca istemcide bilinir; hidrasyon uyuşmazlığını önlemek için yüklendikten sonra uygula
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const editorMode = mounted && resolvedTheme === "dark" ? "dark" : "light";

  const [contact, setContact] = useState<ContactDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [replyContent, setReplyContent] = useState("");
  const [copied, setCopied] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const fetchContact = React.useCallback(async () => {
    try {
      const response = await fetch(`/api/contact/${resolvedParams.id}`);
      if (response.ok) {
        setContact(await response.json());
      } else if (response.status === 403) {
        toast.error("Bu mesaja erişim yetkiniz yok");
        router.push("/iletisim/mesajlarim");
      } else {
        throw new Error("Veri yüklenemedi");
      }
    } catch (error) {
      console.error("Error fetching contact:", error);
      toast.error("Mesaj detayı yüklenirken hata oluştu");
      router.push("/iletisim/mesajlarim");
    } finally {
      setLoading(false);
    }
  }, [resolvedParams.id, router]);

  useEffect(() => {
    if (status === "loading") return;
    if (!session?.user) {
      router.push("/");
      return;
    }
    fetchContact();
  }, [session, status, router, fetchContact]);

  useEffect(() => {
    if (contact) messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [contact?.messages.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const sendReply = async () => {
    if (!replyContent.trim()) return;
    try {
      setIsSubmitting(true);
      const response = await fetch(`/api/contact/${resolvedParams.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: replyContent, isFromUser: true }),
      });
      if (!response.ok) throw new Error("Yanıt gönderilemedi");
      toast.success("Yanıt gönderildi");
      setReplyContent("");
      await fetchContact();
    } catch (error) {
      console.error("Error sending reply:", error);
      toast.error("Yanıt gönderilirken hata oluştu");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopy = () => {
    if (!contact) return;
    navigator.clipboard.writeText(contact.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const fmt = (d: string) => new Date(d).toLocaleString("tr-TR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

  if (status === "loading" || loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="size-7 animate-spin text-neutral-400" />
      </div>
    );
  }

  if (!contact) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-3 px-5 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-black/[0.04] text-neutral-400 dark:bg-white/[0.06]">
          <AlertCircle className="size-6" />
        </span>
        <h1 className="text-[22px] font-semibold tracking-[-0.02em]">Mesaj bulunamadı</h1>
        <p className="text-[15px] text-neutral-500">Bu kayıt bulunamadı veya erişim yetkin yok.</p>
        <Link href="/iletisim/mesajlarim" className="press mt-2 inline-flex h-10 items-center rounded-full bg-neutral-900 px-5 text-[14px] font-medium text-white dark:bg-white dark:text-neutral-900">
          Mesajlarıma dön
        </Link>
      </div>
    );
  }

  const s = STATUS[contact.status as keyof typeof STATUS] || STATUS.OPEN;
  const answered = contact.messages.some((m) => !m.isFromUser);
  const steps = [
    { label: "Oluşturuldu", done: true },
    { label: "Değerlendiriliyor", done: contact.status !== "OPEN" || contact.messages.length > 0 },
    { label: "Sonuçlandı", done: contact.status === "CLOSED" },
  ];

  const bubble = (mine: boolean, author: string, content: string, at: string, key: string, first = false) => (
    <motion.div key={key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
      <span className="mb-1 px-3 text-[12px] text-neutral-400">
        {mine ? "Sen" : author}
        {!mine && <span className="ml-1.5 rounded-full bg-blue-600/10 px-1.5 py-px text-[10.5px] font-medium text-blue-600 dark:text-blue-400">Destek</span>}
        {first && <span className="ml-1.5">· ilk mesaj</span>}
      </span>
      <div
        className={`max-w-[88%] select-text overflow-x-auto rounded-[20px] px-4 py-2.5 sm:max-w-[75%] ${MD} ${
          mine ? "md-on-color rounded-br-md bg-blue-600 text-white" : "rounded-bl-md bg-black/[0.05] text-neutral-900 dark:bg-white/[0.08] dark:text-white"
        }`}
      >
        <MDEditor.Markdown source={content} />
      </div>
      <span className="mt-1 px-3 text-[11px] tabular-nums text-neutral-400">{fmt(at)}</span>
    </motion.div>
  );

  return (
    <div className="mx-auto max-w-[83rem] px-5 pb-28 lg:px-6">
      <Link href="/iletisim/mesajlarim" className="mb-4 inline-flex items-center gap-1 text-[15px] text-blue-600 hover:underline dark:text-blue-400">
        <ChevronLeft className="size-4" /> Mesajlarım
      </Link>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <header className="mb-6">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-neutral-500">
              <span className={`inline-flex items-center gap-1.5 font-medium ${s.tone}`}>
                <span className={`size-2 rounded-full ${s.dot}`} /> {s.label}
              </span>
              <span>·</span>
              <span>{CATEGORY_LABELS[contact.category] || contact.category}</span>
            </div>
            <h1 className="mt-1.5 text-balance text-[30px] font-semibold leading-tight tracking-[-0.035em] sm:text-[36px]">{contact.title}</h1>
          </header>

          {/* Konuşma */}
          <div className={`rounded-[24px] p-4 sm:p-6 ${CARD}`}>
            <div className="flex max-h-[60vh] min-h-[16rem] flex-col gap-4 overflow-y-auto pr-1">
              {bubble(true, contact.name, contact.content, contact.createdAt, "first", true)}
              {contact.messages.map((m) => bubble(m.isFromUser, m.authorName, m.content, m.createdAt, m.id))}
              {contact.status !== "CLOSED" && !answered && (
                <div className="mx-auto mt-2 flex items-center gap-2 rounded-full bg-black/[0.04] px-3.5 py-1.5 text-[12.5px] text-neutral-500 dark:bg-white/[0.06]">
                  <Clock className="size-3.5" /> Değerlendiriliyor · genellikle 24–48 saat
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Yanıt */}
            {contact.status !== "CLOSED" ? (
              <div className="mt-4 border-t border-black/[0.06] pt-4 dark:border-white/[0.07]">
                <div className="overflow-hidden rounded-[18px] border border-black/[0.08] focus-within:border-blue-500/50 dark:border-white/[0.1] [&_.w-md-editor]:!rounded-none [&_.w-md-editor]:!border-0 [&_.w-md-editor]:!bg-transparent [&_.w-md-editor]:!shadow-none [&_.w-md-editor-toolbar]:!border-black/[0.06] [&_.w-md-editor-toolbar]:!bg-black/[0.02] dark:[&_.w-md-editor-toolbar]:!border-white/[0.07] dark:[&_.w-md-editor-toolbar]:!bg-white/[0.03]">
                  <MDEditor
                    value={replyContent}
                    onChange={(val) => setReplyContent(val || "")}
                    preview="edit"
                    data-color-mode={editorMode}
                    height={160}
                    textareaProps={{ placeholder: "Yanıtını yaz…" }}
                  />
                </div>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <span className="text-[12.5px] text-neutral-400">Markdown destekler</span>
                  <div className="flex gap-2">
                    {replyContent && (
                      <button type="button" onClick={() => setReplyContent("")} disabled={isSubmitting} className="press inline-flex h-10 items-center rounded-full px-4 text-[14px] font-medium text-neutral-500 hover:bg-black/[0.04] dark:hover:bg-white/[0.06]">
                        Temizle
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={sendReply}
                      disabled={isSubmitting || !replyContent.trim()}
                      className="press inline-flex h-10 items-center gap-2 rounded-full bg-blue-600 px-5 text-[14px] font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
                    >
                      {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : <ArrowUp className="size-4" />}
                      Gönder
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-4 flex flex-col items-center gap-2 border-t border-black/[0.06] pt-5 text-center dark:border-white/[0.07]">
                <CheckCircle className="size-6 text-neutral-400" />
                <p className="text-[15px] font-semibold">Bu talep kapatıldı</p>
                <p className="max-w-sm text-[13.5px] text-neutral-500">Sonuçlanan konuşmalara yeni yanıt eklenemez.</p>
                <Link href="/iletisim" className="press mt-2 inline-flex h-10 items-center gap-1.5 rounded-full bg-neutral-900 px-5 text-[14px] font-medium text-white dark:bg-white dark:text-neutral-900">
                  <Plus className="size-4" /> Yeni talep
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Ayrıntılar */}
        <aside className="flex flex-col gap-3 lg:sticky lg:top-24 lg:self-start">
          <div className={`divide-y divide-black/[0.06] rounded-[22px] text-[14.5px] dark:divide-white/[0.07] ${CARD}`}>
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="text-neutral-500">Takip no</span>
              <button type="button" onClick={handleCopy} className="inline-flex items-center gap-1.5 font-mono font-medium hover:text-blue-600 dark:hover:text-blue-400" title="Kopyala">
                #{contact.id.slice(-8).toUpperCase()}
                {copied ? <Check className="size-3.5 text-[#30d158]" /> : <Copy className="size-3.5 text-neutral-400" />}
              </button>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="text-neutral-500">Gönderilme</span>
              <span className="text-right font-medium">{fmt(contact.createdAt)}</span>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="text-neutral-500">Mesaj</span>
              <span className="font-medium tabular-nums">{contact.messages.length + 1}</span>
            </div>
          </div>

          <div className={`rounded-[22px] p-5 ${CARD}`}>
            <p className="mb-4 text-[13px] font-semibold uppercase tracking-[0.06em] text-neutral-500">Aşamalar</p>
            <ol className="flex flex-col">
              {steps.map((st, i) => (
                <li key={st.label} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <span className={`flex size-6 items-center justify-center rounded-full text-[11px] font-semibold ${st.done ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" : "bg-black/[0.06] text-neutral-400 dark:bg-white/[0.08]"}`}>
                      {st.done ? <Check className="size-3.5" /> : i + 1}
                    </span>
                    {i < steps.length - 1 && <span className={`my-1 h-6 w-px ${steps[i + 1].done ? "bg-neutral-900 dark:bg-white" : "bg-black/[0.1] dark:bg-white/[0.12]"}`} />}
                  </div>
                  <span className={`pt-0.5 text-[14.5px] ${st.done ? "font-medium" : "text-neutral-400"}`}>{st.label}</span>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}
