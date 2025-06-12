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
        <div className="text-lg">Yükleniyor...</div>
      </div>
    );
  }

  if (!contact) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Mesaj Bulunamadı</h1>
          <Button onClick={() => router.push("/mesajlarim")}>
            Mesajlarıma Dön
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-green-50 py-8">
      <div className="container mx-auto px-4 max-w-4xl">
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
              
              <div className="text-sm text-gray-500 mb-2">
                Gönderilme: {formatDate(contact.createdAt)}
              </div>
              
              <div className="text-sm text-gray-600">
                Takip Numarası: <span className="font-mono font-semibold">{contact.id.slice(-8)}</span>
              </div>
            </div>
          </div>

          {/* Orijinal Mesaj */}
          <div className="bg-blue-50 p-4 rounded-md">
            <h3 className="font-semibold text-blue-900 mb-2">Orijinal Mesajınız:</h3>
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
              className={`p-4 ${message.isFromUser ? 'bg-gray-50 ml-8' : 'bg-green-50 mr-8'}`}
            >
              <div className="flex justify-between items-center mb-2">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{message.authorName}</span>
                  <Badge 
                    variant={message.isFromUser ? "outline" : "default"}
                    className={message.isFromUser ? "text-gray-600" : "bg-green-600 text-white"}
                  >
                    {message.isFromUser ? "Siz" : "Destek Ekibi"}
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
              Henüz bu mesaja yanıt verilmemiş. Destek ekibimiz en kısa sürede size dönüş yapacaktır.
            </Card>
          )}
        </div>

        {/* Yanıt Formu */}
        {contact.status !== "CLOSED" && (
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">Ek Mesaj Gönder</h3>
            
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
                {isSubmitting ? "Gönderiliyor..." : "Mesaj Gönder"}
              </Button>
            </div>
          </Card>
        )}

        {contact.status === "CLOSED" && (
          <Card className="p-6 bg-gray-50">
            <div className="text-center text-gray-600">
              Bu iletişim kaydı kapatılmıştır. Yeni mesaj gönderilemez.
              <br />
              Yeni bir konu için <a href="/iletisim" className="text-blue-600 hover:underline">buradan yeni mesaj gönderebilirsiniz</a>.
            </div>
          </Card>
        )}

        {/* Durum Bilgilendirmesi */}
        <Card className="p-4 mt-6 bg-blue-50">
          <div className="text-sm text-blue-800">
            <strong>Durum Açıklamaları:</strong>
            <ul className="mt-2 space-y-1">
              <li>• <strong>Açık:</strong> Mesajınız alındı, henüz işleme alınmadı</li>
              <li>• <strong>İşlemde:</strong> Mesajınız inceleniyor veya yanıt hazırlanıyor</li>
              <li>• <strong>Kapalı:</strong> Mesajınız çözüldü ve kapatıldı</li>
            </ul>
          </div>
        </Card>
      </div>
    </div>
  );
}
