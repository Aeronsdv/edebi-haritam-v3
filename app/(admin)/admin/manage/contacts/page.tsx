"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import toast from "react-hot-toast";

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

export default function AdminContactsPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>({});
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
        <div className="text-lg">Yükleniyor...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">İletişim Yönetimi</h1>
        
        {/* İstatistikler */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card className="p-4">
            <h3 className="text-lg font-semibold mb-2">Duruma Göre</h3>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span>Açık:</span>
                <span className="font-bold text-red-600">{stats.byStatus?.OPEN || 0}</span>
              </div>
              <div className="flex justify-between">
                <span>İşlemde:</span>
                <span className="font-bold text-yellow-600">{stats.byStatus?.IN_PROGRESS || 0}</span>
              </div>
              <div className="flex justify-between">
                <span>Kapalı:</span>
                <span className="font-bold text-green-600">{stats.byStatus?.CLOSED || 0}</span>
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <h3 className="text-lg font-semibold mb-2">Kategoriye Göre</h3>
            <div className="space-y-2">
              {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                <div key={key} className="flex justify-between">
                  <span>{label}:</span>
                  <span className="font-bold">{stats.byCategory?.[key] || 0}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-4">
            <h3 className="text-lg font-semibold mb-2">Toplam</h3>
            <div className="text-2xl font-bold text-blue-600">
              {contacts.length}
            </div>
            <div className="text-sm text-gray-600">İletişim Mesajı</div>
          </Card>
        </div>

        {/* Filtreler */}
        <Card className="p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Durum</label>
              <select
                value={filters.status}
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                className="w-full p-2 border rounded-md"
              >
                <option value="">Tümü</option>
                <option value="OPEN">Açık</option>
                <option value="IN_PROGRESS">İşlemde</option>
                <option value="CLOSED">Kapalı</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Kategori</label>
              <select
                value={filters.category}
                onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                className="w-full p-2 border rounded-md"
              >
                <option value="">Tümü</option>
                {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Arama</label>
              <Input
                type="text"
                placeholder="Başlık, isim veya email ara..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              />
            </div>
          </div>
        </Card>
      </div>

      {/* İletişim Listesi */}
      <div className="space-y-4">
        {contacts
          .filter((contact) =>
            filters.search === "" ||
            contact.title.toLowerCase().includes(filters.search.toLowerCase()) ||
            contact.name.toLowerCase().includes(filters.search.toLowerCase()) ||
            contact.email.toLowerCase().includes(filters.search.toLowerCase())
          )
          .map((contact) => (
            <Card key={contact.id} className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-semibold">{contact.title}</h3>
                    <Badge className={STATUS_LABELS[contact.status as keyof typeof STATUS_LABELS].color}>
                      {STATUS_LABELS[contact.status as keyof typeof STATUS_LABELS].label}
                    </Badge>
                    <Badge variant="outline">
                      {CATEGORY_LABELS[contact.category as keyof typeof CATEGORY_LABELS]}
                    </Badge>
                  </div>
                  
                  <div className="text-sm text-gray-600 mb-2">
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
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => router.push(`/admin/contacts/${contact.id}`)}
                  >
                    Detay / Yanıtla
                  </Button>
                  
                  {contact.status !== "CLOSED" && (
                    <select
                      value={contact.status}
                      onChange={(e) => updateContactStatus(contact.id, e.target.value)}
                      className="px-3 py-1 border rounded text-sm"
                    >
                      <option value="OPEN">Açık</option>
                      <option value="IN_PROGRESS">İşlemde</option>
                      <option value="CLOSED">Kapalı</option>
                    </select>
                  )}
                </div>
              </div>

              {/* Son mesaj önizlemesi */}
              {contact.messages.length > 0 && (
                <div className="bg-gray-50 p-3 rounded-md">
                  <div className="text-sm font-medium mb-1">
                    Son mesaj - {contact.messages[0].authorName} 
                    ({contact.messages[0].isFromUser ? "Kullanıcı" : "Destek"})
                  </div>
                  <div className="text-sm text-gray-600 line-clamp-2">
                    {contact.messages[0].content.substring(0, 200)}
                    {contact.messages[0].content.length > 200 && "..."}
                  </div>
                </div>
              )}
            </Card>
          ))}

        {contacts.length === 0 && (
          <Card className="p-8 text-center">
            <div className="text-gray-500">Henüz iletişim mesajı bulunmuyor.</div>
          </Card>
        )}
      </div>
    </div>
  );
}
