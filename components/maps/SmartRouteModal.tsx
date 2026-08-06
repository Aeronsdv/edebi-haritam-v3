"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import {
  Sparkles,
  MapPin,
  Clock,
  Compass,
  Save,
  ArrowRight,
  Loader2,
  BookmarkPlus,
  RotateCcw,
  Building,
} from 'lucide-react';
import { SmartRouteResponse, SmartRouteItineraryItem } from '@/app/api/ai/smart-route/route';

interface SmartRouteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPreviewOnMap?: (routeData: { title: string; description: string; markerIds: string[] }) => void;
}

const PRESET_PROMPTS = [
  {
    label: "🏙️ İstanbul'da bir günlük edebi gezi",
    prompt: "İstanbul'da bir günlük edebi gezi planla",
  },
  {
    label: "🎭 Beyoğlu Yazar Evleri & Müzeleri",
    prompt: "Beyoğlu semtindeki edebi müzeler ve yazar evlerini kapsayan gezi rotası",
  },
  {
    label: "📜 Kadıköy Şairler Haritası",
    prompt: "Kadıköy ve Moda hattındaki şair mekanları ve kültür durakları",
  },
  {
    label: "🪦 Tarihi Şair Mezarları & Anıtlar",
    prompt: "Tarihi şair ve yazarların anıt mezarları ve anı durakları",
  },
];

