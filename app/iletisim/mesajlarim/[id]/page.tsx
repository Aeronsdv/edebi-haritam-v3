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
import { MessageCircle, Clock, CheckCircle, AlertCircle, Send, Trash2 } from "lucide-react";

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
  OPEN: { label: "Açık", color: "bg-green-500/15 text-green-500 border-none", icon: CheckCircle },
  IN_PROGRESS: { label: "İşlemde", color: "bg-yellow-500/15 text-yellow-500 border-none", icon: Clock },
  CLOSED: { label: "Kapalı", color: "bg-red-500/15 text-red-500 border-none", icon: AlertCircle },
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
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-lg text-white">Yükleniyor...</div>
      </div>
    );
  }

  if (!contact) {
    return (
      <div className="mx-auto max-w-[98.6rem] px-10 max-sm:px-5 pb-24">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-4">Mesaj Bulunamadı</h1>
          <Button 
            onClick={() => router.push("/mesajlarim")}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            Mesajlarıma Dön
          </Button>
        </div>
      </div>
    );
  }

  const StatusIcon = STATUS_LABELS[contact.status as keyof typeof STATUS_LABELS].icon;

  return (
    <div className="mx-auto max-w-[98.6rem] px-10 max-sm:px-5 pb-24">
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
        className="rounded-3xl bg-white/5 border-2 border-white/5 backdrop-blur-3xl p-6 mb-8"
        initial={{ opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.5, delay: 0.5 }}
      >
        <div className="flex flex-col lg:flex-row justify-between items-start gap-6">
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <h1 className="text-3xl font-bold text-white">{contact.title}</h1>
              <div className={`flex items-center gap-1 px-3 py-1 rounded-full border ${STATUS_LABELS[contact.status as keyof typeof STATUS_LABELS].color}`}>
                <StatusIcon size={16} />
                <span className="text-sm font-medium">
                  {STATUS_LABELS[contact.status as keyof typeof STATUS_LABELS].label}
                </span>
              </div>
              <Badge className="bg-white/5 py-1.5">
                {CATEGORY_LABELS[contact.category as keyof typeof CATEGORY_LABELS]}
              </Badge>
            </div>
            
            <div className="text-sm text-neutral-400 mb-2 flex items-center gap-2">
              <Clock size={16} />
              Gönderilme: {formatDate(contact.createdAt)}
            </div>
            
            <div className="text-sm text-neutral-300">
              Takip Numarası: <span className="font-mono font-semibold text-blue-400">{contact.id.slice(-8)}</span>
            </div>
          </div>
        </div>

        {/* Orijinal Mesaj */}
        <div className="bg-blue-500/10 border-blue-500/20 p-4 rounded-xl mt-6">
          <h3 className="font-semibold text-blue-300 mb-3 flex items-center gap-2">
            <MessageCircle size={18} />
            Orijinal Mesajınız:
          </h3>
          <div 
            className="prose prose-sm max-w-none text-blue-200 leading-relaxed"
            dangerouslySetInnerHTML={{ 
              __html: contact.content.replace(/\n/g, '<br>') 
            }}
          />
        </div>
      </motion.div>

      {/* Mesaj Geçmişi */}
      <motion.div 
        className="mb-8"
        initial={{ opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.5, delay: 0.7 }}
      >
        <div className="flex items-center gap-3 mb-6">
          <h2 className="text-2xl font-bold text-white">Mesaj Geçmişi</h2>
        </div>
        
        <div className="space-y-6">
          {contact.messages.map((message, index) => (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, x: message.isFromUser ? 25 : -25 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
            >
              <div className={`rounded-3xl bg-white/5 border-2 border-white/5 backdrop-blur-3xl p-6 ${
                message.isFromUser ? 'ml-0 lg:ml-12' : 'mr-0 lg:mr-12'
              }`}>
                <div className="flex justify-between items-center mb-4">
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-white">{message.authorName}</span>
                    <div className={`px-3 py-1 rounded-full text-xs font-medium ${
                      message.isFromUser ? 'bg-neutral-500/15 text-neutral-500' : 'bg-blue-500/15 text-blue-500'
                    }`}>
                      {message.isFromUser ? "Siz" : "Destek Ekibi"}
                    </div>
                  </div>
                  <span className="text-sm text-neutral-400">
                    {formatDate(message.createdAt)}
                  </span>
                </div>
                
                <div 
                  className="prose prose-sm max-w-none text-neutral-200 leading-relaxed"
                  dangerouslySetInnerHTML={{ 
                    __html: message.content.replace(/\n/g, '<br>') 
                  }}
                />
              </div>
            </motion.div>
          ))}

          {contact.messages.length === 0 && (
            <motion.div
              initial={{ opacity: 0, y: 25 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1.5, delay: 0.9 }}
            >
              <div className="rounded-3xl bg-white/5 border-2 border-white/5 backdrop-blur-3xl p-8 text-center">
                <MessageCircle size={48} className="mx-auto text-neutral-400 mb-4" />
                <div className="text-neutral-300">
                  Henüz bu mesaja yanıt verilmemiş. Destek ekibimiz en kısa sürede size dönüş yapacaktır.
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </motion.div>

      {/* Yanıt Formu */}
      {contact.status !== "CLOSED" && (
        <motion.div 
          className="rounded-3xl bg-white/5 border-2 border-white/5 backdrop-blur-3xl p-6"
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.5, delay: 0.9 }}
        >
          <h3 className="text-xl font-semibold text-white mb-6 flex items-center gap-2">
            Ek Mesaj Gönder
          </h3>
          
          <div className="mb-6">
            <div className="border border-white/20 rounded-md overflow-hidden bg-white/5">
              <MDEditor
                value={replyContent}
                onChange={(value) => setReplyContent(value || "")}
                preview="edit"
                hideToolbar={false}
                data-color-mode="dark"
                height={200}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <Button
              onClick={() => setReplyContent("")}
              disabled={isSubmitting}
              className="bg-white/5 text-white hover:bg-white/10 transition-all duration-300 flex items-center gap-2"
            >
              <Trash2 size={16} />
              Temizle
            </Button>
            <Button
              onClick={sendReply}
              disabled={isSubmitting || !replyContent.trim()}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-2 rounded-md transition duration-300 hover:scale-105 flex items-center gap-2"
            >
              <Send size={16} />
              {isSubmitting ? "Gönderiliyor..." : "Mesaj Gönder"}
            </Button>
          </div>
        </motion.div>
      )}

      {contact.status === "CLOSED" && (
        <motion.div 
          className="rounded-3xl bg-red-500/10 border border-red-500/20 p-8 text-center"
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.5, delay: 0.9 }}
        >
          <CheckCircle size={48} className="mx-auto text-red-400 mb-4" />
          <div className="text-red-300 mb-4">
            Bu iletişim kaydı kapatılmıştır. Yeni mesaj gönderilemez.
          </div>
          <a href="/iletisim" className="text-blue-400 hover:text-blue-300 font-medium underline">
            Yeni bir konu için buradan yeni mesaj gönderebilirsiniz
          </a>
        </motion.div>
      )}
    </div>
  );
}
