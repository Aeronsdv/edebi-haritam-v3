"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { PageBreadcrumb } from "@/components/ui/PageBreadcrumb";
import { useToast } from "@/components/ui/use-toast";
import { useViewIncrement } from "@/lib/hooks/useViewIncrement";
import { MarkerCategory } from "@prisma/client";
import dynamic from "next/dynamic";
import { motion, AnimatePresence } from "framer-motion";
import {
  MapPin,
  Calendar,
  Eye,
  Route as RouteIcon,
  Navigation,
  Share2,
  Copy,
  ExternalLink,
  ChevronRight,
  Info,
  Clock,
  Sparkles,
  Compass,
  Check,
  AlertCircle,
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

interface User {
  id: string;
  name: string;
  image?: string;
}

interface RouteMarker {
  id: string;
  title: string;
  description: string;
  lat: number;
  lng: number;
  category: MarkerCategory;
  image?: string;
}

interface RouteData {
  id: string;
  title: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  views: number;
  user: User;
  markers: RouteMarker[];
}

const categoryLabels: Record<MarkerCategory, string> = {
  [MarkerCategory.LIVING_PLACE]: "Yaşadığı Yer",
  [MarkerCategory.BURIAL_PLACE]: "Mezar Yeri",
  [MarkerCategory.WORKING_PLACE]: "Çalıştığı Yer",
  [MarkerCategory.EDUCATION_RECEIVED]: "Eğitim Aldığı Yer",
  [MarkerCategory.EDUCATION_GIVEN]: "Eğitim Verdiği Yer",
};

const categoryBadgeStyles: Record<MarkerCategory, string> = {
  [MarkerCategory.LIVING_PLACE]:
    "bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-300",
  [MarkerCategory.BURIAL_PLACE]:
    "bg-neutral-500/10 text-neutral-600 dark:bg-neutral-500/20 dark:text-neutral-300",
  [MarkerCategory.WORKING_PLACE]:
    "bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300",
  [MarkerCategory.EDUCATION_RECEIVED]:
    "bg-purple-500/10 text-purple-600 dark:bg-purple-500/20 dark:text-purple-300",
  [MarkerCategory.EDUCATION_GIVEN]:
    "bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300",
};

// Haversine formula to calculate distance in km
function haversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Sub-component to manage map bounds and active marker centering
function MapController({
  markers,
  activeMarker,
}: {
  markers: RouteMarker[];
  activeMarker: RouteMarker | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (!map || markers.length === 0) return;

    if (activeMarker) {
      map.flyTo([activeMarker.lat, activeMarker.lng], 15, {
        duration: 1.2,
      });
    } else {
      const bounds = L.latLngBounds(
        markers.map((m) => [m.lat, m.lng])
      );
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
    }
  }, [map, markers, activeMarker]);

  return null;
}

