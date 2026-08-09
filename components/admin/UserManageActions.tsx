"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { 
  Settings, 
  Award, 
  Ban, 
  Shield, 
  X,
  Plus,
  Trash2,
  UserCheck,
  UserX,
  BadgeCheck
} from "lucide-react";

interface User {
  id: string;
  name: string | null;
  email: string | null;
  isAdmin: boolean;
  isBanned: boolean;
  verified: boolean;
}

interface BadgeData {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  color: string;
  textColor: string;
}

interface UserBadge {
  id: string;
  badgeId: string;
  badge: BadgeData;
}

interface UserManageActionsProps {
  user: User;
  allBadges: BadgeData[];
  userBadges: UserBadge[];
}

export default function UserManageActions({ user, allBadges, userBadges }: UserManageActionsProps) {
  const { toast } = useToast();
  const [showBadgeModal, setShowBadgeModal] = useState(false);
  const [loading, setLoading] = useState(false);
 
  const userBadgeIds = userBadges.map(ub => ub.badgeId);
 
  const handleToggleBan = async () => {
    if (!confirm(`Bu kullanıcıyı ${user.isBanned ? 'yasağını kaldır' : 'yasakla'}?`)) {
      return;
    }
 
    setLoading(true);
    try {
      const response = await fetch('/api/admin/users/toggle-ban', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId: user.id }),
      });
 
      const data = await response.json();
 
      if (response.ok) {
        toast({
          title: "Başarılı",
          description: `Kullanıcı ${user.isBanned ? 'yasağı kaldırıldı' : 'yasaklandı'}.`,
        });
        window.location.reload();
      } else {
        toast({
          title: "İşlem Başarısız",
          description: data.error || "Bir hata oluştu.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error:', error);
      toast({
        title: "Hata",
        description: "Sunucuyla bağlantı kurulamadı.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };
 
  const handleToggleAdmin = async () => {
    if (!confirm(`Bu kullanıcının admin yetkisini ${user.isAdmin ? 'kaldır' : 'ver'}?`)) {
      return;
    }
 
    setLoading(true);
    try {
      const response = await fetch('/api/admin/users/toggle-admin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId: user.id }),
      });
 
      const data = await response.json();
 
      if (response.ok) {
        toast({
          title: "Başarılı",
          description: `Admin yetkisi ${user.isAdmin ? 'kaldırıldı' : 'verildi'}.`,
        });
        window.location.reload();
      } else {
        toast({
          title: "İşlem Başarısız",
          description: data.error || "Bir hata oluştu.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error:', error);
      toast({
        title: "Hata",
        description: "Sunucuyla bağlantı kurulamadı.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };
 
  const handleToggleVerified = async () => {
    if (!confirm(`Bu kullanıcının doğrulanmış durumunu ${user.verified ? 'kaldır' : 'ver'}?`)) {
      return;
    }
 
    setLoading(true);
    try {
      const response = await fetch('/api/admin/users/toggle-verified', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId: user.id }),
      });
 
      const data = await response.json();
 
      if (response.ok) {
        toast({
          title: "Başarılı",
          description: `Kullanıcı onay durumu ${user.verified ? 'kaldırıldı' : 'onaylandı'}.`,
        });
        window.location.reload();
      } else {
        toast({
          title: "İşlem Başarısız",
          description: data.error || "Bir hata oluştu.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error:', error);
      toast({
        title: "Hata",
        description: "Sunucuyla bağlantı kurulamadı.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };
 
  const handleAddBadge = async (badgeId: string) => {
    setLoading(true);
    try {
      const response = await fetch('/api/admin/user-badges', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId: user.id, badgeId }),
      });
 
      const data = await response.json();
 
      if (response.ok) {
        toast({
          title: "Başarılı",
          description: "Rozet başarıyla eklendi.",
        });
        window.location.reload();
      } else {
        toast({
          title: "İşlem Başarısız",
          description: data.error || "Rozet eklenemedi.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error:', error);
      toast({
        title: "Hata",
        description: "Sunucuyla bağlantı kurulamadı.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };
 
  const handleRemoveBadge = async (badgeId: string) => {
    if (!confirm('Bu badge\'i kaldırmak istediğinizden emin misiniz?')) {
      return;
    }
 
    setLoading(true);
    try {
      const response = await fetch('/api/admin/user-badges', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId: user.id, badgeId }),
      });
 
      const data = await response.json();
 
      if (response.ok) {
        toast({
          title: "Başarılı",
          description: "Rozet başarıyla kaldırıldı.",
        });
        window.location.reload();
      } else {
        toast({
          title: "İşlem Başarısız",
          description: data.error || "Rozet kaldırılamadı.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error:', error);
      toast({
        title: "Hata",
        description: "Sunucuyla bağlantı kurulamadı.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="flex gap-1.5">
        <Button
          onClick={() => setShowBadgeModal(true)}
          size="sm"
          variant="outline"
          className="rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 transition-all gap-1"
        >
          <Award className="w-3.5 h-3.5" />
          Badge
        </Button>

        <Button
          onClick={handleToggleVerified}
          size="sm"
          variant="outline"
          className={`rounded-xl hover:scale-105 active:scale-95 transition-all gap-1 ${
            user.verified
              ? 'dark:bg-blue-500/10 bg-blue-50 dark:border-blue-500/30 border-blue-300 dark:text-blue-400 text-blue-600'
              : 'dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10'
          }`}
          disabled={loading}
        >
          <BadgeCheck className="w-3.5 h-3.5" />
          {user.verified ? 'Onayı Kaldır' : 'Onayla'}
        </Button>
        
        <Button
          onClick={handleToggleAdmin}
          size="sm"
          variant="outline"
          className={`rounded-xl hover:scale-105 active:scale-95 transition-all gap-1 ${
            user.isAdmin
              ? 'dark:bg-violet-500/10 bg-violet-50 dark:border-violet-500/30 border-violet-300 dark:text-violet-400 text-violet-600'
              : 'dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10'
          }`}
          disabled={loading}
        >
          <Shield className="w-3.5 h-3.5" />
          {user.isAdmin ? 'Admin Kaldır' : 'Admin Yap'}
        </Button>
        
        <Button
          onClick={handleToggleBan}
          size="sm"
          variant="outline"
          className={`rounded-xl hover:scale-105 active:scale-95 transition-all gap-1 ${
            user.isBanned
              ? 'dark:bg-green-500/10 bg-green-50 dark:border-green-500/30 border-green-300 dark:text-green-400 text-green-600'
              : 'dark:bg-red-500/10 bg-red-50 dark:border-red-500/30 border-red-300 dark:text-red-400 text-red-600'
          }`}
          disabled={loading}
        >
          {user.isBanned ? (
            <>
              <UserCheck className="w-3.5 h-3.5" />
              Yasağı Kaldır
            </>
          ) : (
            <>
              <UserX className="w-3.5 h-3.5" />
              Yasakla
            </>
          )}
        </Button>
      </div>

      {/* Badge Modal */}
      {showBadgeModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto" onClick={() => setShowBadgeModal(false)}>
          <div className="dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-2xl p-6 max-w-md w-full mx-auto shadow-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold dark:text-white text-neutral-900">Badge Yönetimi</h3>
              <button
                onClick={() => setShowBadgeModal(false)}
                className="w-8 h-8 rounded-xl dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 flex items-center justify-center transition-all hover:scale-105 active:scale-95"
              >
                <X className="w-4 h-4 dark:text-neutral-400 text-neutral-500" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-medium mb-2 dark:text-neutral-300 text-neutral-700">
                  Mevcut Badge&apos;ler
                </h4>
                <div className="space-y-1.5">
                  {userBadges.length > 0 ? (
                    userBadges.map((userBadge) => (
                      <div
                        key={userBadge.id}
                        className="flex items-center justify-between p-2.5 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border"
                      >
                        <Badge className={`${userBadge.badge.color} ${userBadge.badge.textColor}`}>
                          {userBadge.badge.name}
                        </Badge>
                        <button
                          onClick={() => handleRemoveBadge(userBadge.badgeId)}
                          className="w-7 h-7 rounded-lg dark:bg-red-500/10 bg-red-50 dark:text-red-400 text-red-500 dark:hover:bg-red-500/20 hover:bg-red-100 flex items-center justify-center transition-all hover:scale-105 active:scale-95"
                          disabled={loading}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  ) : (
                    <p className="dark:text-neutral-500 text-neutral-400 text-sm py-2">Henüz badge yok</p>
                  )}
                </div>
              </div>

              <div>
                <h4 className="text-sm font-medium mb-2 dark:text-neutral-300 text-neutral-700">
                  Badge Ekle
                </h4>
                <div className="space-y-1.5 max-h-[240px] overflow-y-auto">
                  {allBadges
                    .filter(badge => !userBadgeIds.includes(badge.id))
                    .map((badge) => (
                      <div
                        key={badge.id}
                        className="flex items-center justify-between p-2.5 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border"
                      >
                        <div>
                          <Badge className={`${badge.color} ${badge.textColor}`}>
                            {badge.name}
                          </Badge>
                          {badge.description && (
                            <p className="text-xs dark:text-neutral-500 text-neutral-400 mt-1">
                              {badge.description}
                            </p>
                          )}
                        </div>
                        <button
                          onClick={() => handleAddBadge(badge.id)}
                          className="w-7 h-7 rounded-lg dark:bg-green-500/10 bg-green-50 dark:text-green-400 text-green-500 dark:hover:bg-green-500/20 hover:bg-green-100 flex items-center justify-center transition-all hover:scale-105 active:scale-95"
                          disabled={loading}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
