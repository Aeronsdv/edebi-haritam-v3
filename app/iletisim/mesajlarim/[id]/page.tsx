"use client";

import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import MDEditor from "@uiw/react-md-editor";
import toast from "react-hot-toast";
import BackButton from "@/components/BackButton";
import { motion } from "framer-motion";
import { MessageCircle, Clock, CheckCircle, AlertCircle, Send, Trash2, Plus } from "lucide-react";
import { useTheme } from "next-themes";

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
  OPEN: { label: "Açık", color: "dark:bg-green-500/20 bg-green-100 dark:text-green-400 text-green-700 border-none", icon: CheckCircle },
  IN_PROGRESS: { label: "İşlemde", color: "dark:bg-yellow-500/20 bg-yellow-100 dark:text-yellow-400 text-yellow-700 border-none", icon: Clock },
  CLOSED: { label: "Kapalı", color: "dark:bg-red-500/20 bg-red-100 dark:text-red-400 text-red-700 border-none", icon: AlertCircle },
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
        router.push("/mesajlarim");
      } else {
        throw new Error("Veri yüklenemedi");
      }
    } catch (error) {
      console.error("Error fetching contact:", error);
      toast.error("Mesaj detayı yüklenirken hata oluştu");
      router.push("/mesajlarim");
    } finally {
      setLoading(false);
    }
  };

  const sendReply = async () => {
    if (!replyContent.trim()) {
      toast.error("Yanıt içeriği boş olamaz");
      return;
    }    try {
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
        fetchContact(); // Refresh to show new message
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
      <div className="flex flex-col justify-center items-center min-h-screen gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
        <div className="text-lg dark:text-neutral-400 text-neutral-500">Mesaj yükleniyor...</div>
      </div>
    );
  }

  if (!contact) {
    return (
      <div className="mx-auto max-w-[98.6rem] px-10 max-sm:px-5 pb-24">
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
          <AlertCircle size={64} className="dark:text-neutral-400 text-neutral-500 mb-6" />
          <h1 className="text-3xl font-bold text-foreground mb-3">Mesaj Bulunamadı</h1>
          <p className="dark:text-neutral-400 text-neutral-500 mb-8 max-w-md">
            Aradığınız mesaj bulunamadı veya bu mesaja erişim yetkiniz bulunmuyor.
          </p>
          <Button 
            onClick={() => router.push("/iletisim/mesajlarim")}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3"
          >
            Mesajlarıma Dön
          </Button>
        </div>
      </div>
    );
  }

  const StatusIcon = STATUS_LABELS[contact.status as keyof typeof STATUS_LABELS].icon;

  return (
    <div className="mx-auto max-w-[98.6rem] px-10 max-sm:px-5 pb-24 max-2xl:mt-20">
      <motion.div 
        className="mb-8"
        initial={{ opacity: 0, y: -25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.5, delay: 0.3 }}
      >
        <BackButton />
      </motion.div>

      {/* Header */}
      <motion.div 
        className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl p-6 lg:p-8 mb-8"
        initial={{ opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.5, delay: 0.5 }}
      >
        <div className="space-y-6">
          {/* Başlık ve Durum */}
          <div className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold dark:text-white leading-tight">
                {contact.title}
              </h1>
              <div className="flex items-center gap-2 flex-shrink-0">
                <div className={`flex items-center gap-1.5 px-4 py-2 rounded-full border ${STATUS_LABELS[contact.status as keyof typeof STATUS_LABELS].color}`}>
                  <StatusIcon size={18} />
                  <span className="text-sm font-semibold">
                    {STATUS_LABELS[contact.status as keyof typeof STATUS_LABELS].label}
                  </span>
                </div>
              </div>
            </div>
            
            {/* Meta Bilgiler */}
            <div className="flex flex-wrap items-center gap-4 text-sm dark:text-neutral-400 text-neutral-500">
              <Badge variant="secondary" className="py-1.5 px-3 dark:bg-white/5 bg-black/5">
                {CATEGORY_LABELS[contact.category as keyof typeof CATEGORY_LABELS]}
              </Badge>
              <div className="flex items-center gap-1.5">
                <Clock size={16} />
                <span className="dark:text-neutral-400 text-neutral-500">{formatDate(contact.createdAt)}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="dark:text-neutral-400 text-neutral-500">Takip No:</span>
                <span className="font-mono font-semibold text-blue-600 dark:text-blue-500">
                  #{contact.id.slice(-8).toUpperCase()}
                </span>
              </div>
            </div>
          </div>

 
          {/* Orijinal Mesaj */}
          <div className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 p-4 lg:p-6 rounded-2xl">
            <div className="flex items-center gap-2 mb-4">
              <div className="p-2 rounded-lg bg-blue-500/20">
                <MessageCircle size={18} className="text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="font-semibold text-blue-600 dark:text-blue-300">
                İlk Mesajınız
              </h3>
            </div>
            <div 
              className="prose prose-sm max-w-none text-foreground/80 leading-relaxed [&>*]:text-foreground/80"
              dangerouslySetInnerHTML={{ 
                __html: contact.content.replace(/\n/g, '<br>') 
              }}
            />
          </div>

          {/* Bilgilendirme Banner */}
          {contact.status === "OPEN" && contact.messages.length === 0 && (
            <div className="dark:bg-yellow-500/20 bg-yellow-100 dark:text-yellow-400 text-yellow-700 border-2 dark:border-yellow-500/20 border-yellow-100 p-4 rounded-xl flex items-start gap-3">
              <Clock size={20} className="text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-medium dark:text-white text-yellow-700 mb-1">
                  Mesajınız değerlendiriliyor
                </p>
                <p className="dark:text-white text-yellow-700">
                  Destek ekibimiz en kısa sürede (genellikle 24-48 saat içinde) size geri dönüş yapacaktır.
                </p>
              </div>
            </div>
          )}
        </div>
      </motion.div>

      {/* Mesaj Geçmişi */}
      {contact.messages.length > 0 && (
        <motion.div 
          className="mb-8"
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.5, delay: 0.7 }}
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold text-foreground">Yanıtlar</h2>
              <Badge variant="default" className="text-xs dark:bg-white/5 bg-black/5 dark:text-white">
                {contact.messages.length} yanıt
              </Badge>
            </div>
          </div>
          
          {/* Scrollable Container */}
          <div className="max-h-[600px] overflow-y-auto pr-2 space-y-4 scrollbar-thin scrollbar-thumb-blue-500/20 scrollbar-track-transparent hover:scrollbar-thumb-blue-500/40">
            {contact.messages.map((message, index) => (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, x: message.isFromUser ? 25 : -25 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              >
                <div className={`rounded-2xl border-2 ${
                  message.isFromUser 
                    ? 'dark:border-white/5 border-black/5 ml-0 sm:ml-8 lg:ml-16' 
                    : 'dark:border-blue-500/20 border-blue-100 mr-0 sm:mr-8 lg:mr-16 bg-transparent'
                } backdrop-blur-3xl p-5 lg:p-6`}>
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-4">
                    <div className="flex items-center gap-3">
                      {/* Avatar */}
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-white ${
                        message.isFromUser ? 'bg-neutral-500' : 'bg-blue-600'
                      }`}>
                        {message.authorName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-semibold text-foreground">{message.authorName}</div>
                        <div className={`text-xs font-medium ${
                          message.isFromUser ? 'dark:text-neutral-400 text-neutral-500' : 'text-blue-700 dark:text-blue-400'
                        }`}>
                          {message.isFromUser ? "Siz" : "Destek Ekibi"}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs dark:text-neutral-400 text-neutral-500 whitespace-nowrap">
                      {formatDate(message.createdAt)}
                    </span>
                  </div>
                  
                  <div 
                    className="prose prose-sm max-w-none leading-relaxed"
                    dangerouslySetInnerHTML={{ 
                      __html: message.content.replace(/\n/g, '<br>') 
                    }}
                  />
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Yanıt Formu */}
      {contact.status !== "CLOSED" && (
        <motion.div 
          className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl p-6 lg:p-8 shadow-2xl"
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.5, delay: 0.9 }}
        >
          <div className="flex items-center gap-3 mb-5">
            <div className="p-2 rounded-lg dark:bg-blue-500/20 bg-blue-100 dark:text-blue-400 text-blue-700">
              <Send size={20} className="text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold dark:text-white text-neutral-900">
                Yanıt Yazın
              </h3>
              <p className="text-sm dark:text-neutral-400 text-neutral-500">
                Bu konuşmaya ek mesaj ekleyin
              </p>
            </div>
          </div>
          
          <div className="mb-5">
            <div className="border-2 dark:border-white/5 border-black/5 rounded-xl overflow-hidden bg-background/50 hover:border-blue-500/50 transition-colors">
              <MDEditor
                value={replyContent}
                onChange={(value) => setReplyContent(value || "")}
                preview="edit"
                hideToolbar={false}
                data-color-mode={theme === "dark" ? "dark" : "light"}
                height={250}
                textareaProps={{
                  placeholder: "Yanıtınızı buraya yazın..."
                }}
              />
            </div>
            <div className="flex items-center justify-between mt-2 px-1">
              <p className="text-xs dark:text-neutral-400 text-neutral-500">
                💡 İpucu: Markdown formatını kullanabilirsiniz
              </p>
              {replyContent && (
                <p className="text-xs dark:text-neutral-400 text-neutral-500">
                  {replyContent.length} karakter
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
            <div className="flex items-center gap-2 text-sm dark:text-neutral-400 text-neutral-500">
              <MessageCircle size={16} />
              <span>Yanıtınız kaydedilecek ve destek ekibi bilgilendirilecek</span>
            </div>
            <div className="flex gap-2">
              <Button
                onClick={() => setReplyContent("")}
                disabled={isSubmitting || !replyContent}
                variant="default"
                size="lg"
                className="flex items-center gap-2 transition-all hover:scale-105 active:scale-95 active:rounded-3xl rounded-xl"
              >
                <Trash2 size={16} />
                <span className="hidden sm:inline">Temizle</span>
              </Button>
              <Button
                onClick={sendReply}
                disabled={isSubmitting || !replyContent.trim()}
                size="lg"
                className="!bg-blue-600 hover:bg-blue-700 text-white font-semibold px-8 transition-all hover:scale-105 active:scale-95 active:rounded-3xl rounded-xl flex items-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Gönderiliyor...</span>
                  </>
                ) : (
                  <>
                    <Send size={16} />
                    <span>Gönder</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </motion.div>
      )}

      {contact.status === "CLOSED" && (
        <motion.div 
          className="rounded-3xl bg-gradient-to-br from-gray-500/10 to-gray-600/5 border-2 border-gray-500/20 p-8 text-center"
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.5, delay: 0.9 }}
        >
          <div className="max-w-md mx-auto">
            <div className="w-16 h-16 rounded-full bg-gray-500/20 flex items-center justify-center mx-auto mb-4">
              <CheckCircle size={32} className="text-gray-600 dark:text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-foreground mb-3">
              Konuşma Kapatıldı
            </h3>
            <p className="dark:text-neutral-400 text-neutral-500 mb-6">
              Bu destek talebi çözümlendi ve kapatıldı. Artık bu konuşmaya yeni mesaj ekleyemezsiniz.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button
                onClick={() => router.push("/iletisim/mesajlarim")}
                variant="default"
                className="flex items-center gap-2 transition-all hover:scale-105 active:scale-95 active:rounded-3xl rounded-xl"
              >
                <MessageCircle size={16} />
                Tüm Mesajlarım
              </Button>
              <Button
                onClick={() => router.push("/iletisim")}
                className="!bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2 transition-all hover:scale-105 active:scale-95 active:rounded-3xl rounded-xl"
              >
                <Plus size={16} />
                Yeni Mesaj Gönder
              </Button>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
