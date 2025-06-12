"use client";

import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import MDEditor from "@uiw/react-md-editor";
import toast from "react-hot-toast";
import BackButton from "@/components/BackButton";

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
  OPEN: { label: "Açık", color: "bg-red-100 text-red-800" },
  IN_PROGRESS: { label: "İşlemde", color: "bg-yellow-100 text-yellow-800" },
  CLOSED: { label: "Kapalı", color: "bg-green-100 text-green-800" },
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
        <div className="text-lg">Yükleniyor...</div>
      </div>
    );
  }

  if (!contact) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">İletişim Bulunamadı</h1>
          <Button onClick={() => router.push("/admin/contacts")}>
            Geri Dön
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="mb-6">
        <BackButton />
      </div>

      {/* Header */}
      <Card className="p-6 mb-6">
        <div className="flex justify-between items-start mb-4">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-3">
              <h1 className="text-2xl font-bold">{contact.title}</h1>
              <Badge className={STATUS_LABELS[contact.status as keyof typeof STATUS_LABELS].color}>
                {STATUS_LABELS[contact.status as keyof typeof STATUS_LABELS].label}
              </Badge>
              <Badge variant="outline">
                {CATEGORY_LABELS[contact.category as keyof typeof CATEGORY_LABELS]}
              </Badge>
            </div>
            
            <div className="text-gray-600 mb-2">
              <span className="font-medium">{contact.name}</span> - {contact.email}
              {contact.user && (
                <span className="ml-2 text-blue-600">(Kayıtlı Kullanıcı)</span>
              )}
            </div>
            
            <div className="text-sm text-gray-500">
              {formatDate(contact.createdAt)} - Takip: {contact.id.slice(-8)}
            </div>
          </div>

          <div className="flex gap-2">
            <select
              value={contact.status}
              onChange={(e) => updateStatus(e.target.value)}
              className="px-3 py-2 border rounded-md"
            >
              <option value="OPEN">Açık</option>
              <option value="IN_PROGRESS">İşlemde</option>
              <option value="CLOSED">Kapalı</option>
            </select>
          </div>
        </div>

        {/* Orijinal Mesaj */}
        <div className="bg-blue-50 p-4 rounded-md">
          <h3 className="font-semibold text-blue-900 mb-2">Orijinal Mesaj:</h3>
          <div 
            className="prose prose-sm max-w-none text-blue-800"
            dangerouslySetInnerHTML={{ 
              __html: contact.content.replace(/\n/g, '<br>') 
            }}
          />
        </div>
      </Card>

      {/* Mesaj Geçmişi */}
      <div className="space-y-4 mb-6">
        <h2 className="text-xl font-semibold">Mesaj Geçmişi</h2>
        
        {contact.messages.map((message) => (
          <Card 
            key={message.id} 
            className={`p-4 ${message.isFromUser ? 'bg-gray-50 ml-8' : 'bg-blue-50 mr-8'}`}
          >
            <div className="flex justify-between items-center mb-2">
              <div className="flex items-center gap-2">
                <span className="font-semibold">{message.authorName}</span>
                <Badge 
                  variant={message.isFromUser ? "outline" : "default"}
                  className={message.isFromUser ? "text-gray-600" : "bg-blue-600 text-white"}
                >
                  {message.isFromUser ? "Kullanıcı" : "Destek"}
                </Badge>
              </div>
              <span className="text-sm text-gray-500">
                {formatDate(message.createdAt)}
              </span>
            </div>
            
            <div 
              className="prose prose-sm max-w-none"
              dangerouslySetInnerHTML={{ 
                __html: message.content.replace(/\n/g, '<br>') 
              }}
            />
          </Card>
        ))}

        {contact.messages.length === 0 && (
          <Card className="p-6 text-center text-gray-500">
            Henüz mesaj yanıtı bulunmuyor.
          </Card>
        )}
      </div>

      {/* Yanıt Formu */}
      {contact.status !== "CLOSED" && (
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Yanıt Gönder</h3>
          
          <div className="mb-4">
            <MDEditor
              value={replyContent}
              onChange={(value) => setReplyContent(value || "")}
              preview="edit"
              hideToolbar={false}
              data-color-mode="light"
              height={200}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setReplyContent("")}
              disabled={isSubmitting}
            >
              Temizle
            </Button>
            <Button
              onClick={sendReply}
              disabled={isSubmitting || !replyContent.trim()}
            >
              {isSubmitting ? "Gönderiliyor..." : "Yanıt Gönder"}
            </Button>
          </div>
        </Card>
      )}

      {contact.status === "CLOSED" && (
        <Card className="p-6 bg-gray-50">
          <div className="text-center text-gray-600">
            Bu iletişim kaydı kapatılmıştır. Yeni yanıt gönderilemez.
          </div>
        </Card>
      )}
    </div>
  );
}
