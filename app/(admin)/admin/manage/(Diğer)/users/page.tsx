import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { 
  User, 
  Shield, 
  Ban, 
  Calendar, 
  Mail, 
  Award,
  Settings,
  Search,
  Filter,
  BadgeCheck
} from "lucide-react";
import UserManageActions from "@/components/admin/UserManageActions";
import Image from "next/image";

export default async function UsersManagePage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    redirect("/");
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
  });

  if (!user?.isAdmin) {
    redirect("/");
  }

  // Kullanıcıları çek
  const users = await prisma.user.findMany({
    include: {
      userBadges: {
        include: {
          badge: true
        }
      },
      _count: {
        select: {
          routes: true,
          collections: true,
          artistEdits: true,
          bookEdits: true
        }
      }
    },
    orderBy: {
      createdAt: 'desc'
    }
  });

  // Tüm badge'leri çek
  const allBadges = await prisma.badge.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' }
  });

  return (
    <div className="bg-neutral-900 rounded-3xl p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Kullanıcı Yönetimi</h1>
          <p className="text-neutral-400 mt-1">
            Toplam {users.length} kullanıcı
          </p>
        </div>
        
        <div className="flex gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Kullanıcı ara..."
              className="bg-neutral-800 border border-neutral-700 rounded-lg pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button className="bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-sm hover:bg-neutral-700 transition-colors">
            <Filter className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {users.map((user) => (
          <Card key={user.id} className="bg-neutral-800 border-neutral-700 p-6">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                <div className="relative">
                  {user.image ? (
                    <Image
                      src={user.image}
                      alt={user.name || "User"}
                      width={48}
                      height={48}
                      className="rounded-full"
                    />
                  ) : (
                    <div className="w-12 h-12 bg-neutral-700 rounded-full flex items-center justify-center">
                      <User className="w-6 h-6 text-neutral-400" />
                    </div>
                  )}
                  
                  {/* Admin Badge */}
                  {user.isAdmin && (
                    <div className="absolute -top-1 -right-1 bg-blue-500 rounded-full p-1">
                      <Shield className="w-3 h-3 text-white" />
                    </div>
                  )}
                  
                  {/* Banned Badge */}
                  {user.isBanned && (
                    <div className="absolute -top-1 -right-1 bg-red-500 rounded-full p-1">
                      <Ban className="w-3 h-3 text-white" />
                    </div>
                  )}
                </div>
                
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-lg">
                      {user.name || "İsimsiz Kullanıcı"}
                    </h3>
                    {user.verified && (
                      <BadgeCheck size={20} className="text-white fill-blue-500 flex-shrink-0" />
                    )}
                    {user.isAdmin && (
                      <Badge className="bg-blue-500 text-white text-xs">
                        Admin
                      </Badge>
                    )}
                    {user.isBanned && (
                      <Badge className="bg-red-500 text-white text-xs">
                        Banned
                      </Badge>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-4 text-sm text-neutral-400 mb-2">
                    <span className="flex items-center gap-1">
                      <Mail className="w-4 h-4" />
                      {user.email}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      {new Date(user.createdAt).toLocaleDateString('tr-TR')}
                    </span>
                  </div>

                  {/* Kullanıcı İstatistikleri */}
                  <div className="flex gap-4 text-sm mb-3">
                    <span className="text-neutral-300">
                      <strong>{user._count.routes}</strong> Rota
                    </span>
                    <span className="text-neutral-300">
                      <strong>{user._count.collections}</strong> Koleksiyon
                    </span>
                    <span className="text-neutral-300">
                      <strong>{user._count.artistEdits + user._count.bookEdits}</strong> Düzenleme
                    </span>
                  </div>

                  {/* User Badges */}
                  {user.userBadges.length > 0 && (
                    <div className="flex gap-2 flex-wrap">
                      {user.userBadges.map((userBadge) => (
                        <Badge
                          key={userBadge.id}
                          className={`${userBadge.badge.color} ${userBadge.badge.textColor} text-xs flex items-center gap-1`}
                        >
                          {userBadge.badge.icon && (
                            <Award className="w-3 h-3" />
                          )}
                          {userBadge.badge.name}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Actions */}
              <UserManageActions 
                user={user} 
                allBadges={allBadges}
                userBadges={user.userBadges}
              />
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
