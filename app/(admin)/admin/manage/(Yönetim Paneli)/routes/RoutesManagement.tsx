"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Edit, Save, X, Eye, MapPin, User, Calendar, Filter, Users, ChevronDown, Search, Trash2 } from "lucide-react";

interface Route {
  id: string;
  title: string;
  description: string | null;
  views: number;
  createdAt: string | Date;
  user: {
    name: string | null;
    email: string | null;
  };
  _count: {
    markers: number;
    routeViews: number;
  };
}

interface RoutesManagementProps {
  routes: Route[];
}

export default function RoutesManagement({ routes }: RoutesManagementProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ title: "", description: "" });
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [userFilter, setUserFilter] = useState("");
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [userSearchTerm, setUserSearchTerm] = useState("");
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Benzersiz kullanıcıları al
  const uniqueUsers = Array.from(
    new Map(
      routes.map(route => [
        route.user.email,
        {
          name: route.user.name,
          email: route.user.email,
          routeCount: routes.filter(r => r.user.email === route.user.email).length
        }
      ])
    ).values()
  ).sort((a, b) => b.routeCount - a.routeCount);

  // Kullanıcı arama sonuçlarını filtrele
  const filteredUsers = uniqueUsers.filter(user => {
    const searchLower = userSearchTerm.toLowerCase();
    return (
      (user.name?.toLowerCase().includes(searchLower)) ||
      (user.email?.toLowerCase().includes(searchLower))
    );
  });

  const filteredRoutes = routes.filter(route => {
    const matchesSearch = 
      route.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      route.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      route.user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      route.user.email?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesUserFilter = !selectedUser || route.user.email === selectedUser;
    
    return matchesSearch && matchesUserFilter;
  });

  const handleEdit = (route: Route) => {
    setEditingId(route.id);
    setEditForm({
      title: route.title,
      description: route.description || "",
    });
  };

  const handleSave = async () => {
    if (!editingId) return;

    setLoading(true);
    try {
      const response = await fetch(`/api/admin/routes/${editingId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(editForm),
      });

      if (response.ok) {
        window.location.reload();
      } else {
        alert("Güncelleme sırasında hata oluştu");
      }
    } catch (error) {
      console.error("Güncelleme hatası:", error);
      alert("Güncelleme sırasında hata oluştu");
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditForm({ title: "", description: "" });
  };

  const handleUserSelect = (user: any) => {
    setSelectedUser(user.email);
    setUserSearchTerm(user.name || user.email);
    setShowUserDropdown(false);
  };

  const clearUserFilter = () => {
    setSelectedUser(null);
    setUserSearchTerm("");
  };

  const handleDelete = async (routeId: string, routeTitle: string) => {
    const route = routes.find(r => r.id === routeId);
    if (!route) return;

    const confirmMessage = `"${routeTitle}" adlı rotayı silmek istediğinizden emin misiniz?

Rota Detayları:
• ${route._count.markers} marker
• ${route._count.routeViews} görüntülenme
• Oluşturan: ${route.user.name || route.user.email}

⚠️ Bu işlem geri alınamaz ve rotaya ait tüm veriler silinecektir.`;

    const confirmDelete = window.confirm(confirmMessage);

    if (!confirmDelete) return;

    setDeletingId(routeId);
    try {
      const response = await fetch(`/api/admin/routes/${routeId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        // Başarılı silme mesajı
        alert("Rota başarıyla silindi!");
        window.location.reload();
      } else {
        const error = await response.json();
        alert(error.error || "Silme sırasında hata oluştu");
      }
    } catch (error) {
      console.error("Silme hatası:", error);
      alert("Silme sırasında hata oluştu");
    } finally {
      setDeletingId(null);
    }
  };

  // Dropdown dışına tıklandığında kapat
  const dropdownRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowUserDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const formatDate = (dateString: string | Date) => {
    return new Date(dateString).toLocaleDateString("tr-TR", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="space-y-6">
      {/* Arama ve Filtreleme */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1">
          <Input
            placeholder="Rota ara..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-white/5 border-white/10"
          />
        </div>
        
        {/* Kullanıcı Filtresi */}
        <div className="md:w-80 relative" ref={dropdownRef}>
          <div className="relative">
            <Input
              placeholder="Kullanıcı ara ve seç..."
              value={userSearchTerm}
              onChange={(e) => {
                setUserSearchTerm(e.target.value);
                setShowUserDropdown(true);
                if (!e.target.value) {
                  setSelectedUser(null);
                }
              }}
              onFocus={() => setShowUserDropdown(true)}
              className="bg-white/5 border-white/10 pr-10"
            />
            <div className="absolute right-3 top-1/2 transform -translate-y-1/2 pointer-events-none">
              <ChevronDown className="w-4 h-4 text-neutral-400" />
            </div>
            {selectedUser && (
              <Button
                onClick={clearUserFilter}
                variant="ghost"
                size="sm"
                className="absolute right-8 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0 hover:bg-white/10"
              >
                <X className="w-3 h-3" />
              </Button>
            )}
          </div>

          {/* Dropdown */}
          {showUserDropdown && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-neutral-800 border border-white/10 rounded-md shadow-lg z-50 max-h-60 overflow-y-auto">
              {userSearchTerm && !selectedUser && (
                <div
                  onClick={clearUserFilter}
                  className="px-3 py-2 hover:bg-white/10 cursor-pointer border-b border-white/5"
                >
                  <div className="flex items-center gap-2 text-neutral-300">
                    <Users className="w-4 h-4" />
                    <span>Tüm Kullanıcılar</span>
                  </div>
                </div>
              )}
              
              {filteredUsers.length === 0 ? (
                <div className="px-3 py-2 text-neutral-400 text-sm">
                  Kullanıcı bulunamadı
                </div>
              ) : (
                filteredUsers.map((user) => (
                  <div
                    key={user.email || 'unknown'}
                    onClick={() => handleUserSelect(user)}
                    className={`px-3 py-2 hover:bg-white/10 cursor-pointer ${
                      selectedUser === user.email ? 'bg-blue-500/20' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-neutral-400" />
                        <div>
                          <p className="text-sm font-medium text-white">
                            {user.name || user.email}
                          </p>
                          {user.name && (
                            <p className="text-xs text-neutral-400">{user.email}</p>
                          )}
                        </div>
                      </div>
                      <span className="text-xs text-neutral-400 bg-white/10 px-2 py-1 rounded">
                        {user.routeCount} rota
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* İstatistikler */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4 bg-white/5 border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-500/20 rounded-lg">
              <MapPin className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <p className="text-sm text-neutral-400">Toplam Rota</p>
              <p className="text-xl font-semibold">{routes.length}</p>
            </div>
          </div>
        </Card>
        
        <Card className="p-4 bg-white/5 border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-500/20 rounded-lg">
              <Users className="w-5 h-5 text-green-400" />
            </div>
            <div>
              <p className="text-sm text-neutral-400">Aktif Kullanıcı</p>
              <p className="text-xl font-semibold">{uniqueUsers.length}</p>
            </div>
          </div>
        </Card>
        
        <Card className="p-4 bg-white/5 border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-500/20 rounded-lg">
              <Filter className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <p className="text-sm text-neutral-400">Filtrelenmiş</p>
              <p className="text-xl font-semibold">{filteredRoutes.length}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Seçili Kullanıcı Bilgisi */}
      {selectedUser && (
        <Card className="p-4 bg-blue-500/10 border-blue-500/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <User className="w-5 h-5 text-blue-400" />
              <div>
                <p className="font-medium text-blue-300">
                  {uniqueUsers.find(u => u.email === selectedUser)?.name || selectedUser}
                </p>
                <p className="text-sm text-blue-400">
                  {filteredRoutes.length} rota bulundu
                </p>
              </div>
            </div>
            <Button
              onClick={clearUserFilter}
              variant="outline"
              size="sm"
              className="border-blue-500/20 hover:bg-blue-500/10 text-blue-300"
            >
              <X className="w-4 h-4 mr-2" />
              Filtreyi Temizle
            </Button>
          </div>
        </Card>
      )}

      {/* Rotalar Listesi */}
      <div className="space-y-4">
        {filteredRoutes.length === 0 ? (
          <Card className="p-6 bg-white/5 border-white/10">
            <p className="text-center text-neutral-400">
              {searchTerm ? "Arama kriterlerine uygun rota bulunamadı" : "Henüz rota bulunmuyor"}
            </p>
          </Card>
        ) : (
          filteredRoutes.map((route) => (
            <Card key={route.id} className="p-6 bg-white/5 border-white/10">
              {editingId === route.id ? (
                <div className="space-y-4">
                  <Input
                    value={editForm.title}
                    onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                    placeholder="Rota başlığı"
                    className="bg-white/10 border-white/20"
                  />
                  <Textarea
                    value={editForm.description}
                    onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                    placeholder="Rota açıklaması"
                    className="bg-white/10 border-white/20"
                    rows={3}
                  />
                  <div className="flex gap-2">
                    <Button
                      onClick={handleSave}
                      disabled={loading}
                      size="sm"
                      className="bg-green-600 hover:bg-green-700"
                    >
                      <Save className="w-4 h-4 mr-2" />
                      {loading ? "Kaydediliyor..." : "Kaydet"}
                    </Button>
                    <Button
                      onClick={handleCancel}
                      variant="outline"
                      size="sm"
                      className="border-white/20 hover:bg-white/10"
                    >
                      <X className="w-4 h-4 mr-2" />
                      İptal
                    </Button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold">{route.title}</h3>
                        <div className="px-2 py-1 bg-blue-500/20 rounded-full text-xs text-blue-300">
                          {route.user.name || route.user.email}
                        </div>
                      </div>
                      {route.description && (
                        <p className="text-neutral-300 mb-3">{route.description}</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={() => handleEdit(route)}
                        variant="outline"
                        size="sm"
                        className="border-white/20 hover:bg-white/10"
                      >
                        <Edit className="w-4 h-4 mr-2" />
                        Düzenle
                      </Button>
                      <Button
                        onClick={() => handleDelete(route.id, route.title)}
                        disabled={deletingId === route.id || editingId === route.id}
                        variant="outline"
                        size="sm"
                        className="border-red-500/20 hover:bg-red-500/10 text-red-400 hover:text-red-300 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        {deletingId === route.id ? "Siliniyor..." : "Sil"}
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div className="flex items-center gap-2 text-neutral-400">
                      <MapPin className="w-4 h-4" />
                      <span>{route._count.markers} marker</span>
                    </div>
                    <div className="flex items-center gap-2 text-neutral-400">
                      <Eye className="w-4 h-4" />
                      <span>{route._count.routeViews} görüntülenme</span>
                    </div>
                    <div className="flex items-center gap-2 text-neutral-400">
                      <Calendar className="w-4 h-4" />
                      <span>{formatDate(route.createdAt)}</span>
                    </div>
                  </div>
                </div>
              )}
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
