"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Send, Mail, Tag, Loader2, MessageSquare, UserRound, CircleDot, Clock, CheckCircle2, Copy } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { Segmented, Pill, LoadingState, EmptyState, btn } from "@/components/admin/list-kit";
import { cn } from "@/lib/utils";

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
  user?: { id: string; name: string; email: string };
  messages: ContactMessage[];
}

const CATEGORY: Record<string, string> = {
  FEEDBACK: "Geri bildirim",
  COMPLAINT: "Şikâyet",
  REQUEST: "İstek",
  GENERAL: "Genel",
};

const QUICK_REPLIES = [
  "Merhaba, mesajınız için teşekkürler. Konuyu inceliyoruz, en kısa sürede dönüş yapacağız.",
  "Sorun giderildi. Tekrar denediğinizde bir aksaklık olursa lütfen bize yazın.",
  "Öneriniz için teşekkürler! Ekibimizle değerlendirip yol haritamıza ekleyeceğiz.",
];

const fmt = (d: string) => new Date(d).toLocaleString("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default function ContactDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = React.use(params);
  const router = useRouter();
  const { toast } = useToast();
  const [contact, setContact] = useState<ContactDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [reply, setReply] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  const fetchContact = useCallback(async () => {
    try {
      const res = await fetch(`/api/contact/${id}`);
      if (!res.ok) throw new Error();
      setContact(await res.json());
    } catch {
      toast({ variant: "destructive", title: "Talep yüklenemedi" });
    } finally {
      setLoading(false);
    }
  }, [id, toast]);

  useEffect(() => {
    fetchContact();
  }, [fetchContact]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [contact?.messages.length]);

  const send = async () => {
    if (!reply.trim()) return;
    setSending(true);
    try {
      const res = await fetch(`/api/contact/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: reply.trim(), isFromUser: false }),
      });
      if (!res.ok) throw new Error();
      setReply("");
      toast({ title: "Yanıt gönderildi", description: "Kullanıcı bildirim alacak." });
      fetchContact();
    } catch {
      toast({ variant: "destructive", title: "Yanıt gönderilemedi" });
    } finally {
      setSending(false);
    }
  };

  const setStatus = async (status: string) => {
    if (!contact || status === contact.status) return;
    const prev = contact.status;
    setContact({ ...contact, status });
    try {
      const res = await fetch(`/api/contact/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error();
      toast({ title: "Durum güncellendi" });
    } catch {
      setContact((c) => (c ? { ...c, status: prev } : c));
      toast({ variant: "destructive", title: "Durum güncellenemedi" });
    }
  };

  if (loading) return <LoadingState text="Talep yükleniyor…" />;
  if (!contact)
    return (
      <EmptyState icon={MessageSquare} title="Talep bulunamadı" action={<button onClick={() => router.push("/admin/manage/contacts")} className={btn.secondary}>Taleplere dön</button>} />
    );

  // İlk mesaj formdan gelir; sonrakiler yazışmalar
  const thread: { id: string; fromUser: boolean; author: string; content: string; at: string }[] = [
    { id: "first", fromUser: true, author: contact.name, content: contact.content, at: contact.createdAt },
    ...contact.messages.map((m) => ({ id: m.id, fromUser: m.isFromUser, author: m.authorName, content: m.content, at: m.createdAt })),
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      {/* Yazışma */}
      <div className="flex min-h-[70vh] flex-col overflow-hidden rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]">
        <header className="flex flex-col gap-3 border-b border-black/[0.05] px-5 py-4 dark:border-white/[0.06] sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h1 className="truncate text-[20px] font-semibold tracking-[-0.02em]">{contact.title}</h1>
            <p className="text-[12.5px] text-neutral-500">{thread.length} mesaj · {fmt(contact.createdAt)} tarihinde açıldı</p>
          </div>
          <Segmented
            layoutId="contact-status"
            value={contact.status}
            onChange={setStatus}
            options={[
              { value: "OPEN", label: "Açık" },
              { value: "IN_PROGRESS", label: "İşlemde" },
              { value: "CLOSED", label: "Kapalı" },
            ]}
          />
        </header>

        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-5 sm:px-6">
          {thread.map((m, i) => {
            const showAuthor = i === 0 || thread[i - 1].fromUser !== m.fromUser;
            return (
              <div key={m.id} className={cn("flex flex-col", m.fromUser ? "items-start" : "items-end")}>
                {showAuthor && <span className="mb-1 px-3 text-[11.5px] text-neutral-400">{m.fromUser ? m.author : `${m.author || "Destek"} · Yönetici`}</span>}
                <div
                  className={cn(
                    "max-w-[85%] whitespace-pre-wrap break-words rounded-[20px] px-4 py-2.5 text-[14.5px] leading-relaxed sm:max-w-[70%]",
                    m.fromUser ? "rounded-bl-md bg-black/[0.05] text-neutral-900 dark:bg-white/[0.08] dark:text-neutral-100" : "rounded-br-md bg-blue-600 text-white"
                  )}
                >
                  {m.content}
                </div>
                <span className="mt-1 px-3 text-[11px] tabular-nums text-neutral-400">{fmt(m.at)}</span>
              </div>
            );
          })}
          <div ref={endRef} />
        </div>

        {/* Yanıt kutusu */}
        <div className="border-t border-black/[0.05] p-3 dark:border-white/[0.06]">
          {contact.status === "CLOSED" ? (
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-black/[0.03] px-4 py-3 text-[13.5px] text-neutral-500 dark:bg-white/[0.04]">
              Bu talep kapalı.
              <button onClick={() => setStatus("OPEN")} className={btn.ghost}>Yeniden aç</button>
            </div>
          ) : (
            <>
              <div className="no-scrollbar mb-2 flex gap-1.5 overflow-x-auto">
                {QUICK_REPLIES.map((q) => (
                  <button key={q} onClick={() => setReply(q)} className="shrink-0 rounded-full bg-black/[0.04] px-3 py-1.5 text-[12px] text-neutral-600 hover:bg-black/[0.07] dark:bg-white/[0.06] dark:text-neutral-300">
                    {q.slice(0, 38)}…
                  </button>
                ))}
              </div>
              <div className="flex items-end gap-2">
                <textarea
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send();
                  }}
                  rows={Math.min(6, Math.max(1, reply.split("\n").length))}
                  placeholder="Yanıt yazın… (göndermek için ⌘/Ctrl + Enter)"
                  className="max-h-48 min-h-11 flex-1 resize-none rounded-[22px] border border-black/[0.08] bg-white px-4 py-2.5 text-[14.5px] outline-none ring-blue-500/30 focus:border-blue-500/50 focus:ring-4 dark:border-white/10 dark:bg-white/[0.04]"
                />
                <button
                  onClick={send}
                  disabled={sending || !reply.trim()}
                  aria-label="Gönder"
                  className="press flex size-11 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-40"
                >
                  {sending ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-[18px]" />}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Bilgi paneli */}
      <aside className="space-y-4">
        <div className="rounded-[22px] border border-black/[0.06] bg-white p-5 dark:border-white/[0.07] dark:bg-white/[0.03]">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-full bg-black/[0.05] text-[16px] font-semibold dark:bg-white/[0.08]">{contact.name.charAt(0)}</span>
            <div className="min-w-0">
              <p className="truncate text-[15px] font-semibold">{contact.name}</p>
              <p className="truncate text-[12.5px] text-neutral-500">{contact.email}</p>
            </div>
          </div>
          <dl className="mt-4 space-y-2 text-[13px]">
            <div className="flex items-center justify-between">
              <dt className="flex items-center gap-1.5 text-neutral-500"><Tag className="size-3.5" /> Kategori</dt>
              <dd><Pill>{CATEGORY[contact.category] ?? contact.category}</Pill></dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="flex items-center gap-1.5 text-neutral-500"><CircleDot className="size-3.5" /> Durum</dt>
              <dd>
                {contact.status === "OPEN" ? <Pill tone="good" icon={CircleDot}>Açık</Pill> : contact.status === "IN_PROGRESS" ? <Pill tone="warn" icon={Clock}>İşlemde</Pill> : <Pill icon={CheckCircle2}>Kapalı</Pill>}
              </dd>
            </div>
          </dl>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={`mailto:${contact.email}?subject=${encodeURIComponent(`Re: ${contact.title}`)}`} className={btn.secondary}><Mail className="size-4" /> E-posta</a>
            {contact.user && (
              <Link href={`/admin/manage/users/${contact.user.id}`} className={btn.secondary}><UserRound className="size-4" /> Kullanıcı</Link>
            )}
            <button
              onClick={() => {
                navigator.clipboard?.writeText(contact.email);
                toast({ title: "E-posta kopyalandı" });
              }}
              className={btn.icon}
              title="E-postayı kopyala"
            >
              <Copy className="size-4" />
            </button>
          </div>
        </div>
        {!contact.user && (
          <p className="px-1 text-[12.5px] text-neutral-500">Bu mesaj giriş yapmamış bir ziyaretçiden geldi; yanıtlar yalnızca e-posta ile ulaşabilir.</p>
        )}
      </aside>
    </div>
  );
}
