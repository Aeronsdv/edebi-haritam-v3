"use client";

import { CheckCircle2, XCircle, Loader2, Star } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const SCORES = ["5", "10", "15", "20", "25"];

/**
 * Düzenleme isteği inceleme kararı: Onayla / Reddet, puan ve not.
 * Form içinde kullanılır; değerler gizli alanlarla gönderilir (status, score, reviewNotes).
 */
export default function ReviewDecision({
  status,
  setStatus,
  score,
  setScore,
  initialReviewNotes,
  isPending,
  editable,
}: {
  status: string;
  setStatus: (v: string) => void;
  score: string;
  setScore: (v: string) => void;
  initialReviewNotes: string;
  isPending: boolean;
  /** Yalnızca bekleyen isteklerde karar verilebilir */
  editable: boolean;
}) {
  const options = [
    { value: "APPROVED", label: "Onayla", text: "Değişiklikler yayına alınır, kullanıcı puan kazanır.", icon: CheckCircle2, on: "border-[#30d158] bg-[#30d158]/[0.08]", iconCls: "text-[#1f8f47] dark:text-[#4cc98f]" },
    { value: "REJECTED", label: "Reddet", text: "Değişiklikler uygulanmaz, kullanıcıya bildirim gider.", icon: XCircle, on: "border-red-500 bg-red-500/[0.07]", iconCls: "text-red-600 dark:text-red-400" },
  ];

  return (
    <div className="space-y-5 rounded-[22px] border border-black/[0.06] bg-white p-6 dark:border-white/[0.07] dark:bg-white/[0.03]">
      <div>
        <h2 className="text-[17px] font-semibold tracking-[-0.015em]">Karar</h2>
        {!editable && <p className="mt-0.5 text-[13px] text-neutral-500">Bu istek zaten incelendi; yalnızca görüntüleniyor.</p>}
      </div>

      <input type="hidden" name="status" value={status} />
      <input type="hidden" name="score" value={score} />

      <div className="grid gap-3 sm:grid-cols-2">
        {options.map((o) => {
          const active = status === o.value;
          return (
            <button
              key={o.value}
              type="button"
              disabled={!editable}
              onClick={() => setStatus(o.value)}
              className={cn(
                "press relative flex items-start gap-3 rounded-2xl border-2 p-4 text-left transition-colors disabled:cursor-default",
                active ? o.on : "border-black/[0.06] hover:border-black/[0.12] dark:border-white/[0.08] dark:hover:border-white/[0.16]"
              )}
            >
              <o.icon className={cn("mt-0.5 size-5 shrink-0", active ? o.iconCls : "text-neutral-400")} />
              <span>
                <span className="block text-[15px] font-semibold">{o.label}</span>
                <span className="mt-0.5 block text-[12.5px] leading-snug text-neutral-500">{o.text}</span>
              </span>
              {active && (
                <motion.span layoutId="review-decision-dot" className={cn("absolute right-3 top-3 size-2 rounded-full", o.value === "APPROVED" ? "bg-[#30d158]" : "bg-red-500")} />
              )}
            </button>
          );
        })}
      </div>

      {status === "APPROVED" && (
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-[13px] font-medium text-neutral-700 dark:text-neutral-300">
            <Star className="size-3.5" /> Katkı puanı
          </p>
          <div className="flex flex-wrap gap-1.5">
            {SCORES.map((s) => (
              <button
                key={s}
                type="button"
                disabled={!editable}
                onClick={() => setScore(s)}
                className={cn(
                  "h-9 min-w-12 rounded-full px-3 text-[13.5px] font-medium tabular-nums transition-colors disabled:cursor-default",
                  score === s
                    ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                    : "bg-black/[0.05] text-neutral-700 hover:bg-black/[0.08] dark:bg-white/[0.08] dark:text-neutral-200"
                )}
              >
                +{s}
              </button>
            ))}
          </div>
        </div>
      )}

      <label className="block">
        <span className="mb-1.5 block text-[13px] font-medium text-neutral-700 dark:text-neutral-300">İnceleme notu</span>
        <textarea
          name="reviewNotes"
          rows={3}
          disabled={!editable}
          defaultValue={initialReviewNotes}
          placeholder={status === "REJECTED" ? "Kullanıcıya neden reddedildiğini açıklayın…" : "İsteğe bağlı not…"}
          className="w-full rounded-xl border border-black/[0.08] bg-white px-3.5 py-2.5 text-[14px] outline-none ring-blue-500/30 placeholder:text-neutral-400 focus:border-blue-500/50 focus:ring-4 disabled:opacity-70 dark:border-white/10 dark:bg-white/[0.04]"
        />
      </label>

      {editable && (
        <div className="sticky bottom-[8.75rem] z-20 -mx-2 flex justify-end lg:bottom-4">
          <button
            type="submit"
            disabled={isPending}
            className={cn(
              "press inline-flex h-11 items-center gap-2 rounded-full px-6 text-[15px] font-medium text-white shadow-[0_10px_30px_-10px_rgb(0_0_0/0.5)] disabled:opacity-60",
              status === "REJECTED" ? "bg-red-600 hover:bg-red-500" : "bg-blue-600 hover:bg-blue-500"
            )}
          >
            {isPending ? <Loader2 className="size-4 animate-spin" /> : status === "REJECTED" ? <XCircle className="size-4" /> : <CheckCircle2 className="size-4" />}
            {isPending ? "Gönderiliyor…" : status === "REJECTED" ? "Reddet ve bildir" : `Onayla ve yayınla${score ? ` (+${score})` : ""}`}
          </button>
        </div>
      )}
    </div>
  );
}
