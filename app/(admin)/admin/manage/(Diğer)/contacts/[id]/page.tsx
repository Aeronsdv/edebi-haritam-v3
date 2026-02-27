"use client";

import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import MDEditor from "@uiw/react-md-editor";
import toast from "react-hot-toast";
import BackButton from "@/components/BackButton";
import { User, Clock, CheckCircle, AlertCircle, Send, Trash2 } from "lucide-react";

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
  user?: {
    id: string;
    name: string;
    email: string;
  };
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

export default function ContactDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = React.use(params);
  const { data: session } = useSession();
  const router = useRouter();
  const [contact, setContact] = useState<ContactDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [replyContent, setReplyContent] = useState("");

  useEffect(() => {
    if (session) {
      fetchContact();    }
  }, [session, resolvedParams.id]);

  const fetchContact = async () => {    try {
      setLoading(true);
      const response = await fetch(`/api/contact/${resolvedParams.id}`);
      if (response.ok) {
        const data = await response.json();
        setContact(data);
      } else {
        throw new Error("Veri yüklenemedi");
      }
    } catch (error) {
      console.error("Error fetching contact:", error);
      toast.error("İletişim detayı yüklenirken hata oluştu");
      router.push("/admin/contacts");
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
          isFromUser: false,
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

  const updateStatus = async (newStatus: string) => {    try {
      const response = await fetch(`/api/contact/${resolvedParams.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (response.ok) {
        toast.success("Durum güncellendi");
        fetchContact();
      } else {
        throw new Error("Durum güncellenemedi");
      }
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error("Durum güncellenirken hata oluştu");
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
  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-lg text-white">Yükleniyor...</div>
      </div>
    );
  }

  if (!contact) {
    return (
      <div className="pb-24">
        <section className="flex flex-col mx-auto gap-6 items-center justify-center max-w-[98.6rem] max-sm:pl-5 max-sm:pr-5">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-white mb-4">İletişim Bulunamadı</h1>
            <Button 
              onClick={() => router.push("/admin/contacts")}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              Geri Dön
            </Button>
          </div>
        </section>
      </div>
    );
  }

  const StatusIcon = STATUS_LABELS[contact.status as keyof typeof STATUS_LABELS].icon;

  return (
    <div className="pb-24">
      <section className="flex flex-col mx-auto gap-6 items-center justify-center max-w-[98.6rem] max-sm:pl-5 max-sm:pr-5">
        <div className="flex justify-between items-center w-full">
          <div className='flex items-center'>
            <BackButton />
            <h4 className='text-4xl font-semibold mx-4'>İletişim Detayı</h4>
          </div>
        </div>

        {/* Header */}
        <div className='bg-neutral-900 p-6 rounded-3xl w-full'>
          <div className="flex justify-between items-start mb-6">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-3">
                <h1 className="text-2xl font-bold text-white">{contact.title}</h1>
                <div className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium ${STATUS_LABELS[contact.status as keyof typeof STATUS_LABELS].color}`}>
                  <StatusIcon size={14} />
                  <span className="text-sm font-medium">
                    {STATUS_LABELS[contact.status as keyof typeof STATUS_LABELS].label}
                  </span>
                </div>
                <Badge className="px-2 bg-white/5 py-1.5 rounded-lg text-xs">
                  {CATEGORY_LABELS[contact.category as keyof typeof CATEGORY_LABELS]}
                </Badge>
              </div>
              
              <div className="text-neutral-300 flex items-center gap-2 w-full">
                <span className="font-medium">{contact.name}</span> - {contact.email}
              </div>
              
              {contact.user && (
                <span className="text-blue-300 rounded-lg text-xs">
                  Kayıtlı Kullanıcı
                </span>
              )}
              <div className="text-sm text-neutral-400 flex items-center gap-2 mt-2">
                <Clock size={14} />
                {formatDate(contact.createdAt)} - Takip: <span className="font-mono text-blue-400">{contact.id.slice(-8)}</span>
              </div>
            </div>

            <div className="flex gap-2">
              <select
                value={contact.status}
                onChange={(e) => updateStatus(e.target.value)}
                className="bg-neutral-800 text-white px-3 py-2 rounded-xl border-0"
              >
                <option value="OPEN">Açık</option>
                <option value="IN_PROGRESS">İşlemde</option>
                <option value="CLOSED">Kapalı</option>
              </select>
            </div>
          </div>

          {/* Orijinal Mesaj */}
          <div className="bg-blue-500/10  p-4 rounded-xl">
            <h3 className="font-semibold text-blue-300 mb-3 flex items-center gap-2">
              <User size={16} />
              Orijinal Mesaj:
            </h3>
            <div 
              className="prose prose-sm max-w-none text-blue-200 leading-relaxed"
              dangerouslySetInnerHTML={{ 
                __html: contact.content.replace(/\n/g, '<br>') 
              }}
            />
          </div>
        </div>

        {/* Mesaj Geçmişi */}
        <div className="w-full">
          <h2 className="text-2xl font-semibold text-white mb-4">Mesaj Geçmişi</h2>
          
          <div className="space-y-4">
            {contact.messages.map((message) => (
              <div 
                key={message.id} 
                className={`bg-neutral-900 p-4 rounded-3xl ${message.isFromUser ? 'ml-0 lg:ml-8' : 'mr-0 lg:mr-8'}`}
              >
                <div className="flex justify-between items-center mb-3">
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-white">{message.authorName}</span>
                    <div className={`px-3 py-1 rounded-lg text-xs font-medium ${
                      message.isFromUser ? 'bg-blue-500/20 text-blue-300' : 'bg-green-500/20 text-green-300'
                    }`}>
                      {message.isFromUser ? "Kullanıcı" : "Destek"}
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
            ))}

            {contact.messages.length === 0 && (
              <div className="bg-neutral-900 p-6 rounded-xl text-center">
                <div className="text-neutral-400">Henüz mesaj yanıtı bulunmuyor.</div>
              </div>
            )}
          </div>
        </div>

        {/* Yanıt Formu */}
        {contact.status !== "CLOSED" && (
          <div className='bg-neutral-900 p-6 rounded-3xl w-full'>
            <h3 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
              <Send size={20} />
              Yanıt Gönder
            </h3>
            
            <div className="mb-4">
              <div className="border border-neutral-700 rounded-xl overflow-hidden bg-neutral-800">
                <MDEditor
                  value={replyContent}
                  onChange={(value) => setReplyContent(value || "")}
                  preview="edit"
                  hideToolbar={false}
                  data-color-mode="auto"
                  height={200}
                />
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <Button
                onClick={() => setReplyContent("")}
                disabled={isSubmitting}
                className="bg-white/5 hover:bg-white/10 text-white flex items-center gap-2"
              >
                <Trash2 size={16} />
                Temizle
              </Button>
              <Button
                onClick={sendReply}
                disabled={isSubmitting || !replyContent.trim()}
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-2 rounded-xl flex items-center gap-2"
              >
                <Send size={16} />
                {isSubmitting ? "Gönderiliyor..." : "Yanıt Gönder"}
              </Button>
            </div>
          </div>
        )}

        {contact.status === "CLOSED" && (
          <div className="bg-red-500/10 border-2 border-red-500/20 p-6 rounded-3xl text-center w-full">
            <CheckCircle size={48} className="mx-auto text-red-400 mb-4" />
            <div className="text-red-300">
              Bu iletişim kaydı kapatılmıştır. Yeni yanıt gönderilemez.
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
