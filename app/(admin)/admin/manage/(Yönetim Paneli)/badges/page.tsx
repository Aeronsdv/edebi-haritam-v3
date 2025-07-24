import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Award, 
  Plus, 
  Edit, 
  Trash2,
  Users,
  Calendar
} from "lucide-react";
import BadgeManageActions from "@/components/admin/BadgeManageActions";

export default async function BadgesManagePage() {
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

  // Badge'leri çek
  const badges = await prisma.badge.findMany({
    include: {
      _count: {
        select: {
          userBadges: true
        }
      }
    },
    orderBy: { name: 'asc' }
  });

  return (
    <div className="bg-neutral-900 rounded-3xl p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Badge Yönetimi</h1>
          <p className="text-neutral-400 mt-1">
            Toplam {badges.length} badge
          </p>
        </div>
        
        <BadgeManageActions />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {badges.map((badge) => (
          <Card key={badge.id} className="bg-neutral-800 border-neutral-700 p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-full ${badge.color}`}>
                  <Award className={`w-5 h-5 ${badge.textColor}`} />
                </div>
                <div>
                  <h3 className="font-semibold">{badge.name}</h3>
                  {badge.description && (
                    <p className="text-sm text-neutral-400 mt-1">
                      {badge.description}
                    </p>
                  )}
                </div>
              </div>
              
              <div className="flex gap-2">
                <Button size="sm" variant="ghost" className="text-neutral-400 hover:text-white">
                  <Edit className="w-4 h-4" />
                </Button>
                <Button size="sm" variant="ghost" className="text-red-400 hover:text-red-300">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
            
            <div className="space-y-3">
              <Badge className={`${badge.color} ${badge.textColor} w-fit`}>
                {badge.name}
              </Badge>
              
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-1 text-neutral-400">
                  <Users className="w-4 h-4" />
                  {badge._count.userBadges} kullanıcı
                </span>
                <span className="flex items-center gap-1 text-neutral-400">
                  <Calendar className="w-4 h-4" />
                  {new Date(badge.createdAt).toLocaleDateString('tr-TR')}
                </span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className={`text-xs px-2 py-1 rounded ${
                  badge.isActive 
                    ? 'bg-green-500/20 text-green-400' 
                    : 'bg-red-500/20 text-red-400'
                }`}>
                  {badge.isActive ? 'Aktif' : 'Pasif'}
                </span>
              </div>
            </div>
          </Card>
        ))}
        
        {/* Yeni Badge Ekleme Kartı */}
        <Card className="bg-neutral-800/50 border-neutral-700 border-dashed p-6 flex items-center justify-center">
          <div className="text-center">
            <div className="bg-neutral-700 rounded-full p-4 w-fit mx-auto mb-3">
              <Plus className="w-6 h-6 text-neutral-400" />
            </div>
            <h3 className="font-medium mb-2">Yeni Badge</h3>
            <p className="text-sm text-neutral-400 mb-4">
              Yeni bir badge oluşturun
            </p>
            <Button size="sm" className="bg-blue-600 hover:bg-blue-700">
              Badge Ekle
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
