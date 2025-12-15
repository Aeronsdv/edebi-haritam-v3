import { useToast } from "@/components/ui/use-toast";
import { Achievement } from "@prisma/client";
import { useCallback } from "react";

export function useAchievementToast() {
  const { toast } = useToast();

  const showAchievementToast = useCallback((achievement: Achievement) => {
    let borderColor = "border-slate-500";
    let titleColor = "text-slate-500";
    let glowColor = "shadow-slate-500/20";
    
    switch (achievement.rarity) {
      case "RARE":
        borderColor = "border-blue-500";
        titleColor = "text-blue-500";
        glowColor = "shadow-blue-500/20";
        break;
      case "EPIC":
        borderColor = "border-purple-500";
        titleColor = "text-purple-500";
        glowColor = "shadow-purple-500/20";
        break;
      case "LEGENDARY":
        borderColor = "border-yellow-500";
        titleColor = "text-yellow-500";
        glowColor = "shadow-yellow-500/20";
        break;
    }

    toast({
      title: "🏆 Başarım Kazanıldı!",
      description: achievement.name,
      className: `${borderColor} border-l-4 bg-background shadow-lg ${glowColor}`,
    });
  }, [toast]);

  return { showAchievementToast };
}
