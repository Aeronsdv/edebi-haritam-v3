"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import toast from "react-hot-toast";
import { 
  Clock, 
  CheckCircle, 
  AlertCircle
} from "lucide-react";

interface Contact {
  id: string;
  title: string;
  category: string;
  status: string;
  name: string;
  email: string;
  createdAt: string;
  user?: {
    id: string;
    name: string;
    email: string;
  };
  messages: Array<{
    id: string;
    content: string;
    isFromUser: boolean;
    authorName: string;
    createdAt: string;
  }>;
}

interface ContactStats {
  byStatus?: {
    OPEN?: number;
    IN_PROGRESS?: number;
    CLOSED?: number;
  };
  byCategory?: {
    [key: string]: number;
  };
  total?: number;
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

export default function AdminContactsPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<ContactStats>({});
  const [filters, setFilters] = useState({
    status: "",
    category: "",
    search: "",
  });

  useEffect(() => {
    if (session) {
      fetchContacts();
    }
  }, [session, filters]);

  const fetchContacts = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filters.status) params.append("status", filters.status);
      if (filters.category) params.append("category", filters.category);

      const response = await fetch(`/api/admin/contacts?${params.toString()}`);
      if (response.ok) {
        const data = await response.json();
        setContacts(data.contacts);
        setStats(data.stats);
      } else {
        throw new Error("Veriler yüklenemedi");
      }
    } catch (error) {
      console.error("Error fetching contacts:", error);
      toast.error("İletişim mesajları yüklenirken hata oluştu");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session) {
      fetchContacts();
    }
  }, [session, filters, fetchContacts]);

  const updateContactStatus = async (contactId: string, newStatus: string) => {
    try {
      const response = await fetch(`/api/contact/${contactId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (response.ok) {
        toast.success("Durum güncellendi");
        fetchContacts();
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
      month: "short",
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
  return (
    <div className="pb-24">
      <section className="flex flex-col mx-auto gap-6 items-center justify-center max-w-[98.6rem] max-sm:pl-5 max-sm:pr-5">
        <div className="flex justify-between items-center w-full">
          <div className='flex items-center'>
            <h4 className='text-4xl font-semibold mx-4'>İletişim Yönetimi</h4>
          </div>
        </div>

        {/* İstatistikler */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
          <div className="bg-neutral-900 p-4 rounded-xl">
            <h3 className="text-lg font-semibold mb-3 text-white">Duruma Göre</h3>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-neutral-300">Açık:</span>
                <span className="font-bold text-red-400 text-lg">{stats.byStatus?.OPEN || 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-neutral-300">İşlemde:</span>
                <span className="font-bold text-yellow-400 text-lg">{stats.byStatus?.IN_PROGRESS || 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-neutral-300">Kapalı:</span>
                <span className="font-bold text-green-400 text-lg">{stats.byStatus?.CLOSED || 0}</span>
              </div>
            </div>
          </div>

          <div className="bg-neutral-900 p-4 rounded-xl">
            <h3 className="text-lg font-semibold mb-3 text-white">Kategoriye Göre</h3>
            <div className="space-y-2">
              {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                <div key={key} className="flex justify-between items-center">
                  <span className="text-neutral-300">{label}:</span>
                  <span className="font-bold text-blue-400">{stats.byCategory?.[key] || 0}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-neutral-900 p-4 rounded-xl">
            <h3 className="text-lg font-semibold mb-3 text-white">Toplam</h3>
            <div className="text-3xl font-bold text-green-400 mb-2">
              {contacts.length}
            </div>
            <div className="text-sm text-neutral-400">İletişim Mesajı</div>
          </div>
        </div>

        <div className='bg-neutral-900 p-3 px-4 rounded-3xl w-full'>
          {/* Filtreler */}
          <div className="mb-4 flex gap-4 items-center">
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              className="bg-neutral-800 text-white p-2 rounded-lg"
            >
              <option value="">Durum Seç</option>
              <option value="OPEN">Açık</option>
              <option value="IN_PROGRESS">İşlemde</option>
              <option value="CLOSED">Kapalı</option>
            </select>

            <select
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value })}
              className="bg-neutral-800 text-white p-2 rounded-lg"
            >
              <option value="">Kategori Seç</option>
              {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>

            <div className="flex-1">
              <Input
                type="text"
                placeholder="Başlık, isim veya email ara..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                className="bg-neutral-800 border-neutral-700 text-white placeholder:text-neutral-400"
              />
            </div>
          </div>

          {/* İletişim Listesi */}
          <div>
            <ul className='flex flex-col'>
              {contacts
                .filter((contact) =>
                  filters.search === "" ||
                  contact.title.toLowerCase().includes(filters.search.toLowerCase()) ||
                  contact.name.toLowerCase().includes(filters.search.toLowerCase()) ||
                  contact.email.toLowerCase().includes(filters.search.toLowerCase())
                )
                .length > 0 ? (
                contacts
                  .filter((contact) =>
                    filters.search === "" ||
                    contact.title.toLowerCase().includes(filters.search.toLowerCase()) ||
                    contact.name.toLowerCase().includes(filters.search.toLowerCase()) ||
                    contact.email.toLowerCase().includes(filters.search.toLowerCase())
                  )
                  .map((contact) => {
                    const StatusIcon = STATUS_LABELS[contact.status as keyof typeof STATUS_LABELS].icon;
                    return (
                      <li key={contact.id} className='flex items-center justify-between w-full p-4 border-t border-white/10'>
                        <div className="flex items-center gap-4">
                          <div className="flex flex-col">
                            <div className="flex items-center gap-3 mb-2">
                              <h3 className='text-xl font-semibold text-white'>{contact.title}</h3>
                              <div className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium ${STATUS_LABELS[contact.status as keyof typeof STATUS_LABELS].color}`}>
                                <StatusIcon size={12} />
                                {STATUS_LABELS[contact.status as keyof typeof STATUS_LABELS].label}
                              </div>
                              <span className="px-2 bg-white/5 py-1.5 rounded-lg text-xs">
                                {CATEGORY_LABELS[contact.category as keyof typeof CATEGORY_LABELS]}
                              </span>
                            </div>
                            <div className="text-sm text-neutral-300 mb-1 relative">
                              <span className="font-medium">{contact.name}</span> - {contact.email}
                              {contact.user && (
                                <span className="ml-2 text-blue-300 rounded text-xs">
                                  (Kayıtlı Kullanıcı)
                                </span>
                              )}
                            </div>
                            <div className="text-sm text-neutral-500">
                              {formatDate(contact.createdAt)} - Takip: <span className="font-mono text-blue-400">{contact.id.slice(-8)}</span>
                            </div>
                            {contact.messages.length > 0 && (
                              <div className="text-xs text-green-400 mt-1">
                                {contact.messages.length} yanıt var
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col justify-between gap-2">
                          <Button
                            onClick={() => router.push(`/admin/manage/contacts/${contact.id}`)}
                            className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-xl font-medium"
                          >
                            Detay / Yanıtla
                          </Button>
                          
                          {contact.status !== "CLOSED" && (
                            <select
                              value={contact.status}
                              onChange={(e) => updateContactStatus(contact.id, e.target.value)}
                              className="bg-neutral-800 text-white px-3 py-2 rounded-xl text-sm border-0"
                            >
                              <option value="OPEN">Açık</option>
                              <option value="IN_PROGRESS">İşlemde</option>
                              <option value="CLOSED">Kapalı</option>
                            </select>
                          )}
                        </div>
                      </li>
                    );
                  })
              ) : (
                <li className="p-4 text-center text-neutral-400">Hiç iletişim mesajı bulunamadı.</li>
              )}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
