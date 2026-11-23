"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession, signIn } from "next-auth/react";
import {
  Link2,
  Users,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Loader2,
  Sparkles,
  Calendar
} from "lucide-react";
import Link from "next/link";
import { useToast } from "@/components/ui/use-toast";

export default function ClubInvitationAcceptPage() {
  const params = useParams();
  const router = useRouter();
  const { data: session, status } = useSession();
  const { toast } = useToast();
  const token = params.token as string;

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [accepting, setAccepting] = useState(false);

  useEffect(() => {
    fetch(`/api/clubs/invitations/${token}`)
      .then((res) => res.json())
      .then((d) => {
        if (d.valid) {
          setData(d);
        } else {
          setError(d.error || "Geçersiz davet bağlantısı.");
        }
      })
      .catch((err) => {
        console.error(err);
        setError("Davet doğrulanırken bir hata oluştu.");
      })
      .finally(() => setLoading(false));
  }, [token]);

  const handleAccept = async () => {
    if (!session?.user) {
      signIn("google");
      return;
    }

    try {
      setAccepting(true);
      const res = await fetch(`/api/clubs/invitations/${token}`, {
        method: "POST"
      });
      const d = await res.json();
      if (res.ok) {
        toast({ title: "Kulübe başarıyla katıldınız! Hoş geldiniz 🎉" });
        router.push(`/topluluk/kuluplerim/yonet/${data.club.id}`);
      } else {
        toast({ title: d.error || "Davet kabul edilemedi", variant: "destructive" });
      }
    } catch {
      toast({ title: "Bağlantı hatası", variant: "destructive" });
    } finally {
      setAccepting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center space-y-4">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[24px] bg-red-500/10 text-red-500">
          <XCircle size={32} />
        </div>
        <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">Davet Geçersiz</h2>
        <p className="text-xs text-neutral-500 dark:text-neutral-400">{error}</p>
        <Link
          href="/topluluk/kulupler"
          className="inline-flex items-center gap-2 rounded-2xl bg-black/5 px-5 py-2.5 text-xs font-semibold text-neutral-700 hover:bg-black/10 dark:bg-white/5 dark:text-neutral-300 transition-all"
        >
          <span>Kulüpleri Keşfet</span>
          <ArrowRight size={14} />
        </Link>
      </div>
    );
  }

  const { club, creator, alreadyMember } = data;

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <div className="rounded-[24px] border border-black/5 bg-white p-8 shadow-xl dark:border-white/5 dark:bg-neutral-900/70 backdrop-blur-xl text-center space-y-6 relative overflow-hidden">
        {club.cover && (
          <img src={club.cover} alt="" className="absolute inset-0 h-32 w-full object-cover opacity-15" />
        )}

        <div className="relative pt-6">
          {club.logo ? (
            <img
              src={club.logo}
              alt=""
              className="mx-auto h-24 w-24 rounded-[24px] object-cover shadow-lg border border-white dark:border-neutral-800"
            />
          ) : (
            <div className="mx-auto h-24 w-24 rounded-[24px] bg-blue-500/20 text-blue-600 font-semibold text-3xl flex items-center justify-center border border-white dark:border-neutral-800">
              {club.name[0]}
            </div>
          )}
        </div>

        <div className="space-y-2 relative">
          <div className="flex items-center justify-center gap-2 text-[11px] font-semibold text-blue-600 dark:text-blue-400">
            <Sparkles size={14} />
            <span>Özel Kulüp Daveti</span>
          </div>
          <h1 className="text-2xl font-semibold text-neutral-900 dark:text-white tracking-[-0.03em]">{club.name}</h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 line-clamp-3 leading-relaxed">
            {club.description}
          </p>

          <div className="flex items-center justify-center gap-3 pt-2 text-[11px] text-neutral-400">
            <span className="flex items-center gap-1">
              <Users size={13} /> {club._count?.members || 0} / {club.capacity} Üye
            </span>
            <span>•</span>
            <span className="capitalize">{club.category || "Genel"}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-black/5 bg-black/[0.02] p-4 text-xs dark:border-white/5 dark:bg-white/[0.02]">
          <span className="text-neutral-500">Davet Eden:</span>{" "}
          <span className="font-semibold text-neutral-900 dark:text-white">{creator?.name || "Kulüp Yöneticisi"}</span>
        </div>

        {alreadyMember ? (
          <div className="space-y-3">
            <div className="flex items-center justify-center gap-2 text-xs font-semibold text-emerald-600">
              <CheckCircle2 size={16} />
              <span>Zaten bu kulübün üyesisiniz.</span>
            </div>
            <Link
              href={`/topluluk/kuluplerim/yonet/${club.id}`}
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-neutral-900 py-3 text-xs font-semibold text-white hover:bg-black dark:bg-white dark:text-neutral-900 transition-all shadow-md"
            >
              <span>Kulüp Sayfasına Git</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        ) : (
          <button
            onClick={handleAccept}
            disabled={accepting}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-blue-600 py-3.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-all shadow-lg shadow-blue-600/20"
          >
            {accepting ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Sparkles size={16} />
            )}
            <span>{session?.user ? "Daveti Kabul Et ve Katıl" : "Giriş Yap ve Kulübe Katıl"}</span>
          </button>
        )}
      </div>
    </div>
  );
}