export default function RotaDetayPage() {
  const params = useParams();
  const routeId = params.id as string;
  const router = useRouter();
  const { toast } = useToast();
  const { incrementRouteView } = useViewIncrement();

  const [route, setRoute] = useState<RouteData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeMarker, setActiveMarker] = useState<RouteMarker | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Fetch route data
  useEffect(() => {
    const fetchRoute = async () => {
      try {
        const response = await fetch(`/api/routes/${routeId}`);
        if (!response.ok) {
          throw new Error("Rota bulunamadı");
        }
        const data = await response.json();
        setRoute(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Bir hata oluştu");
      } finally {
        setLoading(false);
      }
    };

    if (routeId) {
      fetchRoute();
    }
  }, [routeId]);

  // Record view count
  useEffect(() => {
    const recordView = async () => {
      if (routeId) {
        await incrementRouteView(routeId);
      }
    };
    recordView();
  }, [routeId, incrementRouteView]);

  // Route metrics calculations
  const { totalDistance, estimatedDurationText } = useMemo(() => {
    if (!route || !route.markers || route.markers.length < 2) {
      return { totalDistance: 0, estimatedDurationText: "--" };
    }

    let dist = 0;
    for (let i = 0; i < route.markers.length - 1; i++) {
      dist += haversineDistance(
        route.markers[i].lat,
        route.markers[i].lng,
        route.markers[i + 1].lat,
        route.markers[i + 1].lng
      );
    }

    // Walking speed ~4.5 km/h + 15 min per stop
    const walkingMinutes = (dist / 4.5) * 60;
    const explorationMinutes = (route.markers.length - 1) * 15;
    const totalMinutes = Math.round(walkingMinutes + explorationMinutes);

    let durationText = "";
    if (totalMinutes < 60) {
      durationText = `~${totalMinutes} dk`;
    } else {
      const hours = Math.floor(totalMinutes / 60);
      const mins = totalMinutes % 60;
      durationText = mins > 0 ? `~${hours} sa ${mins} dk` : `~${hours} saat`;
    }

    return { totalDistance: dist, estimatedDurationText: durationText };
  }, [route]);

  const polylinePositions = useMemo(() => {
    if (!route || !route.markers) return [];
    return route.markers.map((m) => [m.lat, m.lng] as [number, number]);
  }, [route]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("tr-TR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const openGoogleMapsDirections = useCallback(() => {
    if (!route || route.markers.length === 0) return;

    const origin = `${route.markers[0].lat},${route.markers[0].lng}`;
    const destination = `${route.markers[route.markers.length - 1].lat},${
      route.markers[route.markers.length - 1].lng
    }`;

    const waypoints = route.markers
      .slice(1, -1)
      .map((marker) => `${marker.lat},${marker.lng}`)
      .join("|");

    let googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}`;
    if (waypoints) {
      googleMapsUrl += `&waypoints=${waypoints}`;
    }

    window.open(googleMapsUrl, "_blank");
  }, [route]);

  const copyRouteCoordinates = useCallback(() => {
    if (!route || route.markers.length === 0) return;

    const text = route.markers
      .map(
        (m, idx) =>
          `${idx + 1}. ${m.title} (${categoryLabels[m.category] || m.category})\nKonum: ${m.lat.toFixed(6)}, ${m.lng.toFixed(6)}`
      )
      .join("\n\n");

    const fullText = `📍 ${route.title}\n\n${text}\n\n🔗 Edebi Haritam Üzerinden İncele:\n${window.location.href}`;

    navigator.clipboard.writeText(fullText).then(() => {
      setIsCopied(true);
      toast({
        title: "✅ Koordinatlar Kopyalandı",
        description: "Rota ve durak bilgileri panoya kopyalandı.",
      });
      setTimeout(() => setIsCopied(false), 2500);
    });
  }, [route, toast]);

  const handleShare = useCallback(() => {
    if (navigator.share && route) {
      navigator
        .share({
          title: route.title,
          text: `Edebi Haritam'da "${route.title}" rotasını keşfet!`,
          url: window.location.href,
        })
        .catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href).then(() => {
        toast({
          title: "🔗 Bağlantı Kopyalandı",
          description: "Rota bağlantısı panoya kopyalandı.",
        });
      });
    }
  }, [route, toast]);

  // SKELETON LOADING STATE
  if (loading) {
    return (
      <div className="min-h-screen pb-24 pt-4">
        <div className="mx-auto max-w-[98.6rem] px-5 sm:px-10">
          <div className="mb-6 h-12 w-full animate-pulse rounded-2xl bg-black/5 dark:bg-white/5" />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            {/* Left Skeleton */}
            <div className="lg:col-span-5 flex flex-col gap-5">
              <div className="h-64 rounded-3xl border-2 border-black/5 bg-black/5 dark:border-white/5 dark:bg-white/5 p-6 animate-pulse" />
              <div className="h-96 rounded-3xl border-2 border-black/5 bg-black/5 dark:border-white/5 dark:bg-white/5 p-6 animate-pulse" />
            </div>
            {/* Right Skeleton */}
            <div className="lg:col-span-7">
              <div className="h-[600px] rounded-3xl border-2 border-black/5 bg-black/5 dark:border-white/5 dark:bg-white/5 animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ERROR STATE
  if (error || !route) {
    return (
      <div className="min-h-screen pb-24 pt-12">
        <div className="mx-auto max-w-lg px-4 text-center">
          <div className="rounded-3xl border-2 border-red-500/20 bg-red-500/10 p-8 text-neutral-900 dark:text-white">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/20 text-red-500 mb-4">
              <AlertCircle size={28} />
            </div>
            <h2 className="text-lg font-bold mb-2">Rota Bulunamadı</h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-6 leading-relaxed">
              {error || "Aradığınız edebi rota silinmiş veya mevcut değil."}
            </p>
            <button
              onClick={() => router.push("/harita/rotalar")}
              className="inline-flex items-center gap-2 rounded-2xl bg-neutral-900 px-6 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
            >
              Rotalara Geri Dön
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24 pt-4">
      <div className="mx-auto max-w-[98.6rem] px-5 sm:px-10">
        {/* Navigation Breadcrumb Bar */}
        <PageBreadcrumb
          backHref="/harita/rotalar"
          backTitle="Rotalara Dön"
          className="mb-6 w-full"
          items={[
            { label: "Harita", href: "/harita" },
            { label: "Rotalar", href: "/harita/rotalar" },
            { label: route.title, isCurrent: true },
          ]}
          actions={
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-100 px-3.5 py-2 text-xs font-bold shadow-sm transition-all active:scale-95 border-0"
                title="Rotayı Paylaş"
              >
                <Share2 size={13} className="stroke-[2.5]" />
                <span className="hidden sm:inline">Paylaş</span>
              </button>

              <button
                type="button"
                onClick={openGoogleMapsDirections}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-blue-500/20 transition-all hover:bg-blue-700 active:scale-95"
              >
                <Navigation size={13} />
                <span>Yol Tarifi</span>
              </button>
            </div>
          }
        />

        {/* 2-COLUMN EXPLORER STUDIO: Left (Details & Stops) | Right (Interactive Route Map) */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* LEFT PANEL: 5 Columns on Large Screens */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            {/* Card 1: Route Overview Card */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="rounded-3xl border-2 border-black/5 bg-black/5 p-5 dark:border-white/5 dark:bg-white/5 sm:p-6 shadow-sm"
            >
              {/* Creator & Stats Header */}
              <div className="flex items-center justify-between gap-3 mb-4 pb-4 border-b border-black/5 dark:border-white/5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400 font-black text-xs overflow-hidden">
                    {route.user.image ? (
                      <Image
                        src={route.user.image}
                        alt={route.user.name || "Kullanıcı"}
                        width={36}
                        height={36}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      route.user.name?.charAt(0).toUpperCase() || "E"
                    )}
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-neutral-900 dark:text-white truncate">
                      {route.user.name || "Anonim Yazar"}
                    </h4>
                    <div className="flex items-center gap-2 text-[10px] text-neutral-400">
                      <span className="flex items-center gap-1">
                        <Calendar size={11} />
                        {formatDate(route.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 rounded-xl bg-white/60 dark:bg-black/40 px-2.5 py-1 text-[11px] font-bold text-neutral-600 dark:text-neutral-300 border border-black/5 dark:border-white/5">
                  <Eye size={12} className="text-neutral-400" />
                  <span>{route.views}</span>
                </div>
              </div>

              {/* Title & Description */}
              <div className="space-y-2 mb-5">
                <h1 className="text-lg sm:text-xl font-black text-neutral-900 dark:text-white leading-tight">
                  {route.title}
                </h1>
                {route.description ? (
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    {route.description}
                  </p>
                ) : (
                  <p className="text-xs italic text-neutral-400">
                    Bu rota için henüz bir açıklama eklenmemiş.
                  </p>
                )}
              </div>

              {/* Metrics Summary Strip */}
              <div className="grid grid-cols-3 gap-2 rounded-2xl border-2 border-black/5 bg-white/60 p-3 dark:border-white/5 dark:bg-black/30 text-center">
                <div>
                  <div className="text-sm font-black text-neutral-900 dark:text-white">
                    {route.markers.length}
                  </div>
                  <div className="text-[10px] font-bold text-neutral-500">Durak</div>
                </div>
                <div className="border-x border-black/5 dark:border-white/5">
                  <div className="text-sm font-black text-neutral-900 dark:text-white">
                    {route.markers.length > 1 ? `~${totalDistance.toFixed(1)} km` : "--"}
                  </div>
                  <div className="text-[10px] font-bold text-neutral-500">Mesafe</div>
                </div>
                <div>
                  <div className="text-sm font-black text-neutral-900 dark:text-white">
                    {estimatedDurationText}
                  </div>
                  <div className="text-[10px] font-bold text-neutral-500">Tahmini Süre</div>
                </div>
              </div>
            </motion.div>

            {/* Card 2: Interactive Stops Timeline */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.08 }}
              className="rounded-3xl border-2 border-black/5 bg-black/5 p-5 dark:border-white/5 dark:bg-white/5 sm:p-6 shadow-sm"
            >
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-bold text-neutral-900 dark:text-white">
                    <RouteIcon size={16} className="text-blue-500" />
                    Güzergah Durakları ({route.markers.length})
                  </h3>
                  <p className="text-[11px] text-neutral-500 mt-0.5">
                    Haritada odaklamak için durağın üzerine tıklayın.
                  </p>
                </div>
                {activeMarker && (
                  <button
                    type="button"
                    onClick={() => setActiveMarker(null)}
                    className="text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Tümünü Göster
                  </button>
                )}
              </div>

              {/* Stepper Timeline List - Continuous vertical track with perfectly centered numbered nodes */}
              <ScrollArea className="h-[380px] pr-2">
                <div className="relative pl-10 pr-1 flex flex-col gap-3.5">
                  {/* Continuous Vertical Track Line */}
                  {route.markers.length > 1 && (
                    <div className="absolute left-[13px] top-4 bottom-4 w-0.5 bg-neutral-200 dark:bg-neutral-800" />
                  )}

                  {route.markers.map((marker, index) => {
                    const isSelected = activeMarker?.id === marker.id;
                    const badgeClass =
                      categoryBadgeStyles[marker.category] ||
                      "bg-black/5 text-neutral-600 dark:bg-white/10 dark:text-neutral-300";

                    return (
                      <motion.div
                        key={marker.id}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.2, delay: Math.min(index * 0.03, 0.3) }}
                        onClick={() => setActiveMarker(marker)}
                        className="relative group cursor-pointer"
                      >
                        {/* Numbered Node Circle - Centered on the track line */}
                        <div
                          className={`absolute left-[-40px] top-3.5 z-10 flex h-7 w-7 items-center justify-center rounded-full text-xs font-black transition-all ${
                            isSelected
                              ? "bg-blue-600 text-white shadow-md shadow-blue-500/40 ring-4 ring-blue-500/20 scale-110"
                              : "bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 border-2 border-neutral-300 dark:border-neutral-700 group-hover:border-blue-500 group-hover:text-blue-600 shadow-sm"
                          }`}
                        >
                          {index + 1}
                        </div>

                        {/* Card Body */}
                        <div
                          className={`flex flex-col gap-2 rounded-2xl border-2 p-3.5 transition-all ${
                            isSelected
                              ? "border-blue-500 bg-blue-500/10 shadow-sm dark:bg-blue-500/15"
                              : "border-black/5 bg-white/60 hover:border-black/15 hover:bg-white dark:border-white/5 dark:bg-black/40 dark:hover:border-white/15 dark:hover:bg-black/60"
                          }`}
                        >
                          {/* Top: Category & Coordinates */}
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${badgeClass}`}
                            >
                              {categoryLabels[marker.category] || marker.category}
                            </span>
                            <span className="text-[10px] font-mono text-neutral-400">
                              {marker.lat.toFixed(4)}, {marker.lng.toFixed(4)}
                            </span>
                          </div>

                          {/* Title & Description */}
                          <div>
                            <h4 className="text-xs font-bold text-neutral-900 dark:text-white leading-snug group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                              {marker.title}
                            </h4>
                            {marker.description && (
                              <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400 line-clamp-2 leading-relaxed">
                                {marker.description}
                              </p>
                            )}
                          </div>

                          {/* Footer Action */}
                          <div className="flex items-center justify-between pt-1 border-t border-black/5 dark:border-white/5 text-[10px]">
                            <span className="font-semibold text-neutral-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors flex items-center gap-1">
                              Haritada Odakla <ChevronRight size={11} />
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                window.open(
                                  `https://www.google.com/maps/search/?api=1&query=${marker.lat},${marker.lng}`,
                                  "_blank"
                                );
                              }}
                              className="text-neutral-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors flex items-center gap-1 font-semibold"
                              title="Google Maps'te Aç"
                            >
                              <span>Harita</span>
                              <ExternalLink size={10} />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </ScrollArea>
            </motion.div>
          </div>

          {/* RIGHT PANEL: 7 Columns - Sticky Interactive Map Studio */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.12 }}
            className="lg:col-span-7"
          >
            <div className="sticky top-20 overflow-hidden rounded-3xl border-2 border-black/5 bg-black/5 dark:border-white/5 dark:bg-white/5 shadow-sm">
              {/* Map Header Toolbar */}
              <div className="flex items-center justify-between p-4 sm:p-5 border-b border-black/5 dark:border-white/5 bg-white/40 dark:bg-black/20 backdrop-blur-md">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400">
                    <Compass size={16} />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-neutral-900 dark:text-white">
                      İnteraktif Rota Haritası
                    </h3>
                    <p className="text-[10px] text-neutral-500">
                      {route.markers.length} Duraklı Güzergah
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {activeMarker && (
                    <button
                      type="button"
                      onClick={() => setActiveMarker(null)}
                      className="rounded-xl border-2 border-blue-500 bg-blue-500/10 px-3 py-1.5 text-xs font-bold text-blue-600 dark:text-blue-400 transition-all hover:bg-blue-500/20 active:scale-95"
                    >
                      Tüm Rotayı Göster
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={openGoogleMapsDirections}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-neutral-900 px-3 py-1.5 text-xs font-bold text-white transition-all hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200 active:scale-95"
                  >
                    <Navigation size={12} />
                    <span className="hidden sm:inline">Navigasyon</span>
                  </button>
                </div>
              </div>

              {/* Map Canvas */}
              <div className="relative h-[540px] sm:h-[600px] w-full">
                {isMounted && (
                  <MapContainer
                    center={[
                      route.markers[0]?.lat || 41.015,
                      route.markers[0]?.lng || 28.979,
                    ]}
                    zoom={12}
                    style={{ height: "100%", width: "100%" }}
                    className="z-0"
                  >
                    <TileLayer
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />

                    <MapController
                      markers={route.markers}
                      activeMarker={activeMarker}
                    />

                    {/* Route Markers */}
                    {route.markers.map((marker, index) => {
                      const isSelected = activeMarker?.id === marker.id;

                      const customMarkerIcon = L.divIcon({
                        className: "custom-route-marker",
                        html: `<div style="background-color:${
                          isSelected ? "#1D4ED8" : "#2563EB"
                        }; color:white; border-radius:50%; width:${
                          isSelected ? "34px" : "28px"
                        }; height:${
                          isSelected ? "34px" : "28px"
                        }; display:flex; align-items:center; justify-content:center; font-weight:bold; border:${
                          isSelected ? "3px" : "2.5px"
                        } solid white; box-shadow:${
                          isSelected
                            ? "0 0 0 4px rgba(37,99,235,0.4), 0 6px 16px rgba(37,99,235,0.6)"
                            : "0 4px 12px rgba(37,99,235,0.4)"
                        }; font-size:${isSelected ? "13px" : "11px"}; transition:all 0.2s ease;">${
                          index + 1
                        }</div>`,
                        iconSize: isSelected ? [34, 34] : [28, 28],
                        iconAnchor: isSelected ? [17, 17] : [14, 14],
                      });

                      return (
                        <Marker
                          key={marker.id}
                          position={[marker.lat, marker.lng]}
                          icon={customMarkerIcon}
                          eventHandlers={{
                            click: () => setActiveMarker(marker),
                          }}
                        >
                          <Popup closeButton={false} offset={[0, -10]}>
                            <div className="p-3.5 flex flex-col gap-2.5 min-w-[220px] max-w-[260px] text-neutral-900 dark:text-white">
                              {/* Top Category Badge & Order status */}
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                    categoryBadgeStyles[marker.category] ||
                                    "bg-black/5 text-neutral-600"
                                  }`}
                                >
                                  {categoryLabels[marker.category] ||
                                    marker.category}
                                </span>
                                <span className="flex items-center gap-1 rounded-md bg-blue-600 px-1.5 py-0.5 text-[10px] font-black text-white shadow-sm shadow-blue-500/20">
                                  Durak #{index + 1}
                                </span>
                              </div>

                              {/* Title & Description */}
                              <div>
                                <h4 className="text-xs font-bold text-neutral-900 dark:text-white leading-snug">
                                  {marker.title}
                                </h4>
                                {marker.description && (
                                  <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400 line-clamp-3 leading-relaxed">
                                    {marker.description}
                                  </p>
                                )}
                              </div>

                              {/* Action Button */}
                              <button
                                type="button"
                                onClick={() => {
                                  window.open(
                                    `https://www.google.com/maps/search/?api=1&query=${marker.lat},${marker.lng}`,
                                    "_blank"
                                  );
                                }}
                                className="mt-1 flex items-center justify-center gap-1.5 w-full py-1.5 text-xs font-bold rounded-xl bg-blue-600 text-white hover:bg-blue-700 shadow-sm shadow-blue-500/20 transition-all active:scale-95"
                              >
                                <Navigation size={12} />
                                <span>Google Maps'te Aç</span>
                              </button>
                            </div>
                          </Popup>
                        </Marker>
                      );
                    })}

                    {/* Connecting Polyline */}
                    {route.markers.length > 1 && (
                      <Polyline
                        positions={polylinePositions as [number, number][]}
                        color="#2563EB"
                        weight={4}
                        opacity={0.85}
                        dashArray="8, 6"
                      />
                    )}
                  </MapContainer>
                )}

                {/* Floating Map Helper Badges */}
                <div className="absolute bottom-3 left-3 z-[1000] rounded-xl bg-white/90 dark:bg-neutral-900/90 backdrop-blur-md px-3 py-1.5 text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 shadow-lg border border-black/5 dark:border-white/10 pointer-events-none">
                  💡 Duraklara tıklayarak detayları inceleyin.
                </div>

                <div className="absolute bottom-3 right-3 z-[1000] rounded-xl bg-white/90 dark:bg-neutral-900/90 backdrop-blur-md px-3 py-1.5 text-[11px] font-bold text-neutral-700 dark:text-neutral-300 shadow-lg border border-black/5 dark:border-white/10 pointer-events-none">
                  {route.markers.length} Durak
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}