import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Trophy, Star, Target, Zap, PenTool } from "lucide-react";

interface UserStatsCardProps {
  stats: {
    score: number;
    achievementScore: number;
    viewedArtists: number;
    viewedBooks: number;
    viewedRoutes: number;
    viewedCollections: number;
    createdRoutes?: number;
    createdCollections?: number;
    loginStreak: number;
  };
}

export function UserStatsCard({ stats }: UserStatsCardProps) {
  const level = Math.floor(stats.score / 100) + 1;
  const nextLevelScore = level * 100;
  const progress = ((stats.score % 100) / 100) * 100;

  return (
    <Card className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl">
          <Trophy className="w-6 h-6 text-yellow-500" />
          <span>İstatistikler & Seviye</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Level & Progress */}
        <div className="space-y-2">
          <div className="flex justify-between items-end">
            <span className="text-2xl font-bold text-blue-500">Seviye {level}</span>
            <span className="text-sm text-muted-foreground">
              {stats.score} / {nextLevelScore} XP
            </span>
          </div>
          <Progress value={progress} className="h-3" />
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4">
          <div className="p-3 rounded-lg bg-white/5 border border-white/10">
            <div className="flex items-center gap-2 mb-1 text-muted-foreground">
              <Star className="w-4 h-4" />
              <span className="text-xs">Başarım Puanı</span>
            </div>
            <div className="text-xl font-bold">{stats.achievementScore}</div>
          </div>
          
          <div className="p-3 rounded-lg bg-white/5 border border-white/10">
            <div className="flex items-center gap-2 mb-1 text-muted-foreground">
              <Zap className="w-4 h-4" />
              <span className="text-xs">Giriş Serisi</span>
            </div>
            <div className="text-xl font-bold">{stats.loginStreak} Gün</div>
          </div>

          <div className="p-3 rounded-lg bg-white/5 border border-white/10">
            <div className="flex items-center gap-2 mb-1 text-muted-foreground">
              <Target className="w-4 h-4" />
              <span className="text-xs">İncelemeler</span>
            </div>
            <div className="text-sm">
              <div className="flex justify-between">
                <span>Sanatçı:</span>
                <span className="font-bold">{stats.viewedArtists}</span>
              </div>
              <div className="flex justify-between">
                <span>Eser:</span>
                <span className="font-bold">{stats.viewedBooks}</span>
              </div>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-white/5 border border-white/10">
            <div className="flex items-center gap-2 mb-1 text-muted-foreground">
              <Target className="w-4 h-4" />
              <span className="text-xs">Keşifler</span>
            </div>
            <div className="text-sm">
              <div className="flex justify-between">
                <span>Rota:</span>
                <span className="font-bold">{stats.viewedRoutes}</span>
              </div>
              <div className="flex justify-between">
                <span>Koleksiyon:</span>
                <span className="font-bold">{stats.viewedCollections}</span>
              </div>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-white/5 border border-white/10 col-span-2">
            <div className="flex items-center gap-2 mb-1 text-muted-foreground">
              <PenTool className="w-4 h-4" />
              <span className="text-xs">Oluşturulanlar</span>
            </div>
            <div className="text-sm grid grid-cols-2 gap-4">
              <div className="flex justify-between">
                <span>Rota:</span>
                <span className="font-bold">{stats.createdRoutes || 0}</span>
              </div>
              <div className="flex justify-between">
                <span>Koleksiyon:</span>
                <span className="font-bold">{stats.createdCollections || 0}</span>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
