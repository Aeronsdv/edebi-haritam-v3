"use client";

import React, { useState, useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import MDEditor from "@uiw/react-md-editor";
import toast from "react-hot-toast";
import BackButton from "@/components/BackButton";
import { motion } from "framer-motion";
import { 
  MessageCircle, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  Send, 
  Trash2, 
  Plus,
  Copy,
  Check,
  User,
  HelpCircle,
  Inbox
} from "lucide-react";
import { useTheme } from "next-themes";
import { ScrollArea } from "@/components/ui/scroll-area";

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

const STATUS_LABELS = {
  OPEN: { 
    label: "Açık", 
    color: "dark:bg-emerald-500/10 bg-emerald-50 dark:text-emerald-400 text-emerald-700 border-emerald-500/20 dark:border-emerald-500/30", 
    icon: CheckCircle,
    dot: "bg-emerald-500 animate-pulse"
  },
  IN_PROGRESS: { 
    label: "İşlemde", 
    color: "dark:bg-amber-500/10 bg-amber-50 dark:text-amber-400 text-amber-700 border-amber-500/20 dark:border-amber-500/30", 
    icon: Clock,
    dot: "bg-amber-500 animate-pulse"
  },
  CLOSED: { 
    label: "Kapalı", 
    color: "dark:bg-neutral-500/10 bg-neutral-50 dark:text-neutral-400 text-neutral-700 border-neutral-500/20 dark:border-neutral-500/30", 
    icon: AlertCircle,
    dot: "bg-neutral-500"
  },
};

const CATEGORY_LABELS = {
  FEEDBACK: "Geri Bildirim",
  COMPLAINT: "Şikayet",
  REQUEST: "İstek",
  GENERAL: "Genel İletişim",
};

export default function MyContactDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = React.use(params);
  const { data: session, status } = useSession();
  const router = useRouter();
  const { theme } = useTheme();
  
  const [contact, setContact] = useState<ContactDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [replyContent, setReplyContent] = useState("");
  const [copied, setCopied] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (status === "loading") return;
    
    if (!session?.user) {
      router.push("/");
      return;
    }
    fetchContact();
  }, [session, status, resolvedParams.id, router]);

  const fetchContact = async () => {   
    try {
      setLoading(true);
      const response = await fetch(`/api/contact/${resolvedParams.id}`);
      if (response.ok) {
        const data = await response.json();
        setContact(data);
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
  };

  const sendReply = async () => {
    if (!replyContent.trim()) {
      toast.error("Yanıt içeriği boş olamaz");
      return;
    }
    try {
      setIsSubmitting(true);
      const response = await fetch(`/api/contact/${resolvedParams.id}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          content: replyContent,
          isFromUser: true,
        }),
      });

      if (response.ok) {
        toast.success("Yanıt gönderildi");
        setReplyContent("");
        await fetchContact(); // Refresh to show new message
      } else {
        throw new Error("Yanıt gönderilemedi");
      }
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
    toast.success("Takip numarası kopyalandı");
    setTimeout(() => setCopied(false), 2000);
  };

  useEffect(() => {
    if (contact) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [contact?.messages]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("tr-TR", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (status === "loading" || loading) {
    return (
      <div className="flex flex-col justify-center items-center min-h-[70vh] gap-4">
        <div className="relative w-16 h-16">
          <div className="absolute inset-0 rounded-full border-4 border-blue-500/20 animate-pulse"></div>
          <div className="absolute inset-0 rounded-full border-4 border-t-blue-500 animate-spin"></div>
        </div>
        <div className="text-lg font-medium text-muted-foreground animate-pulse">Mesaj yükleniyor...</div>
      </div>
    );
  }

  if (!contact) {
    return (
      <div className="mx-auto max-w-[98.6rem] px-10 max-sm:px-5 pb-24">
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
          <AlertCircle size={64} className="text-rose-500 mb-6 animate-bounce" />
          <h1 className="text-3xl font-extrabold text-foreground mb-3">Mesaj Bulunamadı</h1>
          <p className="dark:text-neutral-400 text-neutral-500 mb-8 max-w-md">
            Aradığınız iletişim kaydı bulunamadı veya bu mesaja erişim yetkiniz bulunmuyor.
          </p>
          <Button 
            onClick={() => router.push("/iletisim/mesajlarim")}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl"
          >
            Mesajlarıma Dön
          </Button>
        </div>
      </div>
    );
  }

  const statusConfig = STATUS_LABELS[contact.status as keyof typeof STATUS_LABELS] || STATUS_LABELS.OPEN;
  const StatusIcon = statusConfig.icon;

  return (
    <div className="mx-auto max-w-[98.6rem] px-10 max-sm:px-5 pb-24 max-2xl:mt-20">
      
      {/* Detail Wrapper Layout */}
      <div className="flex flex-col lg:flex-row gap-8 items-start w-full">
        
        {/* Left Column: Ticket Info & Timeline */}
        <motion.div 
          className="w-full lg:w-1/3 space-y-6 shrink-0 lg:sticky lg:top-24"
          initial={{ opacity: 0, x: -25 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        >
          {/* Back button & Action list */}
          <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-xl p-5 md:p-6 space-y-6">
            <div className="flex items-center gap-3">
              <BackButton fallbackUrl="/iletisim/mesajlarim" />
              <span className="text-sm font-bold dark:text-neutral-300 text-neutral-600">Mesaj Listesi</span>
            </div>

            <div className="space-y-4">
              {/* Status block */}
              <div>
                <p className="text-xs font-semibold dark:text-neutral-400 text-neutral-500 uppercase tracking-wider mb-2">Talep Durumu</p>
                <div className={`flex items-center justify-center gap-2 py-3 rounded-2xl border text-sm font-bold ${statusConfig.color}`}>
                  <span className={`w-2.5 h-2.5 rounded-full ${statusConfig.dot}`} />
                  <StatusIcon size={16} />
                  <span>{statusConfig.label}</span>
                </div>
              </div>

              {/* Detail fields */}
              <div className="pt-2 space-y-3.5 text-sm">
                <div className="flex justify-between items-center py-1.5 border-b border-black/5 dark:border-white/5">
                  <span className="dark:text-neutral-400 text-neutral-500">Kategori:</span>
                  <Badge variant="secondary" className="font-semibold dark:bg-white/10 bg-black/10">
                    {CATEGORY_LABELS[contact.category as keyof typeof CATEGORY_LABELS] || contact.category}
                  </Badge>
                </div>

                <div className="flex justify-between items-center py-1.5 border-b border-black/5 dark:border-white/5">
                  <span className="dark:text-neutral-400 text-neutral-500">Gönderilme:</span>
                  <span className="font-semibold text-foreground text-right">{formatDate(contact.createdAt)}</span>
                </div>

                <div className="flex justify-between items-center py-1.5 border-b border-black/5 dark:border-white/5">
                  <span className="dark:text-neutral-400 text-neutral-500">Takip No:</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-bold text-blue-500 dark:text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded text-xs">
                      #{contact.id.slice(-8).toUpperCase()}
                    </span>
                    <button 
                      onClick={handleCopy} 
                      className="text-neutral-400 hover:text-blue-500 transition-colors p-1"
                      title="Takip numarasını kopyala"
                    >
                      {copied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Stepper Timeline */}
            <div className="pt-6 border-t border-black/5 dark:border-white/5 space-y-5">
              <h4 className="text-xs font-bold uppercase tracking-wider dark:text-neutral-400 text-neutral-500">Talep Aşamaları</h4>
              <div className="relative pl-6 border-l border-dashed border-black/20 dark:border-white/20 space-y-6">
                
                {/* Step 1: Created */}
                <div className="relative">
                  <span className="absolute -left-[30px] top-0 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-emerald-500 text-[10px] text-white border-2 border-background shadow">
                    ✓
                  </span>
                  <div>
                    <h5 className="text-sm font-bold text-foreground">Talep Oluşturuldu</h5>
                    <p className="text-xs dark:text-neutral-400 text-neutral-500">İletişim mesajınız başarıyla sisteme kaydedildi.</p>
                  </div>
                </div>
                
                {/* Step 2: In progress */}
                <div className="relative">
                  <span className={`absolute -left-[30px] top-0 flex h-4.5 w-4.5 items-center justify-center rounded-full text-[10px] border-2 border-background shadow ${
                    contact.status === "IN_PROGRESS" || contact.status === "CLOSED" || contact.messages.length > 0
                      ? "bg-amber-500 text-white"
                      : "bg-neutral-300 dark:bg-neutral-800 text-neutral-500"
                  }`}>
                    {contact.status === "IN_PROGRESS" || contact.status === "CLOSED" || contact.messages.length > 0 ? "✓" : "2"}
                  </span>
                  <div>
                    <h5 className="text-sm font-bold text-foreground">Değerlendiriliyor</h5>
                    <p className="text-xs dark:text-neutral-400 text-neutral-500">Destek ekiplerimiz konuyu inceliyor.</p>
                  </div>
                </div>

                {/* Step 3: Closed */}
                <div className="relative">
                  <span className={`absolute -left-[30px] top-0 flex h-4.5 w-4.5 items-center justify-center rounded-full text-[10px] border-2 border-background shadow ${
                    contact.status === "CLOSED"
                      ? "bg-blue-600 text-white"
                      : "bg-neutral-300 dark:bg-neutral-800 text-neutral-500"
                  }`}>
                    {contact.status === "CLOSED" ? "✓" : "3"}
                  </span>
                  <div>
                    <h5 className="text-sm font-bold text-foreground">Sonuçlandırıldı</h5>
                    <p className="text-xs dark:text-neutral-400 text-neutral-500">Gerekli yanıtlar verildi ve süreç tamamlandı.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Right Column: Chat History & Input */}
        <motion.div 
          className="w-full lg:w-2/3 space-y-6"
          initial={{ opacity: 0, x: 25 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: "easeOut", delay: 0.1 }}
        >
          {/* Header Card */}
          <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-xl p-5 md:p-6">
            <span className="text-xs font-bold text-blue-500 uppercase tracking-widest block mb-2">Destek Talebi Görüşmesi</span>
            <h1 className="text-2xl md:text-3xl font-extrabold text-foreground leading-tight">{contact.title}</h1>
          </div>

          {/* Conversation Feed */}
          <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-xl p-4 sm:p-6 space-y-6">
            <div className="flex items-center gap-2 pb-4 border-b border-black/5 dark:border-white/5">
              <MessageCircle size={18} className="text-blue-500" />
              <span className="text-sm font-bold text-foreground">Konuşma Akışı</span>
            </div>

            {/* Scrollable Container with ScrollArea */}
            <ScrollArea className="h-[500px] pr-4">
              <div className="space-y-5">
                {/* Initial Message (Always shows as first chat element) */}
                <div className="flex flex-col items-end w-full">
                  <div className="rounded-2xl rounded-tr-none bg-gradient-to-br from-blue-600 to-indigo-600 text-white p-4 sm:p-5 shadow-lg shadow-blue-500/10 w-[92%] sm:max-w-[85%] relative group">
                    <div className="flex items-center gap-2 mb-3 pb-2 border-b border-white/10 text-xs">
                      <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center font-bold text-[10px]">
                        {contact.name.charAt(0).toUpperCase()}
                      </span>
                      <span className="font-bold">{contact.name} (Siz)</span>
                      <span className="px-2 py-0.5 rounded bg-white/10 text-[9px] font-medium ml-auto">
                        Konu Başlangıcı
                      </span>
                    </div>
                    <div className="text-sm leading-relaxed whitespace-pre-wrap select-text markdown-body-custom overflow-x-auto">
                      <MDEditor.Markdown 
                        source={contact.content} 
                        style={{ backgroundColor: "transparent", color: "inherit", fontSize: "inherit", lineHeight: "inherit" }}
                      />
                    </div>
                    <div className="text-[10px] text-white/70 text-right mt-3 font-medium">
                      {formatDate(contact.createdAt)}
                    </div>
                  </div>
                </div>

                {/* Replies Loop */}
                {contact.messages.map((message) => (
                  <div 
                    key={message.id} 
                    className={`flex flex-col w-full ${message.isFromUser ? "items-end" : "items-start"}`}
                  >
                    <div className={`rounded-2xl p-4 sm:p-5 shadow-sm w-[92%] sm:max-w-[85%] select-text relative ${
                      message.isFromUser 
                        ? "rounded-tr-none bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-blue-500/10" 
                        : "rounded-tl-none dark:bg-neutral-900 bg-white border border-black/5 dark:border-neutral-800 text-foreground"
                    }`}>
                      <div className={`flex items-center gap-2 mb-3 pb-2 border-b text-xs ${
                        message.isFromUser ? "border-white/10" : "border-black/5 dark:border-white/5"
                      }`}>
                        <span className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] text-white ${
                          message.isFromUser ? "bg-white/20" : "bg-blue-600 relative"
                        }`}>
                          {message.isFromUser ? message.authorName.charAt(0).toUpperCase() : "EH"}
                          {!message.isFromUser && (
                            <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 border border-white dark:border-neutral-900" />
                          )}
                        </span>
                        <span className="font-bold">
                          {message.isFromUser ? `${message.authorName} (Siz)` : message.authorName}
                        </span>
                        <span className={`px-2 py-0.5 rounded text-[9px] font-semibold ml-auto ${
                          message.isFromUser 
                            ? "bg-white/10 text-white" 
                            : "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                        }`}>
                          {message.isFromUser ? "Kullanıcı" : "Destek Ekibi"}
                        </span>
                      </div>

                      <div className="text-sm leading-relaxed whitespace-pre-wrap markdown-body-custom overflow-x-auto">
                        <MDEditor.Markdown 
                          source={message.content} 
                          style={{ backgroundColor: "transparent", color: "inherit", fontSize: "inherit", lineHeight: "inherit" }}
                        />
                      </div>

                      <div className={`text-[10px] text-right mt-3 font-medium ${
                        message.isFromUser ? "text-white/70" : "text-neutral-400"
                      }`}>
                        {formatDate(message.createdAt)}
                      </div>
                    </div>
                  </div>
                ))}
                
                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>

            {/* Waiting for feedback indicator (if open and no responses) */}
            {contact.status === "OPEN" && contact.messages.length === 0 && (
              <div className="rounded-2xl dark:bg-amber-500/5 bg-amber-50 border border-amber-500/20 p-5 flex items-start gap-3">
                <Clock className="text-amber-500 flex-shrink-0 mt-0.5 animate-pulse" size={20} />
                <div className="text-sm text-amber-800 dark:text-amber-400/90 leading-relaxed">
                  <p className="font-bold mb-0.5">Talebiniz Değerlendiriliyor</p>
                  <p>Bu mesajınız henüz yanıtlanmamıştır. Genellikle 24-48 saat içerisinde değerlendirip bu panel üzerinden geri dönüş sağlıyoruz.</p>
                </div>
              </div>
            )}
          </div>

          {/* Reply Form */}
          {contact.status !== "CLOSED" ? (
            <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-xl p-4 sm:p-6 space-y-5">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500 border border-blue-500/20">
                  <Send size={18} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-foreground">Yeni Mesaj Gönder</h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">Talebinize ek bilgi ekleyin veya sorunuzu yazın.</p>
                </div>
              </div>

              <div className="border border-black/10 dark:border-white/10 rounded-2xl overflow-hidden bg-background/50 focus-within:border-blue-500/50 transition-colors">
                <MDEditor
                  value={replyContent}
                  onChange={(val) => setReplyContent(val || "")}
                  preview="edit"
                  hideToolbar={false}
                  data-color-mode={theme === "dark" ? "dark" : "light"}
                  height={220}
                  textareaProps={{
                    placeholder: "Mesajınızı buraya yazın..."
                  }}
                />
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
                <span className="text-xs text-neutral-400 flex items-center gap-1.5">
                  <HelpCircle size={14} className="opacity-70" />
                  <span>💡 Markdown formatını kullanarak bağlantı, liste veya kod ekleyebilirsiniz.</span>
                </span>
                
                <div className="flex gap-2">
                  <Button
                    onClick={() => setReplyContent("")}
                    disabled={isSubmitting || !replyContent}
                    variant="outline"
                    className="flex items-center gap-2 rounded-xl border border-black/15 dark:border-white/15 px-4 h-11 transition-all active:scale-95 animate-none"
                  >
                    <Trash2 size={16} />
                    <span>Temizle</span>
                  </Button>
                  
                  <Button
                    onClick={sendReply}
                    disabled={isSubmitting || !replyContent.trim()}
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold px-6 h-11 rounded-xl shadow-lg shadow-blue-500/10 transition-all hover:scale-[1.02] active:scale-95 flex items-center gap-2"
                  >
                    {isSubmitting ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        <span>Gönderiliyor...</span>
                      </>
                    ) : (
                      <>
                        <Send size={16} />
                        <span>Yanıtı Gönder</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            /* Closed State Banner */
            <div className="rounded-3xl bg-gradient-to-br from-neutral-500/10 to-neutral-600/5 border-2 border-black/5 dark:border-white/5 p-6 sm:p-8 text-center backdrop-blur-xl">
              <div className="w-16 h-16 rounded-full bg-neutral-500/10 text-neutral-500 dark:text-neutral-400 flex items-center justify-center mx-auto mb-4 border border-black/5 dark:border-white/5">
                <CheckCircle size={32} />
              </div>
              <h3 className="text-xl font-bold text-foreground mb-2">Talep Çözümlendi ve Kapatıldı</h3>
              <p className="dark:text-neutral-400 text-neutral-500 mb-6 max-w-md mx-auto text-sm">
                Bu iletişim talebi başarıyla sonuçlandırıldığı için arşivlenmiştir. Artık bu konuşmaya yeni yanıt eklenemez.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button
                  onClick={() => router.push("/iletisim/mesajlarim")}
                  variant="outline"
                  className="flex items-center gap-2 rounded-xl transition-all hover:scale-105 active:scale-95 h-11 border border-black/15 dark:border-white/15"
                >
                  <Inbox size={16} />
                  <span>Tüm Taleplerim</span>
                </Button>
                <Button
                  onClick={() => router.push("/iletisim")}
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white flex items-center gap-2 rounded-xl transition-all hover:scale-[1.02] active:scale-95 h-11 shadow-lg shadow-blue-500/10"
                >
                  <Plus size={16} />
                  <span>Yeni Talep Oluştur</span>
                </Button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
