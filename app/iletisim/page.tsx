"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import MDEditor from "@uiw/react-md-editor";
import { motion } from "framer-motion";
import { useTheme } from "next-themes";
import {
  AlertOctagon,
  ChevronRight,
  Clock,
  Inbox,
  Lightbulb,
  Loader2,
  Lock,
  MessageCircle,
  MessageSquareText,
  Send,
  ShieldCheck,
} from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

const CARD = "border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]";

const ALL_CATEGORIES = [
  { value: "GENERAL", label: "Genel", icon: MessageCircle },
  { value: "FEEDBACK", label: "Geri bildirim", icon: MessageSquareText },
  { value: "REQUEST", label: "İstek", icon: Lightbulb },
  { value: "COMPLAINT", label: "Şikayet", icon: AlertOctagon },
];
const PUBLIC_CATEGORIES = ALL_CATEGORIES.filter((c) => c.value !== "GENERAL");

const field =
  "h-12 w-full rounded-[14px] bg-black/[0.04] px-4 text-[16px] outline-none ring-blue-500/40 transition placeholder:text-neutral-400 focus:bg-white focus:ring-2 dark:bg-white/[0.06] dark:focus:bg-white/[0.08]";

export default function ContactPage() {
  const { data: session } = useSession();
  const { toast } = useToast();
  const { resolvedTheme } = useTheme();
  // Tema yalnızca istemcide bilinir; hidrasyon uyuşmazlığını önlemek için yüklendikten sonra uygula
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const editorMode = mounted && resolvedTheme === "dark" ? "dark" : "light";
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sentId, setSentId] = useState<string | null>(null);

  const availableCategories = session ? ALL_CATEGORIES : PUBLIC_CATEGORIES;
  const defaultCategory = session ? "GENERAL" : "FEEDBACK";

  const [formData, setFormData] = useState({ title: "", category: defaultCategory, content: "", name: "", email: "" });

  // ?konu=… ile gelindiyse (ör. API planı yükseltme) başlığı doldur, türü "İstek" yap
  useEffect(() => {
    const konu = new URLSearchParams(window.location.search).get("konu");
    if (konu) setFormData((f) => ({ ...f, title: konu.slice(0, 140), category: "REQUEST" }));
  }, []);

  // Oturum sonradan yüklendiğinde isim/e-posta ve varsayılan kategoriyi doldur
  useEffect(() => {
    if (!session?.user) return;
    setFormData((f) => ({
      ...f,
      name: session.user?.name || f.name,
      email: session.user?.email || f.email,
      category: f.category === "FEEDBACK" && !f.title && !f.content ? "GENERAL" : f.category,
    }));
  }, [session?.user]);

  const lockedName = !!session?.user?.name;
  const lockedEmail = !!session?.user?.email;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.content.trim() || !formData.name.trim() || !formData.email.trim()) {
      toast({ title: "Eksik bilgi", description: "Lütfen tüm alanları doldurun.", variant: "destructive" });
      return;
    }
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      if (!response.ok) throw new Error("Mesaj gönderilemedi");
      const data = await response.json();
      setSentId(String(data.id).slice(-8));
      toast({ title: "Mesajın gönderildi", description: `Takip numaran: ${String(data.id).slice(-8)}` });
      setFormData((f) => ({ ...f, title: "", content: "", category: defaultCategory }));
    } catch (error) {
      console.error("Contact form error:", error);
      toast({ title: "Gönderilemedi", description: "Mesaj gönderilirken bir hata oluştu.", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-[83rem] px-5 pb-28 lg:px-6">
      <header className="mb-10">
        <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-blue-600 dark:text-blue-400">İletişim</p>
        <h1 className="mt-1 text-[40px] font-semibold leading-[1.05] tracking-[-0.045em] sm:text-[52px]">Bize yazın.</h1>
        <p className="mt-2 max-w-xl text-[17px] text-neutral-500 dark:text-neutral-400">Görüş, öneri ve isteklerinizi okuyoruz; genellikle 24–48 saat içinde dönüyoruz.</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <motion.form
          onSubmit={handleSubmit}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className={`flex flex-col gap-6 rounded-[28px] p-5 sm:p-7 lg:col-span-2 ${CARD}`}
        >
          {sentId && (
            <div className="flex items-center gap-3 rounded-2xl bg-[#30d158]/10 px-4 py-3 text-[14.5px] text-[#248a3d] dark:text-[#30d158]">
              <ShieldCheck className="size-5 shrink-0" />
              <span>
                Mesajın alındı. Takip numaran <span className="font-semibold tabular-nums">#{sentId}</span>
                {session && (
                  <>
                    {" · "}
                    <Link href="/iletisim/mesajlarim" className="font-medium underline-offset-2 hover:underline">Mesajlarım</Link>
                  </>
                )}
              </span>
            </div>
          )}

          {/* Kategori */}
          <fieldset>
            <legend className="mb-2 px-1 text-[13px] font-medium text-neutral-500">Konu türü</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {availableCategories.map((cat) => {
                const on = formData.category === cat.value;
                return (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => setFormData({ ...formData, category: cat.value })}
                    aria-pressed={on}
                    className={`press flex h-12 items-center justify-center gap-2 rounded-[14px] text-[14.5px] font-medium transition-colors ${
                      on
                        ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                        : "bg-black/[0.04] text-neutral-600 hover:bg-black/[0.07] dark:bg-white/[0.06] dark:text-neutral-300"
                    }`}
                  >
                    <cat.icon className="size-4" /> {cat.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Başlık */}
          <label className="block">
            <span className="mb-2 block px-1 text-[13px] font-medium text-neutral-500">Başlık</span>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="Mesajınızın konusu"
              maxLength={140}
              required
              className={field}
            />
          </label>

          {/* İsim ve e-posta */}
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { k: "name" as const, label: "İsim", type: "text", ph: "Adınız Soyadınız", locked: lockedName },
              { k: "email" as const, label: "E-posta", type: "email", ph: "ornek@email.com", locked: lockedEmail },
            ].map((f) => (
              <label key={f.k} className="block">
                <span className="mb-2 flex items-center gap-1.5 px-1 text-[13px] font-medium text-neutral-500">
                  {f.label}
                  {f.locked && <Lock className="size-3" />}
                </span>
                <input
                  type={f.type}
                  value={formData[f.k]}
                  onChange={(e) => setFormData({ ...formData, [f.k]: e.target.value })}
                  placeholder={f.ph}
                  required
                  readOnly={f.locked}
                  className={`${field} ${f.locked ? "cursor-default text-neutral-500" : ""}`}
                />
              </label>
            ))}
          </div>
          {(lockedName || lockedEmail) && <p className="-mt-3 px-1 text-[12.5px] text-neutral-400">Hesabındaki bilgiler otomatik dolduruldu.</p>}

          {/* Mesaj */}
          <div>
            <span className="mb-2 flex items-center justify-between px-1 text-[13px] font-medium text-neutral-500">
              Mesaj
              <span className="font-normal text-neutral-400">Markdown destekler</span>
            </span>
            <div className="overflow-hidden rounded-[16px] border border-black/[0.08] dark:border-white/[0.1] [&_.w-md-editor]:!rounded-none [&_.w-md-editor]:!border-0 [&_.w-md-editor]:!bg-transparent [&_.w-md-editor]:!shadow-none [&_.w-md-editor-toolbar]:!border-black/[0.06] [&_.w-md-editor-toolbar]:!bg-black/[0.02] dark:[&_.w-md-editor-toolbar]:!border-white/[0.07] dark:[&_.w-md-editor-toolbar]:!bg-white/[0.03]">
              <MDEditor
                value={formData.content}
                onChange={(value) => setFormData({ ...formData, content: value || "" })}
                preview="edit"
                data-color-mode={editorMode}
                height={280}
                textareaProps={{ placeholder: "Bize ne söylemek istersin?" }}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="press inline-flex h-12 items-center justify-center gap-2 rounded-full bg-blue-600 px-6 text-[15px] font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-60 sm:self-end"
          >
            {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
            {isSubmitting ? "Gönderiliyor" : "Gönder"}
          </button>
        </motion.form>

        <aside className="flex flex-col gap-3 lg:sticky lg:top-24 lg:self-start">
          {session && (
            <Link href="/iletisim/mesajlarim" className={`group flex items-center gap-3 rounded-[22px] p-5 transition-colors hover:bg-black/[0.015] dark:hover:bg-white/[0.05] ${CARD}`}>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-600/10 text-blue-600 dark:text-blue-400">
                <Inbox className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold">Mesajlarım</span>
                <span className="block text-[13px] text-neutral-500">Gönderdiklerini ve yanıtları takip et</span>
              </span>
              <ChevronRight className="size-4 text-neutral-400 transition-transform group-hover:translate-x-0.5" />
            </Link>
          )}
          <div className={`rounded-[22px] p-5 ${CARD}`}>
            <p className="flex items-center gap-2 text-[15px] font-semibold"><Clock className="size-4 text-neutral-400" /> Yanıt süresi</p>
            <p className="mt-1.5 text-[14px] leading-relaxed text-neutral-500">Mesajlarınıza genellikle 24–48 saat içinde yanıt vermeye çalışıyoruz.</p>
          </div>
          <div className={`rounded-[22px] p-5 ${CARD}`}>
            <p className="flex items-center gap-2 text-[15px] font-semibold"><ShieldCheck className="size-4 text-neutral-400" /> Gizlilik</p>
            <p className="mt-1.5 text-[14px] leading-relaxed text-neutral-500">
              Bilgileriniz yalnızca size dönüş yapmak için kullanılır.{" "}
              <Link href="/gizlilik-politikasi" className="text-blue-600 hover:underline dark:text-blue-400">Gizlilik politikası</Link>
            </p>
          </div>
          {!session && (
            <div className="rounded-[22px] bg-black/[0.03] p-5 text-[14px] leading-relaxed text-neutral-500 dark:bg-white/[0.05]">
              Giriş yaparsan mesajlarını ve yanıtları tek yerden takip edebilirsin.
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
