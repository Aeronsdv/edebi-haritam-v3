"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { motion } from "framer-motion";
import { ChevronRight, Clock, Hash, Inbox, Lock, Mail, PenSquare, Search, X } from "lucide-react";

interface Contact {
  id: string;
  title: string;
  category: string;
  status: string;
  createdAt: string;
  messages: Array<{
    id: string;
    content: string;
    isFromUser: boolean;
    authorName: string;
    createdAt: string;
  }>;
}

const CARD = "border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]";

const STATUS = {
  OPEN: { label: "Açık", dot: "bg-[#30d158]", tone: "text-[#248a3d] dark:text-[#30d158]" },
  IN_PROGRESS: { label: "İşlemde", dot: "bg-amber-500", tone: "text-amber-600 dark:text-amber-400" },
  CLOSED: { label: "Kapalı", dot: "bg-neutral-400", tone: "text-neutral-500" },
} as const;

const CATEGORY: Record<string, string> = {
  FEEDBACK: "Geri bildirim",
  COMPLAINT: "Şikayet",
  REQUEST: "İstek",
  GENERAL: "Genel",
};

const FILTERS = [
  { value: "ALL", label: "Tümü" },
  { value: "OPEN", label: "Açık" },
  { value: "IN_PROGRESS", label: "İşlemde" },
  { value: "CLOSED", label: "Kapalı" },
] as const;

function relTime(d: string) {
  const date = new Date(d);
  const diff = (Date.now() - date.getTime()) / 1000;
  if (diff < 60) return "şimdi";
  if (diff < 3600) return `${Math.floor(diff / 60)} dk`;
  if (diff < 86400) return date.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
  if (diff < 7 * 86400) return date.toLocaleDateString("tr-TR", { weekday: "short" });
  return date.toLocaleDateString("tr-TR", { day: "numeric", month: "short" });
}

