"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import BackButton from "@/components/BackButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Gauge,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  RefreshCw,
  Save,
  RotateCcw,
  Trash2,
  Plus,
  Search,
  CheckCircle2,
  AlertTriangle,
  Activity,
  Sliders,
  Globe,
  Radio,
  Zap,
  Eye,
  Info,
  Clock,
  Ban,
  ArrowRight,
  Sparkles,
  Layers,
  X,
  Play,
  Flame,
  SlidersHorizontal,
  Server,
  Lock,
  Copy,
  Check,
  SlidersVertical,
  Bot,
  User,
} from "lucide-react";

interface RuleItem {
  id: string;
  name: string;
  description: string;
  pattern: string;
  methods: string[];
  maxRequests: number;
  windowMs: number;
  windowSeconds: number;
  minIntervalMs: number;
  errorMessage: string;
  isCritical: boolean;
  enabled: boolean;
  isCustom: boolean;
}

interface BlockedEvent {
  id: string;
  timestamp: number;
  ip: string;
  path: string;
  method: string;
  ruleId: string;
  ruleName: string;
  retryAfter: number;
  limit: number;
  mode: "enforce" | "monitor_only";
  clientType?: "user" | "guest" | "bot";
  clientLabel?: string;
  blockedReason?: string;
}

interface RateLimitSettings {
  enabled: boolean;
  mode: "enforce" | "monitor_only";
  whitelistedIps: string[];
  whitelistedPaths: string[];
  ruleOverrides: Record<
    string,
    {
      enabled?: boolean;
      maxRequests?: number;
      windowMs?: number;
      minIntervalMs?: number;
      errorMessage?: string;
    }
  >;
  customRules: any[];
  blockAutomatedWrites?: boolean;
}

interface RateLimitStats {
  enabled: boolean;
  mode: "enforce" | "monitor_only";
  activeTrackedKeys: number;
  totalRequestsChecked: number;
  totalAllowed: number;
  totalBlocked: number;
  totalBotsBlocked?: number;
  whitelistedIpsCount: number;
  whitelistedPathsCount: number;
  rulesCount: number;
  recentBlocked: BlockedEvent[];
  lastResetAt: string;
  blockAutomatedWrites?: boolean;
  updatedAt?: string;
}

