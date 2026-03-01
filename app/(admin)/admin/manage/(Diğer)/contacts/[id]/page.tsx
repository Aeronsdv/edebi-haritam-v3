"use client";

import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import MDEditor from "@uiw/react-md-editor";
import toast from "react-hot-toast";
import BackButton from "@/components/BackButton";
import {
  User,
  Clock,
  CheckCircle,
  AlertCircle,
  Send,
  Trash2,
  Mail,
  MessageSquare,
  MessageCircle,
  Tag,
  Hash,
  Loader2,
  ShieldCheck,
  ChevronDown,
} from "lucide-react";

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
  OPEN: { label: "Açık", color: "bg-green-500/15 text-green-500", icon: CheckCircle },
  IN_PROGRESS: { label: "İşlemde", color: "bg-yellow-500/15 text-yellow-500", icon: Clock },
  CLOSED: { label: "Kapalı", color: "bg-red-500/15 text-red-500", icon: AlertCircle },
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
  const [statusDropdownOpen, setStatusDropdownOpen] = useState(false);

  useEffect(() => {
    if (session) {
      fetchContact();
    }
  }, [session, resolvedParams.id]);

  const fetchContact = async () => {
    try {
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
    }
    try {
      setIsSubmitting(true);
      const response = await fetch(`/api/contact/${resolvedParams.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: replyContent, isFromUser: false }),
      });
      if (response.ok) {
        toast.success("Yanıt gönderildi");
        setReplyContent("");
        fetchContact();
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

  const updateStatus = async (newStatus: string) => {
    try {
      const response = await fetch(`/api/contact/${resolvedParams.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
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

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString("tr-TR", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <BackButton />
          <div>
            <h1 className="text-2xl font-bold dark:text-white text-neutral-900">İletişim Detayı</h1>
            <p className="dark:text-neutral-400 text-neutral-500 mt-1 text-sm">Mesaj yükleniyor...</p>
          </div>
        </div>
        <div className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl flex flex-col items-center justify-center py-20 gap-3">
          <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin dark:text-blue-400 text-blue-600" />
          </div>
          <p className="dark:text-neutral-400 text-neutral-500 text-sm">Yükleniyor...</p>
        </div>
      </div>
    );
  }

  if (!contact) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <BackButton />
          <h1 className="text-2xl font-bold dark:text-white text-neutral-900">İletişim Detayı</h1>
        </div>
        <div className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl flex flex-col items-center justify-center py-20 gap-3">
          <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
            <MessageSquare className="w-8 h-8 dark:text-neutral-500 text-neutral-400" />
          </div>
          <p className="dark:text-neutral-300 text-neutral-600 text-lg font-medium">İletişim bulunamadı</p>
          <Button
            onClick={() => router.back()}
            className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white hover:bg-black/10 dark:hover:bg-white/10 rounded-xl transition-all"
          >
            Geri Dön
          </Button>
        </div>
      </div>
    );
  }

  const statusInfo = STATUS_LABELS[contact.status as keyof typeof STATUS_LABELS];
  const StatusIcon = statusInfo?.icon ?? AlertCircle;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BackButton />
          <div>
            <h1 className="text-2xl font-bold dark:text-white text-neutral-900">İletişim Detayı</h1>
            <p className="dark:text-neutral-400 text-neutral-500 mt-1 text-sm">
              {contact.title}
            </p>
          </div>
        </div>

        {/* Status selector */}
        <Popover open={statusDropdownOpen} onOpenChange={setStatusDropdownOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border-2 text-sm font-medium transition-all hover:scale-105 active:scale-95 outline-none ${
                contact.status === "OPEN"
                  ? "dark:bg-green-500/15 bg-green-100 dark:border-green-500/30 border-green-300 dark:text-green-300 text-green-700"
                  : contact.status === "IN_PROGRESS"
                  ? "dark:bg-yellow-500/15 bg-yellow-100 dark:border-yellow-500/30 border-yellow-300 dark:text-yellow-300 text-yellow-700"
                  : "dark:bg-red-500/15 bg-red-100 dark:border-red-500/30 border-red-300 dark:text-red-300 text-red-700"
              }`}
            >
              <StatusIcon className="w-4 h-4" />
              {statusInfo?.label}
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${statusDropdownOpen ? "rotate-180" : ""}`} />
            </button>
          </PopoverTrigger>
          <PopoverContent
            className="w-44 p-1.5 dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-2xl backdrop-blur-xl"
            align="end"
          >
            {([
              { value: "OPEN", label: "Açık", Icon: CheckCircle, cls: "dark:hover:bg-green-500/15 hover:bg-green-50 dark:text-green-300 text-green-700" },
              { value: "IN_PROGRESS", label: "İşlemde", Icon: Clock, cls: "dark:hover:bg-yellow-500/15 hover:bg-yellow-50 dark:text-yellow-300 text-yellow-700" },
              { value: "CLOSED", label: "Kapalı", Icon: AlertCircle, cls: "dark:hover:bg-red-500/15 hover:bg-red-50 dark:text-red-300 text-red-700" },
            ] as const).map(({ value, label, Icon, cls }) => (
              <button
                key={value}
                type="button"
                onClick={() => { updateStatus(value); setStatusDropdownOpen(false); }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                  contact.status === value
                    ? "dark:bg-white/10 bg-black/5"
                    : "dark:text-neutral-300 text-neutral-700"
                } ${cls}`}
              >
                <Icon className="w-4 h-4" />
                {label}
                {contact.status === value && (
                  <span className="ml-auto w-1.5 h-1.5 rounded-full bg-current" />
                )}
              </button>
            ))}
          </PopoverContent>
        </Popover>
      </div>

      {/* Contact Info Card */}
      <div className="relative overflow-hidden dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-6">
        <div className="absolute inset-0 bg-gradient-to-br dark:from-blue-500/10 dark:via-indigo-500/5 dark:to-transparent from-blue-50 to-indigo-50" aria-hidden />
        <div className="relative">
          {/* Title row */}
          <div className="flex items-center gap-3 flex-wrap mb-4">
            <h2 className="text-xl font-semibold dark:text-white text-neutral-900">{contact.title}</h2>
            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${statusInfo?.color}`}>
              <StatusIcon className="w-3 h-3" />
              {statusInfo?.label}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-600">
              <Tag className="w-3 h-3" />
              {CATEGORY_LABELS[contact.category as keyof typeof CATEGORY_LABELS]}
            </span>
            {contact.user && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium dark:bg-blue-500/15 bg-blue-100 dark:text-blue-300 text-blue-700">
                <ShieldCheck className="w-3 h-3" />
                Kayıtlı Kullanıcı
              </span>
            )}
          </div>

          {/* Meta info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="flex items-center gap-2 dark:bg-white/5 bg-black/5 rounded-2xl px-3 py-2.5">
              <User className="w-4 h-4 dark:text-neutral-400 text-neutral-500 flex-shrink-0" />
              <span className="text-sm dark:text-neutral-200 text-neutral-700 truncate">{contact.name}</span>
            </div>
            <div className="flex items-center gap-2 dark:bg-white/5 bg-black/5 rounded-2xl px-3 py-2.5">
              <Mail className="w-4 h-4 dark:text-neutral-400 text-neutral-500 flex-shrink-0" />
              <span className="text-sm dark:text-neutral-200 text-neutral-700 truncate">{contact.email}</span>
            </div>
            <div className="flex items-center gap-2 dark:bg-white/5 bg-black/5 rounded-2xl px-3 py-2.5">
              <Clock className="w-4 h-4 dark:text-neutral-400 text-neutral-500 flex-shrink-0" />
              <span className="text-sm dark:text-neutral-200 text-neutral-700 truncate">{formatDate(contact.createdAt)}</span>
            </div>
            <div className="flex items-center gap-2 dark:bg-white/5 bg-black/5 rounded-2xl px-3 py-2.5">
              <Hash className="w-4 h-4 dark:text-neutral-400 text-neutral-500 flex-shrink-0" />
              <span className="text-sm font-mono dark:text-blue-400 text-blue-600">{contact.id.slice(-8)}</span>
            </div>
          </div>

          {/* Original message */}
          <div className="mt-4 dark:bg-blue-500/10 bg-blue-50 border dark:border-blue-500/20 border-blue-200 rounded-2xl p-4">
            <h3 className="text-sm font-semibold dark:text-blue-300 text-blue-700 mb-2 flex items-center gap-2">
              <MessageSquare className="w-4 h-4" />
              Orijinal Mesaj
            </h3>
            <p className="text-sm dark:text-blue-100 text-blue-900 leading-relaxed whitespace-pre-wrap">
              {contact.content}
            </p>
          </div>
        </div>
      </div>

      {/* Message History */}
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl overflow-hidden">
        <div className="flex items-center gap-2 px-6 py-4 border-b dark:border-white/5 border-black/5">
          <MessageCircle className="w-5 h-5 dark:text-neutral-400 text-neutral-500" />
          <h2 className="text-base font-semibold dark:text-white text-neutral-900">
            Mesaj Geçmişi
          </h2>
          <span className="ml-1 h-5 px-1.5 text-xs rounded-full dark:bg-white/5 bg-black/5 dark:text-neutral-400 text-neutral-500 flex items-center justify-center">
            {contact.messages.length}
          </span>
        </div>

        {contact.messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 gap-3">
            <div className="w-14 h-14 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
              <MessageCircle className="w-7 h-7 dark:text-neutral-500 text-neutral-400" />
            </div>
            <p className="dark:text-neutral-400 text-neutral-500 text-sm">Henüz yanıt bulunmuyor</p>
          </div>
        ) : (
          <ScrollArea className="h-[420px]">
            <div className="p-4 space-y-3">
              {contact.messages.map((message) => (
                <div
                  key={message.id}
                  className={`rounded-2xl p-4 ${
                    message.isFromUser
                      ? "dark:bg-blue-500/10 bg-blue-50 border dark:border-blue-500/15 border-blue-200 ml-0 lg:ml-10"
                      : "dark:bg-green-500/10 bg-green-50 border dark:border-green-500/15 border-green-200 mr-0 lg:mr-10"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-semibold ${
                          message.isFromUser
                            ? "dark:bg-blue-500/20 bg-blue-200 dark:text-blue-300 text-blue-700"
                            : "dark:bg-green-500/20 bg-green-200 dark:text-green-300 text-green-700"
                        }`}
                      >
                        {message.authorName.charAt(0).toUpperCase()}
                      </div>
                      <span className="text-sm font-medium dark:text-white text-neutral-900">
                        {message.authorName}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                          message.isFromUser
                            ? "dark:bg-blue-500/20 bg-blue-100 dark:text-blue-300 text-blue-700"
                            : "dark:bg-green-500/20 bg-green-100 dark:text-green-300 text-green-700"
                        }`}
                      >
                        {message.isFromUser ? (
                          <><User className="w-3 h-3" /> Kullanıcı</>
                        ) : (
                          <><ShieldCheck className="w-3 h-3" /> Destek</>
                        )}
                      </span>
                    </div>
                    <span className="text-xs dark:text-neutral-500 text-neutral-400">
                      {formatDate(message.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm dark:text-neutral-200 text-neutral-700 leading-relaxed whitespace-pre-wrap">
                    {message.content}
                  </p>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </div>

      {/* Reply Form */}
      {contact.status !== "CLOSED" ? (
        <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-6">
          <h3 className="text-base font-semibold dark:text-white text-neutral-900 mb-4 flex items-center gap-2">
            <Send className="w-5 h-5" />
            Yanıt Gönder
          </h3>

          <div className="mb-4 rounded-2xl overflow-hidden dark:border-white/10 border-black/10 border">
            <MDEditor
              value={replyContent}
              onChange={(value) => setReplyContent(value || "")}
              preview="edit"
              hideToolbar={false}
              height={200}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              onClick={() => setReplyContent("")}
              disabled={isSubmitting || !replyContent.trim()}
              variant="default"
              className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white hover:bg-black/10 dark:hover:bg-white/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl gap-2"
            >
              <Trash2 className="w-4 h-4" />
              Temizle
            </Button>
            <Button
              onClick={sendReply}
              disabled={isSubmitting || !replyContent.trim()}
              className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl hover:scale-105 active:scale-95 active:rounded-3xl transition-all gap-2"
            >
              {isSubmitting ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Gönderiliyor...</>
              ) : (
                <><Send className="w-4 h-4" /> Yanıt Gönder</>
              )}
            </Button>
          </div>
        </div>
      ) : (
        <div className="dark:bg-red-500/10 bg-red-50 border-2 dark:border-red-500/20 border-red-200 rounded-3xl p-6 flex flex-col items-center gap-3 text-center">
          <div className="w-14 h-14 dark:bg-red-500/20 bg-red-100 rounded-full flex items-center justify-center">
            <AlertCircle className="w-7 h-7 dark:text-red-400 text-red-600" />
          </div>
          <p className="font-medium dark:text-red-300 text-red-700">Bu iletişim kaydı kapatılmıştır</p>
          <p className="text-sm dark:text-red-400/70 text-red-500">Yeni yanıt göndermek için durumu değiştirin.</p>
        </div>
      )}
    </div>
  );
}
