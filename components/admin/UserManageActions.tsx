"use client";

import { islandConfirm } from "@/lib/island";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { MoreHorizontal, Ban, ShieldCheck, ShieldOff, BadgeCheck, BadgeX, Award, UserCheck, UserRound, Check, Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidePanel, btn } from "@/components/admin/list-kit";
import { cn } from "@/lib/utils";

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
  /** İşlemden sonra çağrılır; verilmezse sayfa verisi yenilenir. */
  onChanged?: () => void;
  /** Profil bağlantısını menüde göster */
  showProfileLink?: boolean;
}

/** Kullanıcı işlemleri: tek bir menü + rozet paneli. */
export default function UserManageActions({ user, allBadges, userBadges, onChanged, showProfileLink }: UserManageActionsProps) {
  const { toast } = useToast();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [badgeOpen, setBadgeOpen] = useState(false);
  const [badgeBusy, setBadgeBusy] = useState<string | null>(null);
  const [owned, setOwned] = useState<Set<string>>(new Set(userBadges.map((b) => b.badgeId)));

  const done = () => (onChanged ? onChanged() : router.refresh());

  const act = async (action: "ban" | "admin" | "verify", okText: string, confirmText?: string) => {
    if (confirmText && !(await islandConfirm(confirmText))) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "İşlem başarısız");
      toast({ title: okText, description: user.name ?? user.email ?? undefined });
      done();
    } catch (e) {
      toast({ variant: "destructive", title: "İşlem başarısız", description: e instanceof Error ? e.message : undefined });
    } finally {
      setBusy(false);
    }
  };

  const toggleBadge = async (badgeId: string) => {
    const has = owned.has(badgeId);
    setBadgeBusy(badgeId);
    try {
      const res = await fetch("/api/admin/user-badges", {
        method: has ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, badgeId }),
      });
      if (!res.ok) throw new Error();
      setOwned((prev) => {
        const next = new Set(prev);
        has ? next.delete(badgeId) : next.add(badgeId);
        return next;
      });
      toast({ title: has ? "Rozet geri alındı" : "Rozet verildi" });
    } catch {
      toast({ variant: "destructive", title: "Rozet güncellenemedi" });
    } finally {
      setBadgeBusy(null);
    }
  };

  const item = "gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px]";

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className={btn.icon} disabled={busy} aria-label="Kullanıcı işlemleri">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <MoreHorizontal className="size-[18px]" />}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={6} className="w-60 rounded-2xl p-1.5">
          {showProfileLink && (
            <>
              <DropdownMenuItem asChild className={item}>
                <Link href={`/admin/manage/users/${user.id}`}>
                  <UserRound className="size-4 text-neutral-500" /> Kullanıcı detayı
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
            </>
          )}
          <DropdownMenuItem className={item} onClick={() => act("verify", user.verified ? "Doğrulama kaldırıldı" : "Kullanıcı doğrulandı")}>
            {user.verified ? <BadgeX className="size-4 text-neutral-500" /> : <BadgeCheck className="size-4 text-blue-600 dark:text-blue-400" />}
            {user.verified ? "Doğrulamayı kaldır" : "Doğrula"}
          </DropdownMenuItem>
          <DropdownMenuItem className={item} onClick={() => setBadgeOpen(true)}>
            <Award className="size-4 text-neutral-500" /> Rozetleri yönet
            {owned.size > 0 && <span className="ml-auto text-[12px] text-neutral-400">{owned.size}</span>}
          </DropdownMenuItem>
          <DropdownMenuItem
            className={item}
            onClick={() =>
              act(
                "admin",
                user.isAdmin ? "Yönetici yetkisi alındı" : "Yönetici yapıldı",
                user.isAdmin ? "Bu kullanıcının yönetici yetkisi kaldırılsın mı?" : "Bu kullanıcıya yönetici yetkisi verilsin mi? Tüm paneli yönetebilir."
              )
            }
          >
            {user.isAdmin ? <ShieldOff className="size-4 text-neutral-500" /> : <ShieldCheck className="size-4 text-neutral-500" />}
            {user.isAdmin ? "Yönetici yetkisini al" : "Yönetici yap"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            disabled={user.isAdmin}
            className={cn(item, !user.isBanned && "text-red-600 focus:bg-red-500/10 focus:text-red-600 dark:text-red-400")}
            onClick={() =>
              act(
                "ban",
                user.isBanned ? "Yasak kaldırıldı" : "Kullanıcı yasaklandı",
                user.isBanned ? "Bu kullanıcının yasağı kaldırılsın mı?" : "Bu kullanıcı yasaklansın mı? Siteye giriş yapamaz."
              )
            }
          >
            {user.isBanned ? <UserCheck className="size-4" /> : <Ban className="size-4" />}
            {user.isBanned ? "Yasağı kaldır" : user.isAdmin ? "Yöneticiler yasaklanamaz" : "Yasakla"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <SidePanel
        open={badgeOpen}
        onClose={() => {
          setBadgeOpen(false);
          done();
        }}
        title="Rozetler"
        description={`${user.name ?? user.email ?? "Kullanıcı"} · ${owned.size} rozet`}
      >
        {allBadges.length === 0 ? (
          <p className="text-[13.5px] text-neutral-500">Henüz tanımlı rozet yok. Rozetler sayfasından ekleyebilirsiniz.</p>
        ) : (
          <ul className="overflow-hidden rounded-2xl bg-black/[0.03] dark:bg-white/[0.04]">
            {allBadges.map((b, i) => {
              const has = owned.has(b.id);
              return (
                <li key={b.id} className={i > 0 ? "border-t border-black/[0.05] dark:border-white/[0.06]" : ""}>
                  <button onClick={() => toggleBadge(b.id)} disabled={badgeBusy === b.id} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-black/[0.03] dark:hover:bg-white/[0.04]">
                    <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-medium ${b.color} ${b.textColor}`}>
                      {b.name}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[12.5px] text-neutral-500">{b.description}</span>
                    {badgeBusy === b.id ? (
                      <Loader2 className="size-4 animate-spin text-neutral-400" />
                    ) : (
                      <span className={cn("flex size-[22px] items-center justify-center rounded-full border-[1.5px]", has ? "border-blue-600 bg-blue-600" : "border-neutral-300 dark:border-neutral-600")}>
                        {has && <Check className="size-3.5 text-white" strokeWidth={3} />}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </SidePanel>
    </>
  );
}
