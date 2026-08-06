"use client";

import { useState } from "react";
import { Sparkles, Loader2, CheckCircle2, AlertCircle, Languages, BookOpenText, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";

interface FieldStatus {
  key: string;
  label: string;
  isFilled: boolean;
}

interface AdminAiEnrichBarProps {
  type: "artist" | "book";
  name: string;
  artistName?: string;
  fields: Record<string, string>;
  onEnrich: (enrichedFields: Record<string, string>) => void;
  disabled?: boolean;
}

export function AdminAiEnrichBar({
  type,
  name,
  artistName,
  fields,
  onEnrich,
  disabled = false,
}: AdminAiEnrichBarProps) {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const isArtist = type === "artist";

  const fieldStatuses: FieldStatus[] = isArtist
    ? [
        { key: "content_tr", label: "Biyografi (TR)", isFilled: Boolean(fields.content_tr?.trim()) },
        { key: "content_edb", label: "Edebî Analiz (TR)", isFilled: Boolean(fields.content_edb?.trim()) },
        { key: "content_en", label: "Biyografi (EN)", isFilled: Boolean(fields.content_en?.trim()) },
        { key: "content_edb_en", label: "Edebî Analiz (EN)", isFilled: Boolean(fields.content_edb_en?.trim()) },
      ]
    : [
        { key: "content_summary", label: "Özet", isFilled: Boolean(fields.content_summary?.trim()) },
        { key: "content_critism", label: "Eleştiri / Tahlil", isFilled: Boolean(fields.content_critism?.trim()) },
        { key: "content_edb", label: "Edebî Değer", isFilled: Boolean(fields.content_edb?.trim()) },
      ];

  const emptyCount = fieldStatuses.filter((f) => !f.isFilled).length;

  const handleAutoEnrich = async () => {
    if (!name || !name.trim()) {
      toast({
        title: "⚠️ İsim Gerekli",
        description: "AI zenginleştirme yapabilmek için lütfen önce isim/başlık alanını doldurun.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/admin/enrich", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          name,
          artistName,
          fields,
          targetAction: "auto_fill",
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "İçerik zenginleştirilemedi.");
      }

      const filledKeys = Object.keys(data.enrichedFields || {});
      if (filledKeys.length === 0) {
        toast({
          title: "ℹ️ Tüm Alanlar Zaten Dolu",
          description: "Zenginleştirilecek boş alan bulunamadı veya tüm alanlar tam.",
        });
      } else {
        onEnrich(data.enrichedFields);
        toast({
          title: "✨ AI İçerik Zenginleştirildi",
          description: `${filledKeys.length} adet eksik alan AI ile dolduruldu ve çevrildi!`,
        });
      }
    } catch (err: any) {
      toast({
        title: "❌ Zenginleştirme Hatası",
        description: err.message || "Bir sorun oluştu.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative overflow-hidden rounded-3xl border border-amber-500/20 bg-gradient-to-r from-amber-500/10 via-purple-500/10 to-blue-500/10 p-5 backdrop-blur-md transition-all duration-300 dark:border-amber-400/20 dark:from-amber-950/30 dark:via-purple-950/30 dark:to-blue-950/30">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        {/* Title & Info */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-white shadow-md shadow-amber-500/20">
              <Wand2 className="h-4 w-4" />
            </div>
            <h3 className="text-base font-bold dark:text-white text-neutral-900">
              🤖 AI Otomatik İçerik Zenginleştirme
            </h3>
            {emptyCount > 0 ? (
              <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-semibold text-amber-600 dark:text-amber-300">
                {emptyCount} Eksik Alan
              </span>
            ) : (
              <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                ✅ Eksiksiz
              </span>
            )}
          </div>
          <p className="text-xs text-neutral-600 dark:text-neutral-300">
            Eksik alanları yapay zekâ ile edebi analizler üreterek ve İngilizce çeviriler yaparak tek tıkla tamamlayın.
          </p>
        </div>

        {/* Action Button */}
        <div className="flex items-center gap-2">
          <Button
            type="button"
            onClick={handleAutoEnrich}
            disabled={loading || disabled}
            className="group relative overflow-hidden rounded-2xl bg-gradient-to-r from-amber-500 via-purple-600 to-indigo-600 px-5 py-2.5 font-semibold text-white shadow-lg shadow-purple-500/25 transition-all hover:scale-[1.02] hover:shadow-purple-500/40 active:scale-[0.98] disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-white" />
                <span>AI İşliyor...</span>
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4 transition-transform group-hover:rotate-12 text-amber-200" />
                <span>✨ Tüm Eksik Alanları AI ile Doldur</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Field Status Pills */}
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-black/5 pt-3 dark:border-white/5">
        {fieldStatuses.map((field) => (
          <div
            key={field.key}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-medium transition-colors ${
              field.isFilled
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
            }`}
          >
            {field.isFilled ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <AlertCircle className="h-3.5 w-3.5 text-amber-500" />
            )}
            <span>{field.label}:</span>
            <span className="font-bold">{field.isFilled ? "Dolu" : "Boş"}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

interface AiFieldButtonProps {
  label: string;
  action: "generate_edb" | "generate_critism" | "generate_summary" | "translate_en" | "translate_edb_en";
  type: "artist" | "book";
  name: string;
  artistName?: string;
  fields: Record<string, string>;
  onEnrich: (enrichedFields: Record<string, string>) => void;
  disabled?: boolean;
}

export function AiFieldButton({
  label,
  action,
  type,
  name,
  artistName,
  fields,
  onEnrich,
  disabled = false,
}: AiFieldButtonProps) {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleAction = async () => {
    if (!name || !name.trim()) {
      toast({
        title: "⚠️ İsim Gerekli",
        description: "AI üretimi yapabilmek için önce isim/başlık yazmalısınız.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/admin/enrich", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          name,
          artistName,
          fields,
          targetAction: action,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "AI üretimi gerçekleştirilemedi.");
      }

      onEnrich(data.enrichedFields);
      toast({
        title: "🤖 AI İçeriği Oluşturuldu",
        description: `${label} başarıyla yenilendi.`,
      });
    } catch (err: any) {
      toast({
        title: "❌ İşlem Hatası",
        description: err.message || "Bir sorun oluştu.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const isTranslate = action.startsWith("translate");

  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      onClick={handleAction}
      disabled={loading || disabled}
      className="inline-flex items-center gap-1.5 rounded-xl border-amber-500/30 bg-amber-500/5 px-3 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-500/10 hover:text-amber-800 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300 dark:hover:bg-amber-400/20"
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-500" />
      ) : isTranslate ? (
        <Languages className="h-3.5 w-3.5 text-amber-500" />
      ) : (
        <Sparkles className="h-3.5 w-3.5 text-amber-500" />
      )}
      <span>{label}</span>
    </Button>
  );
}
