"use client"

import * as React from "react"
import {
  Clock, CheckCircle2, XCircle, ChevronRight, Compass, FileSignature, Loader2, MessageSquare,
} from "lucide-react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useSession } from "next-auth/react";
import { LoginRequired } from "@/components/community/LoginRequired";
import { ClubsShell, ClubsHeader, NewClubButton, ClubLogo, CLUB_CARD } from "@/components/clubs/ClubsShell";

interface CreationRequest {
  id: string;
  name: string;
  category?: string | null;
  description: string;
  capacity?: string | null;
  privacy: string;
  logo?: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  reviewNotes?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
  club?: { id: string; name: string; slug: string; logo?: string | null; _count: { members: number } } | null;
}

interface JoinRequest {
  id: string;
  clubId: string;
  message?: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  reviewNotes?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
  club: { id: string; name: string; slug: string; logo?: string | null; category?: string | null; privacy: string; _count: { members: number } };
}

const statusConfig = {
  PENDING: { label: "Beklemede", icon: Clock, tone: "bg-amber-400/15 text-amber-700 dark:text-amber-300", note: "Başvurun değerlendiriliyor" },
  APPROVED: { label: "Onaylandı", icon: CheckCircle2, tone: "bg-[#30d158]/12 text-[#248a3d] dark:text-[#30d158]", note: "Kabul edildin" },
  REJECTED: { label: "Reddedildi", icon: XCircle, tone: "bg-red-500/10 text-red-600 dark:text-red-400", note: "Başvurun reddedildi" },
};

const fmtDate = (d: string) => new Date(d).toLocaleDateString("tr-TR", { day: "numeric", month: "short", year: "numeric" });