export default function MyContactsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  useEffect(() => {
    if (status === "loading") return;
    if (!session?.user) {
      router.push("/");
      return;
    }
    (async () => {
      try {
        setLoading(true);
        const response = await fetch("/api/contact");
        if (!response.ok) throw new Error("Veriler yüklenemedi");
        setContacts(await response.json());
      } catch (error) {
        console.error("Error fetching contacts:", error);
        toast.error("Mesajlar yüklenirken hata oluştu");
      } finally {
        setLoading(false);
      }
    })();
  }, [session, status, router]);

  const counts = {
    ALL: contacts.length,
    OPEN: contacts.filter((c) => c.status === "OPEN").length,
    IN_PROGRESS: contacts.filter((c) => c.status === "IN_PROGRESS").length,
    CLOSED: contacts.filter((c) => c.status === "CLOSED").length,
  } as Record<string, number>;

  const q = searchQuery.trim().toLocaleLowerCase("tr-TR");
  const filtered = contacts.filter(
    (c) =>
      (statusFilter === "ALL" || c.status === statusFilter) &&
      (!q || c.title.toLocaleLowerCase("tr-TR").includes(q) || c.id.toLowerCase().includes(q.replace("#", "")))
  );

  return (
    <div className="mx-auto max-w-[83rem] px-5 pb-28 lg:px-6">
      <header className="mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-blue-600 dark:text-blue-400">İletişim</p>
          <h1 className="mt-1 text-4xl font-semibold tracking-[-0.04em] sm:text-[44px]">Mesajlarım</h1>
          <p className="mt-1 text-[15px] text-neutral-500 dark:text-neutral-400">Gönderdiğin mesajlar ve yanıtlar.</p>
        </div>
        <Link
          href="/iletisim"
          className="press inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-neutral-900 px-5 text-[14px] font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900"
        >
          <PenSquare className="size-4" /> Yeni
        </Link>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="flex h-11 shrink-0 items-center rounded-[16px] bg-black/[0.04] px-3.5 dark:bg-white/[0.06] sm:flex-1">
              <Search className="size-[17px] shrink-0 text-neutral-400" />
              <input
                type="text"
                placeholder="Konu veya takip no"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-[15px] outline-none placeholder:text-neutral-400"
              />
              {searchQuery && (
                <button type="button" onClick={() => setSearchQuery("")} className="flex size-6 items-center justify-center rounded-full bg-black/[0.08] text-neutral-500 dark:bg-white/[0.12]" aria-label="Temizle">
                  <X className="size-3.5" />
                </button>
              )}
            </label>
            <div className="no-scrollbar overflow-x-auto">
              <div className="inline-flex rounded-[14px] bg-black/[0.04] p-1 dark:bg-white/[0.06]">
                {FILTERS.map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => setStatusFilter(f.value)}
                    className={`relative flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] px-3.5 text-[13.5px] font-medium transition-colors ${statusFilter === f.value ? "text-neutral-900 dark:text-white" : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"}`}
                  >
                    {statusFilter === f.value && <motion.span layoutId="inboxFilter" transition={{ type: "spring", stiffness: 500, damping: 38 }} className="absolute inset-0 rounded-[10px] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.1)] dark:bg-white/[0.14]" />}
                    <span className="relative">{f.label}</span>
                    <span className="relative text-[12px] tabular-nums text-neutral-400">{counts[f.value]}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {status === "loading" || loading ? (
            <div className={`divide-y divide-black/[0.06] overflow-hidden rounded-[22px] dark:divide-white/[0.07] ${CARD}`}>
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex gap-3 px-5 py-4">
                  <div className="mt-1.5 size-2 rounded-full bg-black/[0.06] dark:bg-white/[0.08]" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-1/2 animate-pulse rounded bg-black/[0.06] dark:bg-white/[0.08]" />
                    <div className="h-3 w-3/4 animate-pulse rounded bg-black/[0.04] dark:bg-white/[0.05]" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length > 0 ? (
            <ul className={`divide-y divide-black/[0.06] overflow-hidden rounded-[22px] dark:divide-white/[0.07] ${CARD}`}>
              {filtered.map((c, i) => {
                const s = STATUS[c.status as keyof typeof STATUS] || STATUS.OPEN;
                const last = c.messages[c.messages.length - 1];
                const awaitingUs = !!last && last.isFromUser;
                return (
                  <motion.li key={c.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i, 8) * 0.03 }}>
                    <Link href={`/iletisim/mesajlarim/${c.id}`} className="group flex gap-3 px-5 py-4 transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                      <span className={`mt-[7px] size-2 shrink-0 rounded-full ${s.dot}`} aria-hidden />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-3">
                          <h3 className="truncate text-[16px] font-semibold tracking-[-0.01em]">{c.title}</h3>
                          <span className="shrink-0 text-[13px] tabular-nums text-neutral-400">{relTime(last?.createdAt || c.createdAt)}</span>
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-[14.5px] text-neutral-500">
                          {last ? (
                            <>
                              <span className="font-medium text-neutral-700 dark:text-neutral-300">{last.isFromUser ? "Sen" : last.authorName}: </span>
                              {last.content.replace(/[#*_`>]/g, "")}
                            </>
                          ) : (
                            "Yanıt bekleniyor"
                          )}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 text-[12.5px] text-neutral-400">
                          <span className={`font-medium ${s.tone}`}>{s.label}</span>
                          <span>·</span>
                          <span>{CATEGORY[c.category] || c.category}</span>
                          <span>·</span>
                          <span className="font-mono">#{c.id.slice(-8).toUpperCase()}</span>
                          {c.status !== "CLOSED" && awaitingUs && (
                            <>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1"><Clock className="size-3" /> Yanıt bekleniyor</span>
                            </>
                          )}
                        </div>
                      </div>
                      <ChevronRight className="mt-1 size-4 shrink-0 text-neutral-300 transition-transform group-hover:translate-x-0.5 dark:text-neutral-600" />
                    </Link>
                  </motion.li>
                );
              })}
            </ul>
          ) : (
            <div className={`flex flex-col items-center gap-3 rounded-[22px] px-6 py-16 text-center ${CARD}`}>
              <span className="flex size-14 items-center justify-center rounded-full bg-black/[0.04] text-neutral-400 dark:bg-white/[0.06]">
                <Inbox className="size-6" />
              </span>
              <div>
                <h3 className="text-[17px] font-semibold">{contacts.length === 0 ? "Henüz mesajın yok" : "Sonuç yok"}</h3>
                <p className="mt-1 max-w-sm text-[14px] text-neutral-500">
                  {contacts.length === 0 ? "Bize ilk mesajını göndererek başlayabilirsin." : "Arama veya filtreye uygun mesaj bulunamadı."}
                </p>
              </div>
              {contacts.length === 0 ? (
                <Link href="/iletisim" className="press mt-1 inline-flex h-10 items-center gap-2 rounded-full bg-neutral-900 px-5 text-[14px] font-medium text-white dark:bg-white dark:text-neutral-900">
                  <PenSquare className="size-4" /> İlk mesajını gönder
                </Link>
              ) : (
                <button type="button" onClick={() => { setStatusFilter("ALL"); setSearchQuery(""); }} className="text-[14px] font-medium text-blue-600 hover:underline dark:text-blue-400">
                  Filtreleri temizle
                </button>
              )}
            </div>
          )}
        </div>

        <aside className="flex flex-col gap-3 lg:sticky lg:top-24 lg:self-start">
          <div className={`grid grid-cols-3 divide-x divide-black/[0.06] rounded-[22px] py-4 dark:divide-white/[0.07] ${CARD}`}>
            {[
              { v: counts.ALL, l: "Toplam" },
              { v: counts.OPEN + counts.IN_PROGRESS, l: "Aktif" },
              { v: counts.CLOSED, l: "Kapalı" },
            ].map((x) => (
              <div key={x.l} className="px-4 text-center">
                <p className="text-[22px] font-semibold tabular-nums tracking-[-0.02em]">{x.v}</p>
                <p className="text-[12px] text-neutral-500">{x.l}</p>
              </div>
            ))}
          </div>
          <div className={`divide-y divide-black/[0.06] rounded-[22px] dark:divide-white/[0.07] ${CARD}`}>
            {[
              { icon: Clock, t: "Yanıt süresi", d: "Talepler sırayla incelenir; genellikle 24–48 saat içinde dönülür." },
              { icon: Hash, t: "Takip numarası", d: "Her mesaja özel bir kod atanır; aramada kullanabilirsin." },
              { icon: Lock, t: "Kapalı talepler", d: "Çözülüp kapatılan mesajlara yeni yanıt eklenemez." },
              { icon: Mail, t: "Acil durumlar", d: "Acil teknik sorunlar için e-posta ile ulaşabilirsin." },
            ].map((x) => (
              <div key={x.t} className="flex gap-3 p-4">
                <x.icon className="mt-0.5 size-4 shrink-0 text-neutral-400" />
                <div>
                  <p className="text-[14px] font-semibold">{x.t}</p>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-neutral-500">{x.d}</p>
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
