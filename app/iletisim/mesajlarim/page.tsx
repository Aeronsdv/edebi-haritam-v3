"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import toast from "react-hot-toast";
import { motion } from "framer-motion";
import { MessageCircle, Plus, Clock, CheckCircle, AlertCircle } from "lucide-react";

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

export default function MyContactsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === "loading") return;
    
    if (!session?.user) {
      router.push("/");
      return;
    }
    
    fetchContacts();
  }, [session, status, router]);

  const fetchContacts = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/contact");
      if (response.ok) {
        const data = await response.json();
        setContacts(data);
      } else {
        throw new Error("Veriler yüklenemedi");
      }
    } catch (error) {
      console.error("Error fetching contacts:", error);
      toast.error("Mesajlar yüklenirken hata oluştu");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("tr-TR", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };
  if (status === "loading" || loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-lg text-foreground">Yükleniyor...</div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[98.6rem] px-10 max-sm:px-5 pb-24 max-2xl:mt-20">
      {/* Hero Section */}
      <motion.section 
        className="mb-8"
        initial={{ opacity: 0, y: -25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.5, delay: 0.3 }}
      >
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <h1 className="text-4xl font-bold text-foreground">Mesajlarım</h1>
            </div>
            <p className="text-lg dark:text-neutral-400 text-neutral-500">
              Gönderdiğiniz iletişim mesajlarınızı buradan takip edebilirsiniz
            </p>
          </div>
          <Link href="/iletisim">
            <Button className="!bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded-xl transition-all hover:scale-105 flex items-center gap-2 transition-all hover:scale-105 active:scale-95 active:rounded-3xl">
              <Plus size={20} />
              Yeni Mesaj Gönder
            </Button>
          </Link>
        </div>
      </motion.section>

      {/* Mesaj Listesi */}
      <motion.div 
        className="space-y-6"
        initial={{ opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.5, delay: 0.5 }}
      >
        {contacts.map((contact, index) => {
          const StatusIcon = STATUS_LABELS[contact.status as keyof typeof STATUS_LABELS].icon;
          return (
            <Link
              key={contact.id}
              href={`/iletisim/mesajlarim/${contact.id}`}
              className="gap-4 flex flex-col"
            >
              <motion.div
                key={contact.id}
                initial={{ opacity: 0, x: -25 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              >
                <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl p-6 transition-all duration-300">
                  <div className="flex flex-col lg:flex-row justify-between items-start gap-4 mb-6">
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-3 mb-3">
                        <h3 className="text-3xl font-bold text-foreground">{contact.title}</h3>
                        <div className={`flex items-center gap-1 px-3 py-1 rounded-full border ${STATUS_LABELS[contact.status as keyof typeof STATUS_LABELS].color}`}>
                          <StatusIcon size={14} />
                          <span className="text-sm font-medium">
                            {STATUS_LABELS[contact.status as keyof typeof STATUS_LABELS].label}
                          </span>
                        </div>
                        <Badge className="dark:bg-white/5 bg-black/5 dark:text-white text-neutral-900 py-1.5">
                          {CATEGORY_LABELS[contact.category as keyof typeof CATEGORY_LABELS]}
                        </Badge>
                      </div>
                      
                      <div className="text-sm dark:text-neutral-400 text-neutral-500 mb-2">
                        <Clock size={14} className="inline mr-1" />
                        Gönderilme: {formatDate(contact.createdAt)}
                      </div>
                      
                      <div className="text-sm dark:text-neutral-400 text-neutral-500">
                        Takip Numarası: <span className="font-mono font-semibold text-blue-500 dark:text-blue-400">{contact.id.slice(-8)}</span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-3">
                      {contact.messages.length > 0 && (
                        <div className="text-sm dark:text-neutral-400 text-neutral-500 font-medium flex items-center gap-1">
                          <MessageCircle size={14} />
                          {contact.messages.length} yanıt var
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Son mesaj önizlemesi */}
                  {contact.messages.length > 0 && (
                    <div className="dark:bg-blue-500/20 bg-blue-100 dark:text-blue-400 text-blue-700 p-4 rounded-xl mt-4">
                      <div className="text-sm font-medium mb-2 dark:text-white text-blue-700">
                        Son yanıt - {contact.messages[contact.messages.length - 1].authorName}
                        <span className="ml-2 px-2 py-1 dark:bg-blue-500/20 bg-blue-100 dark:text-blue-400 text-blue-700 rounded-full text-xs">
                          {contact.messages[contact.messages.length - 1].isFromUser ? "Siz" : "Destek Ekibi"}
                        </span>
                      </div>
                      <div className="text-sm dark:text-white text-blue-700 line-clamp-2 mb-2">
                        {contact.messages[contact.messages.length - 1].content.substring(0, 150)}
                        {contact.messages[contact.messages.length - 1].content.length > 150 && "..."}
                      </div>
                      <div className="text-xs dark:text-neutral-400 text-neutral-500">
                        {formatDate(contact.messages[contact.messages.length - 1].createdAt)}
                      </div>
                    </div>
                  )}

                  {contact.messages.length === 0 && contact.status === "OPEN" && (
                    <div className="dark:bg-yellow-500/20 bg-yellow-100 dark:text-yellow-400 text-yellow-700 p-4 rounded-xl mt-4">
                      <div className="text-sm dark:text-white text-yellow-700 flex items-center gap-2">
                        <Clock size={16} />
                        Mesajınız henüz yanıtlanmadı. Genellikle 24-48 saat içerisinde yanıt verilmektedir.
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            </Link>
          );
        })}

        {contacts.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.5, delay: 0.7 }}
          >
            <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl p-12 text-center">
              <MessageCircle size={48} className="mx-auto dark:text-neutral-400 text-neutral-500 mb-4" />
              <div className="dark:text-neutral-400 text-neutral-500 mb-6 text-lg">
                Henüz hiç iletişim mesajı göndermediniz.
              </div>
              <Link href="/iletisim">
                <Button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded-md transition duration-300 hover:scale-105 flex items-center gap-2 mx-auto">
                  <Plus size={20} />
                  İlk Mesajınızı Gönderin
                </Button>
              </Link>
            </div>
          </motion.div>
        )}
      </motion.div>

      {/* Bilgilendirme */}
      <motion.div
        initial={{ opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.5, delay: 0.9 }}
      >
        <div className="rounded-3xl border-2 dark:border-white/5 border-black/5 dark:bg-white/5 bg-black/5 p-6 mt-8">
          <div className="flex items-center gap-3 mb-4">

            <h3 className="text-lg font-semibold text-foreground">💡 Bilgi</h3>
          </div>
          <ul className="text-sm dark:text-neutral-400 text-neutral-500 space-y-3">
            <li className="flex items-center gap-2">
              <span className="text-blue-500 dark:text-blue-400">•</span>
              Mesajlarınıza genellikle 24-48 saat içerisinde yanıt verilmektedir
            </li>
            <li className="flex items-center gap-2">
              <span className="text-blue-500 dark:text-blue-400">•</span>
              Takip numaranızı not alarak durumunu kolayca takip edebilirsiniz
            </li>
            <li className="flex items-center gap-2">
              <span className="text-blue-500 dark:text-blue-400">•</span>
              Kapalı durumundaki mesajlarda yeni yanıt gönderemezsiniz
            </li>
            <li className="flex items-center gap-2">
              <span className="text-blue-500 dark:text-blue-400">•</span>
              Acil durumlar için doğrudan e-posta ile iletişime geçebilirsiniz
            </li>
          </ul>
        </div>
      </motion.div>
    </div>
  );
}
