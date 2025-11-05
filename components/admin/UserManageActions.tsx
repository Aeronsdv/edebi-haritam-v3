"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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

      if (response.ok) {
        window.location.reload();
      } else {
        alert('Bir hata oluştu');
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Bir hata oluştu');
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

      if (response.ok) {
        window.location.reload();
      } else {
        alert('Bir hata oluştu');
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Bir hata oluştu');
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

      if (response.ok) {
        window.location.reload();
      } else {
        alert('Bir hata oluştu');
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Bir hata oluştu');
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

      if (response.ok) {
        window.location.reload();
      } else {
        const data = await response.json();
        alert(data.error || 'Bir hata oluştu');
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Bir hata oluştu');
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

      if (response.ok) {
        window.location.reload();
      } else {
        alert('Bir hata oluştu');
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Bir hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="flex gap-2">
        <Button
          onClick={() => setShowBadgeModal(true)}
          size="sm"
          variant="outline"
          className="border-neutral-600 hover:bg-neutral-700"
        >
          <Award className="w-4 h-4 mr-1" />
          Badge
        </Button>

        <Button
          onClick={handleToggleVerified}
          size="sm"
          variant="outline"
          className={user.verified ? "border-blue-500 text-blue-400" : "border-neutral-600"}
          disabled={loading}
        >
          <BadgeCheck className="w-4 h-4 mr-1" />
          {user.verified ? 'Onayı Kaldır' : 'Onayla'}
        </Button>
        
        <Button
          onClick={handleToggleAdmin}
          size="sm"
          variant="outline"
          className={user.isAdmin ? "border-blue-500 text-blue-400" : "border-neutral-600"}
          disabled={loading}
        >
          <Shield className="w-4 h-4 mr-1" />
          {user.isAdmin ? 'Admin Kaldır' : 'Admin Yap'}
        </Button>
        
        <Button
          onClick={handleToggleBan}
          size="sm"
          variant="outline"
          className={user.isBanned ? "border-green-500 text-green-400" : "border-red-500 text-red-400"}
          disabled={loading}
        >
          {user.isBanned ? (
            <>
              <UserCheck className="w-4 h-4 mr-1" />
              Yasağı Kaldır
            </>
          ) : (
            <>
              <UserX className="w-4 h-4 mr-1" />
              Yasakla
            </>
          )}
        </Button>
      </div>

      {/* Badge Modal */}
      {showBadgeModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-neutral-800 rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Badge Yönetimi</h3>
              <Button
                onClick={() => setShowBadgeModal(false)}
                size="sm"
                variant="ghost"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-medium mb-2 text-neutral-300">
                  Mevcut Badge'ler
                </h4>
                <div className="space-y-2">
                  {userBadges.length > 0 ? (
                    userBadges.map((userBadge) => (
                      <div
                        key={userBadge.id}
                        className="flex items-center justify-between p-2 bg-neutral-700 rounded"
                      >
                        <Badge className={`${userBadge.badge.color} ${userBadge.badge.textColor}`}>
                          {userBadge.badge.name}
                        </Badge>
                        <Button
                          onClick={() => handleRemoveBadge(userBadge.badgeId)}
                          size="sm"
                          variant="ghost"
                          className="text-red-400 hover:text-red-300"
                          disabled={loading}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))
                  ) : (
                    <p className="text-neutral-400 text-sm">Henüz badge yok</p>
                  )}
                </div>
              </div>

              <div>
                <h4 className="text-sm font-medium mb-2 text-neutral-300">
                  Badge Ekle
                </h4>
                <div className="space-y-2">
                  {allBadges
                    .filter(badge => !userBadgeIds.includes(badge.id))
                    .map((badge) => (
                      <div
                        key={badge.id}
                        className="flex items-center justify-between p-2 bg-neutral-700 rounded"
                      >
                        <div>
                          <Badge className={`${badge.color} ${badge.textColor} mr-2`}>
                            {badge.name}
                          </Badge>
                          {badge.description && (
                            <p className="text-xs text-neutral-400 mt-1">
                              {badge.description}
                            </p>
                          )}
                        </div>
                        <Button
                          onClick={() => handleAddBadge(badge.id)}
                          size="sm"
                          variant="ghost"
                          className="text-green-400 hover:text-green-300"
                          disabled={loading}
                        >
                          <Plus className="w-4 h-4" />
                        </Button>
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