function RequestCard({
  name,
  logo,
  meta,
  status,
  createdAt,
  description,
  message,
  reviewNotes,
  clubId,
}: {
  name: string;
  logo?: string | null;
  meta: string;
  status: keyof typeof statusConfig;
  createdAt: string;
  description?: string;
  message?: string | null;
  reviewNotes?: string | null;
  clubId?: string;
}) {
  const s = statusConfig[status];
  const Icon = s.icon;
  return (
    <article className={`rounded-[24px] p-5 sm:p-6 ${CLUB_CARD}`}>
      <div className="flex items-start gap-4">
        <ClubLogo src={logo} name={name} className="size-12 rounded-[14px]" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <h2 className="truncate text-[18px] font-semibold tracking-[-0.02em]">{name}</h2>
            <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-medium ${s.tone}`}>
              <Icon className="size-3.5" /> {s.label}
            </span>
          </div>
          <p className="mt-0.5 text-[13px] text-neutral-500">
            {meta} <span className="text-neutral-300 dark:text-neutral-700">·</span> {fmtDate(createdAt)}
          </p>
        </div>
      </div>

      {description && <p className="mt-4 line-clamp-2 text-[15px] leading-relaxed text-neutral-600 dark:text-neutral-400">{description}</p>}

      {(message || reviewNotes) && (
        <div className="mt-4 divide-y divide-black/[0.06] rounded-2xl bg-black/[0.03] dark:divide-white/[0.07] dark:bg-white/[0.04]">
          {message && (
            <div className="px-4 py-3">
              <p className="text-[12px] text-neutral-500">Mesajın</p>
              <p className="mt-0.5 text-[14.5px] text-neutral-700 dark:text-neutral-300">{message}</p>
            </div>
          )}
          {reviewNotes && (
            <div className="flex gap-2.5 px-4 py-3">
              <MessageSquare className="mt-0.5 size-4 shrink-0 text-neutral-400" />
              <div>
                <p className="text-[12px] text-neutral-500">Yönetici notu</p>
                <p className="mt-0.5 text-[14.5px] text-neutral-700 dark:text-neutral-300">{reviewNotes}</p>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="mt-4 flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-[13px] text-neutral-500">
          {status === "PENDING" && <span className="size-1.5 animate-pulse rounded-full bg-amber-500" />}
          {s.note}
        </span>
        {status === "APPROVED" && clubId && (
          <Link href={`/topluluk/kuluplerim/${clubId}`} className="press inline-flex h-9 items-center gap-1 rounded-full bg-neutral-900 px-4 text-[13.5px] font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900">
            Kulübe git <ChevronRight className="size-4" />
          </Link>
        )}
      </div>
    </article>
  );
}

const privacyLabel = (p: string) => (p === "acik" ? "Açık" : p === "kapali" ? "Kapalı" : p === "onayli" ? "Başvurulu" : "Davetli");

export default function BasvurularimPage() {
  const { status } = useSession();
  const [creationReqs, setCreationReqs] = React.useState<CreationRequest[]>([]);
  const [joinReqs, setJoinReqs] = React.useState<JoinRequest[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [activeTab, setActiveTab] = React.useState<"all" | "creation" | "join">("all");

  React.useEffect(() => {
    if (status === "authenticated") {
      fetch("/api/clubs/my-applications")
        .then((res) => res.json())
        .then((data) => {
          if (!data.error) {
            setCreationReqs(data.creationRequests || []);
            setJoinReqs(data.joinRequests || []);
          }
        })
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [status]);

  if (status === "loading") {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="size-7 animate-spin text-neutral-400" />
      </div>
    );
  }

  if (status === "unauthenticated") {
    return (
      <LoginRequired
        title="Başvurularına Erişmek İçin Giriş Yapmalısın"
        description="Kulüp oluşturma ve kulüplere katılma başvurularını takip etmek için bir hesaba ihtiyacın var."
      />
    );
  }

  const filteredCreation = activeTab === "join" ? [] : creationReqs;
  const filteredJoin = activeTab === "creation" ? [] : joinReqs;
  const all = [...creationReqs, ...joinReqs];
  const totalCount = all.length;
  const counts = {
    PENDING: all.filter((r) => r.status === "PENDING").length,
    APPROVED: all.filter((r) => r.status === "APPROVED").length,
    REJECTED: all.filter((r) => r.status === "REJECTED").length,
  };

  return (
    <ClubsShell
      summary={
        <>
          <p className="text-[22px] font-semibold tabular-nums tracking-[-0.02em]">{totalCount}</p>
          <p className="text-[13px] text-neutral-500">{counts.PENDING > 0 ? `başvuru · ${counts.PENDING} tanesi değerlendirme bekliyor.` : "başvuru · bekleyen yok."}</p>
        </>
      }
      aside={
        <>
          <div className={`rounded-[24px] p-5 ${CLUB_CARD}`}>
            <h2 className="text-[19px] font-semibold tracking-[-0.02em]">Durum</h2>
            <p className="text-[13px] text-neutral-500">Başvuru istatistiklerin</p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {(Object.keys(statusConfig) as (keyof typeof statusConfig)[]).map((k) => {
                const S = statusConfig[k];
                return (
                  <div key={k} className="rounded-2xl bg-black/[0.03] p-3 dark:bg-white/[0.05]">
                    <span className={`mb-2 flex size-7 items-center justify-center rounded-full ${S.tone}`}><S.icon className="size-3.5" /></span>
                    <p className="text-[20px] font-semibold tabular-nums tracking-[-0.02em]">{counts[k]}</p>
                    <p className="text-[12px] text-neutral-500">{S.label}</p>
                  </div>
                );
              })}
            </div>
          </div>
          <div className={`rounded-[24px] p-5 ${CLUB_CARD}`}>
            <p className="flex items-center gap-2 text-[15px] font-semibold"><Clock className="size-4 text-neutral-400" /> Başvuru süreci</p>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-neutral-500">
              Kulüp oluşturma başvuruları site yöneticilerinin, katılma başvuruları ise kulüp yöneticilerinin onayına tabidir.
            </p>
          </div>
        </>
      }
    >
      <ClubsHeader title="Başvurularım" description="Kulüp kurma ve katılma başvurularının durumu." action={<NewClubButton />} />

      <div className="no-scrollbar -mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
        <div className="inline-flex rounded-[14px] bg-black/[0.04] p-1 dark:bg-white/[0.06]">
          {[
            { key: "all" as const, label: "Tümü", count: totalCount },
            { key: "creation" as const, label: "Kulüp kurma", count: creationReqs.length },
            { key: "join" as const, label: "Katılma", count: joinReqs.length },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`relative flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] px-4 text-[13.5px] font-medium transition-colors ${activeTab === tab.key ? "text-neutral-900 dark:text-white" : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"}`}
            >
              {activeTab === tab.key && <motion.span layoutId="appsTab" transition={{ type: "spring", stiffness: 500, damping: 38 }} className="absolute inset-0 rounded-[10px] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.1)] dark:bg-white/[0.14]" />}
              <span className="relative">{tab.label}</span>
              <span className="relative text-[12px] tabular-nums text-neutral-400">{tab.count}</span>
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col gap-4">
          {[0, 1].map((i) => <div key={i} className="h-44 animate-pulse rounded-[24px] bg-black/[0.04] dark:bg-white/[0.05]" />)}
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          {filteredCreation.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="px-1 text-[13px] font-semibold uppercase tracking-[0.06em] text-neutral-500">Kulüp kurma <span className="tabular-nums text-neutral-400">· {filteredCreation.length}</span></h2>
              {filteredCreation.map((req) => (
                <RequestCard
                  key={req.id}
                  name={req.name}
                  logo={req.logo}
                  meta={[req.category, `${req.capacity || "50"} kişilik`, privacyLabel(req.privacy)].filter(Boolean).join(" · ")}
                  status={req.status}
                  createdAt={req.createdAt}
                  description={req.description}
                  reviewNotes={req.reviewNotes}
                  clubId={req.club?.id}
                />
              ))}
            </section>
          )}

          {filteredJoin.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="px-1 text-[13px] font-semibold uppercase tracking-[0.06em] text-neutral-500">Katılma <span className="tabular-nums text-neutral-400">· {filteredJoin.length}</span></h2>
              {filteredJoin.map((req) => (
                <RequestCard
                  key={req.id}
                  name={req.club.name}
                  logo={req.club.logo}
                  meta={[req.club.category, `${req.club._count.members} üye`].filter(Boolean).join(" · ")}
                  status={req.status}
                  createdAt={req.createdAt}
                  message={req.message}
                  reviewNotes={req.reviewNotes}
                  clubId={req.club.id}
                />
              ))}
            </section>
          )}

          {filteredCreation.length === 0 && filteredJoin.length === 0 && (
            <div className={`flex flex-col items-center justify-center gap-3 rounded-[24px] px-6 py-16 text-center ${CLUB_CARD}`}>
              <span className="flex size-14 items-center justify-center rounded-full bg-black/[0.04] text-neutral-400 dark:bg-white/[0.06]">
                <FileSignature className="size-6" />
              </span>
              <div>
                <h3 className="text-[17px] font-semibold">
                  {activeTab === "creation" ? "Kulüp kurma başvurun yok" : activeTab === "join" ? "Katılma başvurun yok" : "Henüz başvurun yok"}
                </h3>
                <p className="mt-1 max-w-sm text-[14px] text-neutral-500">Bir kulüp kurarak ya da mevcut kulüplere başvurarak başlayabilirsin.</p>
              </div>
              <Link href="/topluluk/kulupler" className="press mt-1 inline-flex h-10 items-center gap-2 rounded-full bg-neutral-900 px-5 text-[14px] font-medium text-white dark:bg-white dark:text-neutral-900">
                <Compass className="size-4" /> Kulüpleri keşfet
              </Link>
            </div>
          )}
        </div>
      )}
    </ClubsShell>
  );
}