export default function RateLimitsManagePage() {
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [flushing, setFlushing] = useState(false);
  const [resetting, setResetting] = useState(false);

  // Active tab: rules | whitelist | logs | simulator
  const [activeTab, setActiveTab] = useState<"rules" | "whitelist" | "logs" | "simulator">("rules");

  // Server state
  const [currentIp, setCurrentIp] = useState<string>("127.0.0.1");
  const [settings, setSettings] = useState<RateLimitSettings>({
    enabled: true,
    mode: "enforce",
    whitelistedIps: [],
    whitelistedPaths: [],
    ruleOverrides: {},
    customRules: [],
  });
  const [stats, setStats] = useState<RateLimitStats | null>(null);
  const [rules, setRules] = useState<RuleItem[]>([]);

  // Local draft changes flag
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"all" | "critical" | "active" | "disabled" | "custom">("all");

  // Whitelist inputs
  const [newIpInput, setNewIpInput] = useState("");
  const [newPathInput, setNewPathInput] = useState("");

  // Simulator state
  const [simPath, setSimPath] = useState("/api/ai");
  const [simMethod, setSimMethod] = useState("POST");
  const [simIp, setSimIp] = useState("");
  const [simLoading, setSimLoading] = useState(false);
  const [simResult, setSimResult] = useState<any>(null);

  // Custom rule modal
  const [isCustomRuleModalOpen, setIsCustomRuleModalOpen] = useState(false);
  const [customRuleForm, setCustomRuleForm] = useState({
    id: "",
    name: "",
    description: "",
    pattern: "",
    methods: "POST,PUT",
    maxRequests: 20,
    windowSeconds: 60,
    minIntervalMs: 0,
    errorMessage: "Bu işlem için istek sınırı aşıldı. Lütfen bekleyin.",
    isCritical: false,
  });

  // Fetch all configuration and stats
  const fetchData = useCallback(async (silent = false, statsOnly = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch("/api/admin/rate-limits", {
        cache: "no-store",
        headers: { "Cache-Control": "no-cache" },
      });
      if (!res.ok) throw new Error("Hız sınırı yapılandırması yüklenemedi.");
      const data = await res.json();

      setStats(data.stats);
      if (data.clientIp) setCurrentIp(data.clientIp);
      if (!statsOnly) {
        setSettings(data.settings);
        setRules(data.rules || []);
        setHasUnsavedChanges(false);
      }
    } catch (err: any) {
      toast({
        title: "Veri Yükleme Hatası",
        description: err.message || "Bilinmeyen bir hata oluştu.",
        variant: "destructive",
      });
    } finally {
      if (!silent) setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Sayaçları ve ihlal günlüğünü panel açıkken canlı tut.
  useEffect(() => {
    const refreshTimer = window.setInterval(() => fetchData(true, true), 3000);
    return () => window.clearInterval(refreshTimer);
  }, [fetchData]);

  // Save changes to disk
  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/rate-limits", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enabled: settings.enabled,
          mode: settings.mode,
          whitelistedIps: settings.whitelistedIps,
          whitelistedPaths: settings.whitelistedPaths,
          ruleOverrides: settings.ruleOverrides,
          customRules: settings.customRules,
          blockAutomatedWrites: settings.blockAutomatedWrites !== false,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ayarlar kaydedilemedi.");

      toast({
        title: "Ayarlar Başarıyla Kaydedildi",
        description: "Hız sınırı konfigürasyonu diske yazıldı ve tüm sunucu süreçlerinde etkinleştirildi.",
      });
      setHasUnsavedChanges(false);
      fetchData(true);
    } catch (err: any) {
      toast({
        title: "Kaydetme Hatası",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  // Flush memory counters
  const handleFlush = async () => {
    setFlushing(true);
    try {
      const res = await fetch("/api/admin/rate-limits/flush", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Bellek temizlenemedi.");

      toast({
        title: "Bellek Havuzu Temizlendi",
        description: `Tüm geçici sayaçlar sıfırlandı (${data.flushedKeysCount} anahtar temizlendi).`,
      });
      fetchData(true);
    } catch (err: any) {
      toast({
        title: "İşlem Başarısız",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setFlushing(false);
    }
  };

  // Reset to factory defaults
  const handleResetDefaults = async () => {
    if (!confirm("Tüm hız sınırı kurallarını fabrika ayarlarına döndürmek istediğinize emin misiniz?")) return;
    setResetting(true);
    try {
      const res = await fetch("/api/admin/rate-limits/reset-defaults", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sıfırlama başarısız.");

      toast({
        title: "Fabrika Ayarlarına Dönüldü",
        description: "Tüm kural ve ayarlar varsayılan durumuna getirildi.",
      });
      fetchData();
    } catch (err: any) {
      toast({
        title: "Hata",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setResetting(false);
    }
  };

  // Master switch
  const handleToggleMaster = () => {
    setSettings((prev) => ({ ...prev, enabled: !prev.enabled }));
    setHasUnsavedChanges(true);
  };

  // Mode change
  const handleModeChange = (mode: "enforce" | "monitor_only") => {
    setSettings((prev) => ({ ...prev, mode }));
    setHasUnsavedChanges(true);
  };

  // Bot & Curl automated write protection toggle
  const handleToggleBotProtection = () => {
    setSettings((prev) => ({
      ...prev,
      blockAutomatedWrites: prev.blockAutomatedWrites === false ? true : false,
    }));
    setHasUnsavedChanges(true);
  };

  // Update rule field
  const handleRuleFieldChange = (
    ruleId: string,
    field: "enabled" | "maxRequests" | "windowSeconds" | "minIntervalMs" | "errorMessage",
    value: any
  ) => {
    setSettings((prev) => {
      const currentOverride = prev.ruleOverrides[ruleId] || {};
      const updatedOverride = { ...currentOverride };

      if (field === "windowSeconds") {
        updatedOverride.windowMs = Number(value) * 1000;
      } else if (field === "maxRequests" || field === "minIntervalMs") {
        updatedOverride[field] = Number(value);
      } else {
        (updatedOverride as any)[field] = value;
      }

      return {
        ...prev,
        ruleOverrides: {
          ...prev.ruleOverrides,
          [ruleId]: updatedOverride,
        },
      };
    });

    setRules((prev) =>
      prev.map((r) => {
        if (r.id !== ruleId) return r;
        if (field === "windowSeconds") {
          return { ...r, windowSeconds: Number(value), windowMs: Number(value) * 1000 };
        }
        return { ...r, [field]: value };
      })
    );

    setHasUnsavedChanges(true);
  };

  // Reset single rule
  const handleResetSingleRule = (ruleId: string) => {
    setSettings((prev) => {
      const nextOverrides = { ...prev.ruleOverrides };
      delete nextOverrides[ruleId];
      return {
        ...prev,
        ruleOverrides: nextOverrides,
      };
    });
    setHasUnsavedChanges(true);
    toast({
      title: "Kural Sıfırlandı",
      description: "Bu kural varsayılan değerlerine döndürüldü. Kaydetmeyi unutmayın.",
    });
  };

  // Whitelist IP operations
  const handleAddWhitelistIp = (ipToAdd?: string) => {
    const ip = (ipToAdd || newIpInput).trim();
    if (!ip) return;
    if (settings.whitelistedIps.includes(ip)) {
      toast({ title: "Zaten Mevcut", description: "Bu IP adresi zaten beyaz listede." });
      return;
    }
    setSettings((prev) => ({
      ...prev,
      whitelistedIps: [...prev.whitelistedIps, ip],
    }));
    setNewIpInput("");
    setHasUnsavedChanges(true);
  };

  const handleRemoveWhitelistIp = (ipToRemove: string) => {
    setSettings((prev) => ({
      ...prev,
      whitelistedIps: prev.whitelistedIps.filter((ip) => ip !== ipToRemove),
    }));
    setHasUnsavedChanges(true);
  };

  // Whitelist Path operations
  const handleAddWhitelistPath = (pathToAdd?: string) => {
    const p = (pathToAdd || newPathInput).trim();
    if (!p) return;
    if (settings.whitelistedPaths.includes(p)) {
      toast({ title: "Zaten Mevcut", description: "Bu rota zaten beyaz listede." });
      return;
    }
    setSettings((prev) => ({
      ...prev,
      whitelistedPaths: [...prev.whitelistedPaths, p],
    }));
    setNewPathInput("");
    setHasUnsavedChanges(true);
  };

  const handleRemoveWhitelistPath = (pathToRemove: string) => {
    setSettings((prev) => ({
      ...prev,
      whitelistedPaths: prev.whitelistedPaths.filter((p) => p !== pathToRemove),
    }));
    setHasUnsavedChanges(true);
  };

  // Add Custom Rule
  const handleSaveCustomRule = () => {
    if (!customRuleForm.id.trim() || !customRuleForm.name.trim() || !customRuleForm.pattern.trim()) {
      toast({
        title: "Eksik Alan",
        description: "Lütfen kural kimliği, isim ve rotayı doldurun.",
        variant: "destructive",
      });
      return;
    }

    const newRule = {
      id: customRuleForm.id.trim().toLowerCase().replace(/[^a-z0-9-_]/g, "-"),
      name: customRuleForm.name.trim(),
      description: customRuleForm.description.trim() || "Özel hız sınırı kuralı",
      pattern: customRuleForm.pattern.trim(),
      methods: customRuleForm.methods
        ? customRuleForm.methods.split(",").map((m) => m.trim().toUpperCase()).filter(Boolean)
        : undefined,
      maxRequests: Number(customRuleForm.maxRequests) || 20,
      windowMs: (Number(customRuleForm.windowSeconds) || 60) * 1000,
      minIntervalMs: Number(customRuleForm.minIntervalMs) || 0,
      errorMessage: customRuleForm.errorMessage.trim() || "Özel kural kotası doldu.",
      enabled: true,
      isCritical: !!customRuleForm.isCritical,
    };

    setSettings((prev) => ({
      ...prev,
      customRules: [...(prev.customRules || []).filter((r) => r.id !== newRule.id), newRule],
    }));

    setIsCustomRuleModalOpen(false);
    setHasUnsavedChanges(true);
    toast({
      title: "Özel Kural Eklendi",
      description: "Yeni kural eklendi. Aktifleşmesi için 'Kaydet' butonuna basınız.",
    });
  };

  const handleDeleteCustomRule = (ruleId: string) => {
    if (!confirm("Bu özel kuralı silmek istediğinize emin misiniz?")) return;
    setSettings((prev) => ({
      ...prev,
      customRules: (prev.customRules || []).filter((r) => r.id !== ruleId),
    }));
    setRules((prev) => prev.filter((r) => r.id !== ruleId));
    setHasUnsavedChanges(true);
  };

  // Run Simulator
  const handleRunSimulator = async () => {
    setSimLoading(true);
    setSimResult(null);
    try {
      const res = await fetch("/api/admin/rate-limits/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pathname: simPath,
          method: simMethod,
          ip: simIp || currentIp,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Simülasyon başarısız.");
      setSimResult(data.simulation);
    } catch (err: any) {
      toast({
        title: "Simülasyon Hatası",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setSimLoading(false);
    }
  };

  // Filter rules
  const filteredRules = useMemo(() => {
    return rules.filter((rule) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        rule.name.toLowerCase().includes(q) ||
        rule.id.toLowerCase().includes(q) ||
        rule.pattern.toLowerCase().includes(q) ||
        rule.description.toLowerCase().includes(q);

      if (!matchesSearch) return false;

      if (categoryFilter === "critical") return rule.isCritical;
      if (categoryFilter === "active") return rule.enabled;
      if (categoryFilter === "disabled") return !rule.enabled;
      if (categoryFilter === "custom") return rule.isCustom;
      return true;
    });
  }, [rules, searchQuery, categoryFilter]);

  return (
    <div className="space-y-6">
      {/* 1. Header (Exact Match with Badges & Clubs Management) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BackButton />
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold flex items-center gap-2 dark:text-white text-neutral-900">
                Hız Sınırı (Rate Limit) Yönetimi
              </h1>
              {hasUnsavedChanges && (
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full dark:bg-amber-500/20 bg-amber-100 dark:text-amber-400 text-amber-700 border dark:border-amber-500/30 border-amber-300 animate-pulse">
                  Değişiklikler Kaydedilmedi
                </span>
              )}
            </div>
            <p className="dark:text-neutral-400 text-neutral-500 mt-1 text-sm">
              Merkezi API koruma kalkanı, istek kotaları, beyaz listeler ve anlık ihlal denetimi
            </p>
          </div>
        </div>

        {/* Top Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="default"
            size="sm"
            onClick={() => fetchData()}
            disabled={loading}
            className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl"
            title="Verileri Yenile"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Yenile
          </Button>

          <Button
            variant="default"
            size="sm"
            onClick={handleFlush}
            disabled={flushing}
            className="dark:bg-orange-500/15 bg-orange-100 dark:border-orange-500/30 border-orange-200 border-2 dark:text-orange-400 text-orange-700 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl font-medium"
            title="Tüm geçici IP sayaçlarını sıfırla"
          >
            <Flame className={`w-4 h-4 mr-2 ${flushing ? "animate-bounce" : ""}`} />
            Havuzu Sıfırla
          </Button>

          <Button
            variant="default"
            size="sm"
            onClick={handleResetDefaults}
            disabled={resetting}
            className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl"
            title="Fabrika Ayarlarına Dön"
          >
            <RotateCcw className="w-4 h-4 mr-2" />
            Varsayılana Dön
          </Button>

          <Button
            size="sm"
            onClick={handleSave}
            disabled={saving || (!hasUnsavedChanges && !saving)}
            className={`hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl font-semibold shadow-md ${
              hasUnsavedChanges
                ? "bg-emerald-600 hover:bg-emerald-700 text-white animate-pulse"
                : "bg-blue-600 hover:bg-blue-700 text-white"
            }`}
          >
            <Save className={`w-4 h-4 mr-2 ${saving ? "animate-spin" : ""}`} />
            {saving ? "Kaydediliyor..." : "Değişiklikleri Kaydet"}
          </Button>
        </div>
      </div>

      {/* 2. Stats (Signature Glassmorphic Gradient 4-Grid) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Sistem Kalkanı */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div
            className={`absolute inset-0 bg-gradient-to-br ${
              settings.enabled
                ? "dark:from-green-500/20 dark:via-emerald-500/10 dark:to-transparent from-green-200 to-emerald-100"
                : "dark:from-rose-500/20 dark:via-red-500/10 dark:to-transparent from-rose-200 to-red-100"
            }`}
            aria-hidden
          />
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className={`w-12 h-12 rounded-2xl backdrop-blur flex items-center justify-center shadow-inner ${
                  settings.enabled ? "bg-green-500/20" : "bg-rose-500/20"
                }`}
              >
                {settings.enabled ? (
                  <ShieldCheck className="w-6 h-6 dark:text-green-200 text-green-700" />
                ) : (
                  <ShieldOff className="w-6 h-6 dark:text-rose-200 text-rose-700" />
                )}
              </div>
              <div>
                <div className="text-sm dark:text-neutral-400 text-neutral-500">Sistem Kalkanı</div>
                <div className="text-xl font-bold dark:text-white text-neutral-900">
                  {settings.enabled ? "Koruma Aktif" : "Devre Dışı"}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleToggleMaster}
              className={`w-12 h-7 flex items-center rounded-full p-1 cursor-pointer transition-colors shadow-inner ${
                settings.enabled ? "bg-emerald-500" : "bg-neutral-500"
              }`}
              title={settings.enabled ? "Hız Sınırını Kapat" : "Hız Sınırını Aç"}
            >
              <div
                className={`bg-white w-5 h-5 rounded-full shadow-md transform transition-transform ${
                  settings.enabled ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </div>

        {/* Card 2: Çalışma Modu */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div
            className="absolute inset-0 bg-gradient-to-br dark:from-blue-500/20 dark:via-indigo-500/10 dark:to-transparent from-blue-200 to-indigo-100"
            aria-hidden
          />
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                <Radio className="w-6 h-6 dark:text-blue-200 text-blue-700" />
              </div>
              <div>
                <div className="text-sm dark:text-neutral-400 text-neutral-500">Çalışma Modu</div>
                <div className="text-xl font-bold dark:text-white text-neutral-900">
                  {settings.mode === "enforce" ? "Engelleme (429)" : "İzleme (Dry-Run)"}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleModeChange(settings.mode === "enforce" ? "monitor_only" : "enforce")}
              className="text-xs font-semibold dark:bg-white/10 bg-black/10 hover:dark:bg-white/20 hover:bg-black/20 px-3 py-1.5 rounded-xl transition-all"
            >
              Değiştir
            </button>
          </div>
        </div>

        {/* Card 3: Bellek Havuzu */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div
            className="absolute inset-0 bg-gradient-to-br dark:from-violet-500/20 dark:via-purple-500/10 dark:to-transparent from-violet-200 to-purple-100"
            aria-hidden
          />
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-violet-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                <Activity className="w-6 h-6 dark:text-violet-200 text-violet-700" />
              </div>
              <div>
                <div className="text-sm dark:text-neutral-400 text-neutral-500">İzlenen İstemci</div>
                <div className="text-2xl font-semibold dark:text-white text-neutral-900">
                  {stats?.activeTrackedKeys || 0}
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {stats?.totalAllowed || 0}
              </div>
              <div className="text-[11px] dark:text-neutral-400 text-neutral-500">İzin Verilen</div>
            </div>
          </div>
        </div>

        {/* Card 4: Güvenlik Dengesi */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div
            className="absolute inset-0 bg-gradient-to-br dark:from-amber-500/20 dark:via-orange-500/10 dark:to-transparent from-amber-200 to-orange-100"
            aria-hidden
          />
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                <ShieldAlert className="w-6 h-6 dark:text-amber-200 text-amber-700" />
              </div>
              <div>
                <div className="text-sm dark:text-neutral-400 text-neutral-500">Gerçek Engellenen (429/403)</div>
                <div className="text-2xl font-semibold text-rose-500">
                  {stats?.totalBlocked || 0}
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs font-semibold text-rose-500 flex items-center justify-end gap-1">
                <Bot className="w-3.5 h-3.5" />
                {stats?.totalBotsBlocked || 0}
              </div>
              <div className="text-[11px] dark:text-neutral-400 text-neutral-500">Bot / CLI Engeli</div>
            </div>
          </div>
        </div>
      </div>

      {/* Bot & Curl Protection Quick Control Bar */}
      <div className="rounded-3xl border-2 dark:border-amber-500/20 border-amber-300/70 dark:bg-amber-500/5 bg-amber-50/60 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 backdrop-blur-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0 shadow-inner">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <div className="text-sm font-bold dark:text-white text-neutral-900 flex items-center gap-2">
              Dış CLI & Otomatik İstek Kalkanı (curl, python, bot)
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                  settings.blockAutomatedWrites !== false
                    ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                    : "bg-neutral-500/20 text-neutral-600 dark:text-neutral-400 border border-neutral-500/30"
                }`}
              >
                {settings.blockAutomatedWrites !== false ? "Sıkı Yazma Kalkanı Aktif" : "Yalnızca Hız Sınırı"}
              </span>
            </div>
            <p className="text-xs dark:text-neutral-400 text-neutral-600 mt-1 leading-relaxed">
              Dışarıdan doğrudan curl, python veya script ile atılan oturumsuz veri değiştirme (POST/PUT/DELETE/PATCH) istekleri engellenir. Okuma istekleri dakikada maks 15 ile sınırlandırılır. Normal kullanıcıların hız kotaları botlardan izole edilir.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleToggleBotProtection}
          className={`px-4 py-2.5 rounded-2xl text-xs font-semibold transition-all hover:scale-105 active:scale-95 whitespace-nowrap shrink-0 shadow-md ${
            settings.blockAutomatedWrites !== false
              ? "bg-amber-600 hover:bg-amber-700 text-white shadow-amber-500/20"
              : "bg-neutral-200 dark:bg-neutral-800 hover:bg-neutral-300 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300"
          }`}
        >
          {settings.blockAutomatedWrites !== false ? "Yazma Korumasını Gevşet" : "Sıkı Korumayı Aç"}
        </button>
      </div>

      {/* 3. Navigation Tabs (Clean Pill Bar) */}
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-2.5">
        <div className="flex items-center gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab("rules")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl font-semibold text-xs sm:text-sm transition-all whitespace-nowrap hover:scale-105 active:scale-95 active:rounded-3xl ${
              activeTab === "rules"
                ? "bg-blue-600 text-white shadow-md shadow-blue-500/25"
                : "dark:text-neutral-400 text-neutral-600 hover:dark:text-white hover:text-neutral-900 hover:dark:bg-white/5 hover:bg-black/5"
            }`}
          >
            <Sliders className="w-4 h-4" />
            API Kuralları & Limitler ({rules.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("whitelist")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl font-semibold text-xs sm:text-sm transition-all whitespace-nowrap hover:scale-105 active:scale-95 active:rounded-3xl ${
              activeTab === "whitelist"
                ? "bg-blue-600 text-white shadow-md shadow-blue-500/25"
                : "dark:text-neutral-400 text-neutral-600 hover:dark:text-white hover:text-neutral-900 hover:dark:bg-white/5 hover:bg-black/5"
            }`}
          >
            <Globe className="w-4 h-4" />
            Beyaz Liste & İstisnalar ({(settings.whitelistedIps?.length || 0) + (settings.whitelistedPaths?.length || 0)})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("logs")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl font-semibold text-xs sm:text-sm transition-all whitespace-nowrap hover:scale-105 active:scale-95 active:rounded-3xl ${
              activeTab === "logs"
                ? "bg-blue-600 text-white shadow-md shadow-blue-500/25"
                : "dark:text-neutral-400 text-neutral-600 hover:dark:text-white hover:text-neutral-900 hover:dark:bg-white/5 hover:bg-black/5"
            }`}
          >
            <Ban className="w-4 h-4" />
            Canlı İhlal Günlüğü ({stats?.recentBlocked?.length || 0})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("simulator")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl font-semibold text-xs sm:text-sm transition-all whitespace-nowrap hover:scale-105 active:scale-95 active:rounded-3xl ${
              activeTab === "simulator"
                ? "bg-blue-600 text-white shadow-md shadow-blue-500/25"
                : "dark:text-neutral-400 text-neutral-600 hover:dark:text-white hover:text-neutral-900 hover:dark:bg-white/5 hover:bg-black/5"
            }`}
          >
            <Zap className="w-4 h-4" />
            Canlı Test & Simülatör
          </button>
        </div>
      </div>

      {/* 4. TAB 1: RULES MANAGEMENT */}
      {activeTab === "rules" && (
        <div className="space-y-4">
          {/* Search & Filter Bar */}
          <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-4">
            <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
              <div className="relative flex-1 w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500" />
                <Input
                  placeholder="Kural adı, rota veya kimlik ile ara..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 rounded-xl"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 dark:text-neutral-400 text-neutral-500 hover:dark:text-white hover:text-neutral-900"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 flex-wrap justify-between w-full md:w-auto">
                <div className="flex rounded-2xl p-1 dark:bg-black/30 bg-white/30 border dark:border-white/5 border-black/5">
                  {(["all", "critical", "active", "disabled", "custom"] as const).map((cat) => {
                    const labels: Record<string, string> = {
                      all: "Tümü",
                      critical: "Kritik",
                      active: "Aktif",
                      disabled: "Pasif",
                      custom: "Özel",
                    };
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoryFilter(cat)}
                        className={`px-3 py-1 text-xs font-semibold rounded-xl transition-all ${
                          categoryFilter === cat
                            ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-sm"
                            : "text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                        }`}
                      >
                        {labels[cat]}
                      </button>
                    );
                  })}
                </div>

                <Button
                  size="sm"
                  onClick={() => setIsCustomRuleModalOpen(true)}
                  className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold gap-1.5 shadow-sm hover:scale-105 active:scale-95 transition-all"
                >
                  <Plus className="w-4 h-4" />
                  Özel Kural Ekle
                </Button>
              </div>
            </div>
          </div>

          {/* Rules List */}
          <div className="grid grid-cols-1 gap-4">
            {filteredRules.map((rule) => {
              const hasOverride = Boolean(settings.ruleOverrides[rule.id]);

              return (
                <div
                  key={rule.id}
                  className={`rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6 hover:border-blue-500/30 transition-all ${
                    !rule.enabled ? "opacity-60 border-dashed" : ""
                  }`}
                >
                  {/* Rule Header */}
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 mb-4 border-b dark:border-white/5 border-black/5">
                    <div className="flex items-start sm:items-center gap-3.5">
                      {/* Rule Master Toggle Switch */}
                      <button
                        type="button"
                        onClick={() => handleRuleFieldChange(rule.id, "enabled", !rule.enabled)}
                        className={`w-12 h-7 flex items-center rounded-full p-1 cursor-pointer transition-colors shadow-inner flex-shrink-0 ${
                          rule.enabled ? "bg-emerald-500" : "bg-neutral-600"
                        }`}
                        title={rule.enabled ? "Kuralı Kapat" : "Kuralı Aç"}
                      >
                        <div
                          className={`bg-white w-5 h-5 rounded-full shadow-md transform transition-transform ${
                            rule.enabled ? "translate-x-5" : "translate-x-0"
                          }`}
                        />
                      </button>

                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-base dark:text-white text-neutral-900">
                            {rule.name}
                          </h3>
                          <span className="font-mono text-xs dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-600 px-2 py-0.5 rounded-lg border dark:border-white/5 border-black/5">
                            {rule.id}
                          </span>

                          {rule.isCritical && (
                            <span className="text-[11px] font-semibold dark:bg-rose-500/15 bg-rose-50 dark:text-rose-400 text-rose-700 border dark:border-rose-500/20 border-rose-200 px-2 py-0.5 rounded-full">
                              Kritik Koruma
                            </span>
                          )}

                          {rule.isCustom && (
                            <span className="text-[11px] font-semibold dark:bg-purple-500/15 bg-purple-50 dark:text-purple-400 text-purple-700 border dark:border-purple-500/20 border-purple-200 px-2 py-0.5 rounded-full">
                              Özel Kural
                            </span>
                          )}

                          {hasOverride && (
                            <span className="text-[11px] font-semibold dark:bg-blue-500/15 bg-blue-50 dark:text-blue-400 text-blue-700 border dark:border-blue-500/20 border-blue-200 px-2 py-0.5 rounded-full">
                              Özelleştirilmiş
                            </span>
                          )}
                        </div>
                        <p className="text-xs dark:text-neutral-400 text-neutral-500 mt-1">
                          {rule.description}
                        </p>
                      </div>
                    </div>

                    {/* Method & Route Badges & Quick Actions */}
                    <div className="flex items-center gap-2 flex-wrap text-xs">
                      <span className="font-mono px-3 py-1 rounded-xl dark:bg-black/30 bg-black/5 dark:text-neutral-200 text-neutral-800 font-semibold border dark:border-white/5 border-black/5">
                        {rule.pattern}
                      </span>

                      {rule.methods.map((m) => (
                        <span
                          key={m}
                          className="px-2 py-0.5 rounded-lg text-[10px] font-bold dark:bg-white/10 bg-black/10 dark:text-neutral-300 text-neutral-700"
                        >
                          {m}
                        </span>
                      ))}

                      {hasOverride && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleResetSingleRule(rule.id)}
                          className="text-xs text-neutral-400 hover:text-white h-7 px-2"
                        >
                          Varsayılana Dön
                        </Button>
                      )}

                      {rule.isCustom && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteCustomRule(rule.id)}
                          className="text-rose-400 hover:text-rose-500 hover:bg-rose-500/10 h-7 px-2 rounded-xl"
                        >
                          <Trash2 className="w-3.5 h-3.5 mr-1" /> Sil
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Parametre Girişleri (Inputs Grid) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                    <div>
                      <Label className="text-xs font-semibold dark:text-neutral-300 text-neutral-700 block mb-1.5">
                        Maksimum İstek Sayısı
                      </Label>
                      <Input
                        type="number"
                        min={1}
                        max={2000}
                        value={rule.maxRequests}
                        onChange={(e) => handleRuleFieldChange(rule.id, "maxRequests", e.target.value)}
                        className="h-9 dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 rounded-xl font-semibold"
                      />
                      <span className="text-[11px] text-neutral-400 mt-1 block">Pencere başına tavan istek</span>
                    </div>

                    <div>
                      <Label className="text-xs font-semibold dark:text-neutral-300 text-neutral-700 block mb-1.5">
                        Zaman Penceresi (Saniye)
                      </Label>
                      <Input
                        type="number"
                        min={1}
                        max={86400}
                        value={rule.windowSeconds}
                        onChange={(e) => handleRuleFieldChange(rule.id, "windowSeconds", e.target.value)}
                        className="h-9 dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 rounded-xl font-semibold"
                      />
                      <span className="text-[11px] text-neutral-400 mt-1 block">Sayacın sıfırlanma süresi</span>
                    </div>

                    <div>
                      <Label className="text-xs font-semibold dark:text-neutral-300 text-neutral-700 block mb-1.5">
                        İstekler Arası Bekleme (ms)
                      </Label>
                      <Input
                        type="number"
                        min={0}
                        step={50}
                        value={rule.minIntervalMs || 0}
                        onChange={(e) => handleRuleFieldChange(rule.id, "minIntervalMs", e.target.value)}
                        className="h-9 dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 rounded-xl font-semibold"
                      />
                      <span className="text-[11px] text-neutral-400 mt-1 block">Spam önleme kalkanı (0 = serbest)</span>
                    </div>

                    <div>
                      <Label className="text-xs font-semibold dark:text-neutral-300 text-neutral-700 block mb-1.5">
                        Özel Hata Mesajı
                      </Label>
                      <Input
                        value={rule.errorMessage}
                        onChange={(e) => handleRuleFieldChange(rule.id, "errorMessage", e.target.value)}
                        className="h-9 dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 rounded-xl"
                      />
                      <span className="text-[11px] text-neutral-400 mt-1 block">429 anında kullanıcıya dönen metin</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. TAB 2: WHITELIST MANAGEMENT */}
      {activeTab === "whitelist" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* IP Whitelist Card */}
          <div className="rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b dark:border-white/5 border-black/5">
              <div>
                <h3 className="font-bold text-base dark:text-white text-neutral-900 flex items-center gap-2">
                  <Globe className="w-4 h-4 text-blue-500" />
                  IP Adresi Beyaz Listesi
                </h3>
                <p className="text-xs dark:text-neutral-400 text-neutral-500 mt-0.5">
                  Bu IP adresleri tüm hız sınırlarından ve bekleme kurallarından muaf tutulur.
                </p>
              </div>
              <span className="text-xs font-mono dark:bg-white/10 bg-black/10 px-2.5 py-1 rounded-xl font-semibold">
                {settings.whitelistedIps.length} IP
              </span>
            </div>

            {/* IP Add Input Form */}
            <div className="flex gap-2">
              <Input
                value={newIpInput}
                onChange={(e) => setNewIpInput(e.target.value)}
                placeholder="Örn: 192.168.1.50 veya 88.240.x.x"
                className="h-9 text-xs dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 rounded-xl font-mono"
                onKeyDown={(e) => e.key === "Enter" && handleAddWhitelistIp()}
              />
              <Button
                size="sm"
                onClick={() => handleAddWhitelistIp()}
                className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs h-9 px-4 font-semibold gap-1.5 shadow-sm"
              >
                <Plus className="w-4 h-4" /> Ekle
              </Button>
            </div>

            {/* Quick Add My IP */}
            <div className="p-3.5 rounded-2xl dark:bg-blue-500/10 bg-blue-50 border dark:border-blue-500/20 border-blue-200 flex items-center justify-between text-xs">
              <span className="dark:text-blue-300 text-blue-800">
                Mevcut İstemci IP Adresiniz: <strong className="font-mono">{currentIp}</strong>
              </span>
              <button
                type="button"
                onClick={() => handleAddWhitelistIp(currentIp)}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Kendi IP&apos;mi Ekle
              </button>
            </div>

            {/* IP Items List */}
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {settings.whitelistedIps.map((ip) => (
                <div
                  key={ip}
                  className="flex items-center justify-between p-3 rounded-2xl dark:bg-white/[0.03] bg-black/[0.03] border dark:border-white/5 border-black/5 text-xs hover:border-blue-500/30 transition-all"
                >
                  <span className="font-mono font-bold dark:text-neutral-200 text-neutral-800">
                    {ip}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveWhitelistIp(ip)}
                    className="p-1 rounded-lg text-neutral-400 hover:text-rose-500 transition-colors"
                    title="Beyaz Listeden Kaldır"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}

              {settings.whitelistedIps.length === 0 && (
                <div className="text-center py-8 text-neutral-400 text-xs">
                  Henüz beyaz listeye eklenmiş bir IP adresi yok.
                </div>
              )}
            </div>
          </div>

          {/* Rota (Path) Whitelist Card */}
          <div className="rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b dark:border-white/5 border-black/5">
              <div>
                <h3 className="font-bold text-base dark:text-white text-neutral-900 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-emerald-500" />
                  Rota (Path) Beyaz Listesi
                </h3>
                <p className="text-xs dark:text-neutral-400 text-neutral-500 mt-0.5">
                  Belirtilen ön ek ile başlayan rotalar hız sınırı denetiminden doğrudan geçer.
                </p>
              </div>
              <span className="text-xs font-mono dark:bg-white/10 bg-black/10 px-2.5 py-1 rounded-xl font-semibold">
                {settings.whitelistedPaths.length} Rota
              </span>
            </div>

            {/* Path Add Input Form */}
            <div className="flex gap-2">
              <Input
                value={newPathInput}
                onChange={(e) => setNewPathInput(e.target.value)}
                placeholder="Örn: /api/health veya /api/public"
                className="h-9 text-xs dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 rounded-xl font-mono"
                onKeyDown={(e) => e.key === "Enter" && handleAddWhitelistPath()}
              />
              <Button
                size="sm"
                onClick={() => handleAddWhitelistPath()}
                className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs h-9 px-4 font-semibold gap-1.5 shadow-sm"
              >
                <Plus className="w-4 h-4" /> Ekle
              </Button>
            </div>

            {/* Preset Suggestions */}
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <span className="text-neutral-400 text-[11px]">Hızlı Öneriler:</span>
              {["/api/health", "/api/ping", "/api/public"].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleAddWhitelistPath(preset)}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-mono dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 text-neutral-400 hover:text-white transition-colors border dark:border-white/5 border-black/5"
                >
                  +{preset}
                </button>
              ))}
            </div>

            {/* Automatic Exclusion Note */}
            <div className="p-3.5 rounded-2xl dark:bg-emerald-500/10 bg-emerald-50 border dark:border-emerald-500/20 border-emerald-200 text-xs text-neutral-600 dark:text-neutral-300">
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">Otomatik İstisnalar: </span>
              Kimlik doğrulama (/api/auth) ve yönetim API rotaları kilitlenmeyi önlemek için otomatik muaftır.
            </div>

            {/* Path Items List */}
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {settings.whitelistedPaths.map((p) => (
                <div
                  key={p}
                  className="flex items-center justify-between p-3 rounded-2xl dark:bg-white/[0.03] bg-black/[0.03] border dark:border-white/5 border-black/5 text-xs hover:border-emerald-500/30 transition-all"
                >
                  <span className="font-mono font-bold dark:text-neutral-200 text-neutral-800">
                    {p}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveWhitelistPath(p)}
                    className="p-1 rounded-lg text-neutral-400 hover:text-rose-500 transition-colors"
                    title="Beyaz Listeden Kaldır"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}

              {settings.whitelistedPaths.length === 0 && (
                <div className="text-center py-8 text-neutral-400 text-xs">
                  Özel beyaz liste rotası tanımlanmadı.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 6. TAB 3: LIVE VIOLATION LOGS */}
      {activeTab === "logs" && (
        <div className="rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b dark:border-white/5 border-black/5">
            <div>
              <h3 className="font-bold text-base dark:text-white text-neutral-900 flex items-center gap-2">
                <Ban className="w-4 h-4 text-rose-500" />
                Canlı Hız Sınırı İhlal Günlüğü
              </h3>
              <p className="text-xs dark:text-neutral-400 text-neutral-500 mt-0.5">
                Son yaşanan 50 kural aşımı ve engelleme kaydı (En son gerçekleşen en üsttedir)
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="default"
                size="sm"
                onClick={() => fetchData(true)}
                className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl text-xs h-8 px-3"
              >
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Güncelle
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={handleFlush}
                disabled={flushing}
                className="bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 rounded-xl text-xs h-8 px-3"
              >
                <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Sayaçları ve günlüğü temizle
              </Button>
            </div>
          </div>

          {stats && (!stats.enabled || stats.mode === "monitor_only") && (
            <div className="rounded-2xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-xs text-amber-700 dark:text-amber-300">
              {stats.enabled
                ? "Sistem izleme modunda. 'Sadece izlendi' kayıtlarında istek kullanıcıya engellenmeden geçirilmiştir."
                : "Hız sınırı şu anda devre dışı. Aşağıdakiler sıfırlama işleminden beri tutulmuş geçmiş kayıtlardır; yeni istekler engellenmez."}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b dark:border-white/10 border-black/10 dark:text-neutral-400 text-neutral-500 uppercase tracking-wider font-semibold">
                  <th className="py-3 px-3">Zaman</th>
                  <th className="py-3 px-3">İstemci IP</th>
                  <th className="py-3 px-3">Metot</th>
                  <th className="py-3 px-3">Rota (Path)</th>
                  <th className="py-3 px-3">Tetiklenen Kural</th>
                  <th className="py-3 px-3">Bekleme Süresi</th>
                  <th className="py-3 px-3">Sonuç</th>
                  <th className="py-3 px-3 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y dark:divide-white/5 divide-black/5 font-mono">
                {stats?.recentBlocked && stats.recentBlocked.length > 0 ? (
                  stats.recentBlocked.map((ev) => {
                    const dateStr = new Date(ev.timestamp).toLocaleString("tr-TR");
                    return (
                      <tr key={ev.id} className="dark:hover:bg-white/[0.02] hover:bg-black/[0.02] transition-colors">
                        <td className="py-3 px-3 dark:text-neutral-300 text-neutral-700">{dateStr}</td>
                        <td className="py-3 px-3 font-bold dark:text-neutral-100 text-neutral-900">
                          <div className="flex flex-col gap-1">
                            <span>{ev.ip}</span>
                            {ev.clientType === "bot" ? (
                              <span className="w-fit px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-500 dark:text-rose-400 border border-rose-500/30 flex items-center gap-1 font-sans">
                                <Bot className="w-3 h-3 shrink-0" />
                                {ev.clientLabel || "BOT / CURL"}
                              </span>
                            ) : ev.clientType === "user" ? (
                              <span className="w-fit px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-500/20 text-blue-600 dark:text-blue-400 border border-blue-500/30 flex items-center gap-1 font-sans">
                                <User className="w-3 h-3 shrink-0" />
                                {ev.clientLabel || "Kullanıcı"}
                              </span>
                            ) : (
                              <span className="w-fit px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 flex items-center gap-1 font-sans">
                                <Globe className="w-3 h-3 shrink-0" />
                                {ev.clientLabel || "Misafir"}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 rounded-md text-[10px] dark:bg-white/10 bg-black/10 font-bold">
                            {ev.method}
                          </span>
                        </td>
                        <td className="py-3 px-3 dark:text-neutral-300 text-neutral-700 max-w-xs truncate">
                          {ev.path}
                        </td>
                        <td className="py-3 px-3 font-sans">
                          <span className="text-[11px] font-semibold dark:bg-rose-500/15 bg-rose-50 dark:text-rose-400 text-rose-700 border dark:border-rose-500/20 border-rose-200 px-2.5 py-0.5 rounded-full">
                            {ev.ruleName || ev.ruleId}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-amber-500 font-bold">{ev.retryAfter} sn</td>
                        <td className="py-3 px-3 font-sans">
                          <span
                            className={`text-[10px] font-bold px-2 py-1 rounded-full border ${
                              ev.mode === "monitor_only"
                                ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25"
                                : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25"
                            }`}
                          >
                            {ev.mode === "monitor_only" ? "Sadece izlendi" : "Engellendi"}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-sans">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              handleAddWhitelistIp(ev.ip);
                              setActiveTab("whitelist");
                            }}
                            className="h-7 text-xs text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 rounded-xl"
                          >
                            İstisnaya Ekle
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={8} className="text-center py-12 font-sans dark:text-neutral-400 text-neutral-500">
                      <ShieldCheck className="w-10 h-10 mx-auto text-emerald-500 mb-2" />
                      Henüz bir hız sınırı ihlali yaşanmadı. Tüm trafik belirlenen limitler dahilinde temiz.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 7. TAB 4: LIVE SIMULATOR */}
      {activeTab === "simulator" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6 space-y-4">
            <div className="pb-3 border-b dark:border-white/5 border-black/5">
              <h3 className="font-bold text-base dark:text-white text-neutral-900 flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-500" />
                Hız Sınırı Test Tezgahı (Simülasyon)
              </h3>
              <p className="text-xs dark:text-neutral-400 text-neutral-500 mt-0.5">
                Belirli bir rota ve IP için kural eşleşmesini ve anlık kota durumunu test edin (Sayaçları etkilemez).
              </p>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <Label className="text-xs font-semibold">Hedef API Rotası</Label>
                <Input
                  value={simPath}
                  onChange={(e) => setSimPath(e.target.value)}
                  placeholder="/api/ai"
                  className="h-9 text-xs dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 rounded-xl font-mono mt-1.5"
                />
                <div className="flex items-center gap-1.5 mt-2 flex-wrap text-[11px]">
                  <span className="text-neutral-400">Hızlı Test Rotaları:</span>
                  {["/api/ai", "/api/upload", "/api/community/posts", "/api/search"].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setSimPath(p)}
                      className="px-2 py-0.5 rounded-lg dark:bg-white/5 bg-black/5 hover:dark:bg-white/10 hover:bg-black/10 text-neutral-400 hover:text-white font-mono"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs font-semibold">HTTP Metodu</Label>
                  <select
                    value={simMethod}
                    onChange={(e) => setSimMethod(e.target.value)}
                    className="w-full mt-1.5 h-9 px-3 rounded-xl border dark:border-white/10 border-black/10 dark:bg-neutral-800 bg-white text-xs dark:text-white text-neutral-900 font-semibold focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="GET">GET</option>
                    <option value="POST">POST</option>
                    <option value="PUT">PUT</option>
                    <option value="DELETE">DELETE</option>
                    <option value="PATCH">PATCH</option>
                  </select>
                </div>

                <div>
                  <Label className="text-xs font-semibold">Test IP Adresi</Label>
                  <Input
                    value={simIp}
                    onChange={(e) => setSimIp(e.target.value)}
                    placeholder={currentIp}
                    className="h-9 text-xs dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 rounded-xl font-mono mt-1.5"
                  />
                </div>
              </div>

              <Button
                onClick={handleRunSimulator}
                disabled={simLoading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs h-9 font-semibold gap-2 shadow-sm hover:scale-[1.01] active:scale-[0.99] transition-all mt-3"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                {simLoading ? "Simülasyon Çalıştırılıyor..." : "Simülasyonu Başlat"}
              </Button>
            </div>
          </div>

          {/* Simülasyon Sonuç Paneli */}
          <div className="rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6 flex flex-col justify-between">
            <div>
              <div className="pb-3 border-b dark:border-white/5 border-black/5">
                <h3 className="font-bold text-base dark:text-white text-neutral-900 flex items-center gap-2">
                  <Eye className="w-4 h-4 text-purple-500" />
                  Simülasyon Yanıt Çıktısı
                </h3>
              </div>

              {simResult ? (
                <div className="space-y-4 mt-4">
                  <div
                    className={`p-4 rounded-2xl border flex items-center gap-3.5 ${
                      simResult.allowed
                        ? "dark:bg-emerald-500/10 bg-emerald-50 border-emerald-500/20 text-emerald-500"
                        : "dark:bg-rose-500/10 bg-rose-50 border-rose-500/20 text-rose-500"
                    }`}
                  >
                    {simResult.allowed ? (
                      <CheckCircle2 className="w-8 h-8 flex-shrink-0" />
                    ) : (
                      <Ban className="w-8 h-8 flex-shrink-0" />
                    )}
                    <div>
                      <h4 className="font-bold text-sm">
                        {simResult.allowed ? "İSTEĞE İZİN VERİLDİ (HTTP 200 OK)" : "İSTEK ENGELLENDİ (HTTP 429 TOO MANY REQUESTS)"}
                      </h4>
                      <p className="text-xs mt-0.5 opacity-90">{simResult.reason}</p>
                    </div>
                  </div>

                  {simResult.matchedRule && (
                    <div className="p-4 rounded-2xl dark:bg-white/[0.03] bg-black/[0.03] border dark:border-white/5 border-black/5 space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-neutral-400">Eşleşen Kural:</span>
                        <span className="font-bold dark:text-white text-neutral-900">
                          {simResult.matchedRule.name} ({simResult.matchedRule.id})
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-neutral-400">Tanımlı Kota:</span>
                        <span className="font-medium">{simResult.limit} istek / pencere</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-neutral-400">Kalan Kota:</span>
                        <span className="font-bold text-emerald-500">{simResult.remaining} istek</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-neutral-400">Sıfırlanma Sayacı:</span>
                        <span className="font-medium">{simResult.resetSeconds} saniye sonra</span>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-16 text-neutral-400">
                  <Clock className="w-10 h-10 mx-auto mb-2 opacity-50" />
                  <p className="text-sm font-medium">Henüz bir simülasyon çalıştırılmadı.</p>
                  <p className="text-xs mt-1">Hedef rota ve metot seçip butona basınız.</p>
                </div>
              )}
            </div>

            <div className="pt-3 border-t dark:border-white/5 border-black/5 text-[11px] dark:text-neutral-500 text-neutral-400">
              Simülasyon gerçek kullanıcıları engellemeden kural davranışlarını güvenle denemenizi sağlar.
            </div>
          </div>
        </div>
      )}

      {/* 8. ÖZEL KURAL EKLEME MODALI via Dialog */}
      <Dialog open={isCustomRuleModalOpen} onOpenChange={setIsCustomRuleModalOpen}>
        <DialogContent className="sm:max-w-md rounded-3xl dark:bg-neutral-900 bg-white border-2 dark:border-white/10 border-black/10">
          <DialogHeader>
            <DialogTitle className="text-base font-bold dark:text-white text-neutral-900 flex items-center gap-2">
              <Plus className="w-4 h-4 text-blue-500" />
              Yeni Özel API Kuralı Ekle
            </DialogTitle>
            <DialogDescription className="text-xs dark:text-neutral-400 text-neutral-500">
              Belirttiğiniz API rotası için özel hız sınırı ve spam koruma kuralları oluşturun.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div>
              <Label className="text-xs font-semibold">Kural Kimliği (ID - benzersiz slug)</Label>
              <Input
                value={customRuleForm.id}
                onChange={(e) => setCustomRuleForm({ ...customRuleForm, id: e.target.value })}
                placeholder="örn: public-api-kurali"
                className="h-9 text-xs font-mono dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 rounded-xl mt-1.5"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">Kural İsmi</Label>
              <Input
                value={customRuleForm.name}
                onChange={(e) => setCustomRuleForm({ ...customRuleForm, name: e.target.value })}
                placeholder="örn: Halka Açık Veri Servisi"
                className="h-9 text-xs dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 rounded-xl mt-1.5"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">Yol Deseni (URL Ön Eki veya Regex)</Label>
              <Input
                value={customRuleForm.pattern}
                onChange={(e) => setCustomRuleForm({ ...customRuleForm, pattern: e.target.value })}
                placeholder="/api/public"
                className="h-9 text-xs font-mono dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 rounded-xl mt-1.5"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-semibold">Maksimum İstek</Label>
                <Input
                  type="number"
                  value={customRuleForm.maxRequests}
                  onChange={(e) => setCustomRuleForm({ ...customRuleForm, maxRequests: Number(e.target.value) })}
                  className="h-9 text-xs font-semibold dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 rounded-xl mt-1.5"
                />
              </div>

              <div>
                <Label className="text-xs font-semibold">Pencere Süresi (sn)</Label>
                <Input
                  type="number"
                  value={customRuleForm.windowSeconds}
                  onChange={(e) => setCustomRuleForm({ ...customRuleForm, windowSeconds: Number(e.target.value) })}
                  className="h-9 text-xs font-semibold dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 rounded-xl mt-1.5"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold">İstekler Arası Min Bekleme (ms)</Label>
              <Input
                type="number"
                step={50}
                value={customRuleForm.minIntervalMs}
                onChange={(e) => setCustomRuleForm({ ...customRuleForm, minIntervalMs: Number(e.target.value) })}
                className="h-9 text-xs font-semibold dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 rounded-xl mt-1.5"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">Özel Hata Mesajı</Label>
              <Input
                value={customRuleForm.errorMessage}
                onChange={(e) => setCustomRuleForm({ ...customRuleForm, errorMessage: e.target.value })}
                placeholder="İstek sınırı aşıldı. Lütfen bekleyin."
                className="h-9 text-xs dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 rounded-xl mt-1.5"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="default"
              size="sm"
              onClick={() => setIsCustomRuleModalOpen(false)}
              className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-neutral-200 border rounded-xl text-xs h-8 px-3"
            >
              İptal
            </Button>
            <Button
              size="sm"
              onClick={handleSaveCustomRule}
              className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs h-8 px-3.5 font-semibold gap-1.5 shadow-sm hover:scale-105 active:scale-95 transition-all"
            >
              Kuralı Ekle
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