export default function SmartRouteModal({
  isOpen,
  onClose,
  onPreviewOnMap,
}: SmartRouteModalProps) {
  const [promptInput, setPromptInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [routeResult, setRouteResult] = useState<SmartRouteResponse | null>(null);
  
  const { data: session } = useSession();
  const { toast } = useToast();
  const router = useRouter();

  const handleGenerateRoute = async (selectedPrompt?: string) => {
    const query = selectedPrompt || promptInput;
    if (!query.trim()) return;

    setLoading(true);
    setRouteResult(null);

    try {
      const response = await fetch('/api/ai/smart-route', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: query }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'AI rota oluştururken bir hata oluştu.');
      }

      setRouteResult(data.route);
      toast({
        title: ' ✨ Akıllı Rota Hazırlandı!',
        description: 'Edebi gezi planınız başarıyla oluşturuldu. İster haritada görüntüleyin ister kaydedin.',
      });
    } catch (err: any) {
      console.error('Smart route error:', err);
      toast({
        variant: 'destructive',
        title: 'Hata',
        description: err.message || 'AI servisine ulaşılamadı. Lütfen tekrar deneyin.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveRoute = async () => {
    if (!routeResult) return;

    if (!session?.user) {
      toast({
        title: 'Oturum Açmanız Gerekiyor',
        description: 'Rotayı profilinize kaydetmek için lütfen giriş yapın.',
      });
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch('/api/routes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: routeResult.title,
          description: routeResult.description,
          markerIds: routeResult.selectedMarkerIds,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Rota kaydedilemedi.');
      }

      toast({
        title: '🎉 Rota Başarıyla Kaydedildi!',
        description: 'Bu rotayı dilediğiniz zaman Rotalarım sayfanızda bulabilirsiniz.',
      });

      // Preview on map automatically after save
      if (onPreviewOnMap) {
        onPreviewOnMap({
          title: routeResult.title,
          description: routeResult.description,
          markerIds: routeResult.selectedMarkerIds,
        });
      }
      onClose();
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Kaydetme Hatası',
        description: err.message || 'Bir hata oluştu.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handlePreviewOnMap = () => {
    if (!routeResult || !onPreviewOnMap) return;
    onPreviewOnMap({
      title: routeResult.title,
      description: routeResult.description,
      markerIds: routeResult.selectedMarkerIds,
    });
    toast({
      title: '🗺️ Harita Güncellendi',
      description: 'AI Rota hatları harita üzerinde görüntülendi.',
    });
    onClose();
  };

  const handleTransferToCreatePage = () => {
    if (!routeResult) return;
    // Store in sessionStorage to populate on /harita/rotalar/olustur
    sessionStorage.setItem(
      'ai_suggested_route',
      JSON.stringify({
        title: routeResult.title,
        description: routeResult.description,
        markerIds: routeResult.selectedMarkerIds,
      })
    );
    router.push('/harita/rotalar/olustur');
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl dark:bg-neutral-900/95 bg-white/95 backdrop-blur-2xl border dark:border-white/10 border-black/10 p-6 shadow-2xl">
        <DialogHeader className="space-y-2">
          <DialogTitle className="flex items-center gap-2 text-xl font-bold text-neutral-900 dark:text-white">
            <div className="p-2 rounded-2xl bg-gradient-to-tr from-blue-600 to-blue-500 text-white shadow-lg shadow-blue-500/20">
              <Sparkles size={22} />
            </div>
            Akıllı Edebi Rota Planlayıcı
          </DialogTitle>
          <DialogDescription className="text-neutral-500 dark:text-neutral-400 text-sm">
            Gezmek istediğiniz şehri veya edebi temayı belirtin; AI sistemdeki harita noktalarını analiz ederek size özel optimal zaman çizelgeli gezi planı hazırlasın.
          </DialogDescription>
        </DialogHeader>

        {/* Prompt Input & Quick Preset Chips */}
        <div className="space-y-4 my-2">
          <div className="flex gap-2">
            <Input
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              placeholder="Örn: İstanbul'da bir günlük edebi gezi planla..."
              className="rounded-2xl dark:bg-white/5 bg-black/5 border-0 focus-visible:ring-2 focus-visible:ring-blue-500"
              disabled={loading}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleGenerateRoute();
              }}
            />
            <Button
              onClick={() => handleGenerateRoute()}
              disabled={loading || !promptInput.trim()}
              className="rounded-2xl bg-gradient-to-r from-blue-600 to-blue-600 hover:from-blue-700 hover:to-blue-700 text-white px-6 shadow-md transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Analiz Ediliyor...
                </>
              ) : (
                <>
                  Rota Oluştur
                </>
              )}
            </Button>
          </div>

          {/* Quick preset chips */}
          <div className="flex flex-wrap gap-2 pt-1">
            {PRESET_PROMPTS.map((preset, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setPromptInput(preset.prompt);
                  handleGenerateRoute(preset.prompt);
                }}
                disabled={loading}
                className="text-xs px-3 py-1.5 rounded-xl border dark:border-white/10 border-black/10 dark:bg-white/5 bg-black/5 hover:bg-blue-500/10 hover:border-blue-500/30 dark:hover:bg-blue-500/20 text-neutral-700 dark:text-neutral-300 transition-all cursor-pointer flex items-center gap-1.5"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Loading State Skeleton */}
        {loading && (
          <Card className="dark:bg-white/5 bg-black/5 border-0 rounded-2xl p-6 text-center space-y-4 my-4 animate-pulse">
            <div className="w-12 h-12 rounded-full bg-blue-500/20 text-blue-500 mx-auto flex items-center justify-center">
              <Compass size={28} className="animate-spin" />
            </div>
            <div className="space-y-2">
              <h3 className="font-semibold text-base text-neutral-900 dark:text-white">
                Edebi Harita Noktaları Analiz Ediliyor...
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
                Seçtiğiniz lokasyondaki müze, yaşam alanları ve mezar noktalarının mesafeleri ve ziyaret saatleri hesaplanıyor.
              </p>
            </div>
          </Card>
        )}

        {/* AI Route Result Display */}
        {routeResult && !loading && (
          <div className="space-y-5 my-2">
            {/* Route Banner */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-500/10 via-blue-500/10 to-blue-500/10 border-2 dark:border-blue-500/20 border-blue-200">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="text-lg font-bold text-neutral-900 dark:text-white">
                    {routeResult.title}
                  </h3>
                  <Badge variant="default" className="shrink-0 rounded-xl px-2 py-1 text-xs">
                    <MapPin size={12} className="mr-1" />
                    {routeResult.itinerary.length} Durak
                  </Badge>
                </div>
                <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  {routeResult.description}
                </p>
              </div>
            </div>

            {/* Timeline Itinerary */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Zaman Çizelgeli Gezi Akışı
              </h4>
              <div className="relative border-l-2 border-blue-500/30 dark:border-blue-500/40 ml-4 space-y-4">
                {routeResult.itinerary.map((item: SmartRouteItineraryItem, index: number) => (
                  <div key={item.markerId || index} className="relative pl-6">
                    {/* Circle Node */}
                    <div className="absolute -left-[17px] top-1.5 w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold shadow-md shadow-blue-500/30 border-2 border-white dark:border-neutral-900">
                      {index + 1}
                    </div>

                    {/* Content Card */}
                    <div className="p-3.5 rounded-2xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 space-y-1.5 transition-all hover:bg-blue-500/5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-semibold text-neutral-900 dark:text-white text-sm">
                          <span>{item.icon || '📍'}</span>
                          <span>{item.title}</span>
                        </div>
                        <Badge variant="secondary" className="text-[11px] rounded-lg px-2 py-0.5 font-medium flex items-center gap-1 dark:bg-white/5 bg-black/5">
                          <Clock size={11} className="text-blue-500" />
                          {item.timeSlot}
                        </Badge>
                      </div>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                        {item.note}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Action Bar */}
            <div className="pt-3 border-t dark:border-white/10 border-black/10 flex flex-wrap items-center justify-between gap-2">
              <Button
                variant="outline"
                onClick={() => setRouteResult(null)}
                className="rounded-xl text-xs gap-1.5 border-neutral-300 dark:border-neutral-700 hover:scale-105 active:scale-95 active:rounded-full transition-all bg-transparent"
              >
                <RotateCcw size={14} />
                Yeniden Sorgula
              </Button>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  onClick={handleTransferToCreatePage}
                  className="rounded-xl text-xs gap-1.5 dark:bg-white/10 bg-black/10 hover:bg-black/20 hover:scale-105 active:scale-95 active:rounded-full transition-all"
                >
                  <Building size={14} />
                  Düzenleyiciye Aktar
                </Button>

                {onPreviewOnMap && (
                  <Button
                    onClick={handlePreviewOnMap}
                    variant="outline"
                  className="rounded-xl text-xs gap-1.5 dark:bg-white/10 bg-black/10 hover:bg-black/20 dark:border-white/10 border-black/10 hover:scale-105 active:scale-95 active:rounded-full transition-all" 
                  >
                    <Compass size={14} />
                    Haritada Önizle
                  </Button>
                )}

                <Button
                  onClick={handleSaveRoute}
                  disabled={isSaving}
                  className="rounded-xl text-xs gap-1.5 !bg-blue-600 hover:bg-blue-700 text-white shadow-md hover:scale-105 active:scale-95 active:rounded-full transition-all"
                >
                  {isSaving ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Save size={14} />
                  )}
                  Bu Rotayı Kaydet
                </Button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
