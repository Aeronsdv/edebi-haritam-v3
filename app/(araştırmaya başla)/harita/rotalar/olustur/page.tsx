"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { MarkerCategory } from "@prisma/client";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/components/ui/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Search,
  Filter,
  MapPin,
  GripVertical,
  LayoutList,
  Map as MapIcon,
  Sparkles,
  Trash2,
  Plus,
  Check,
  Compass,
  Route as RouteIcon,
  X,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import SmartRouteModal from "@/components/maps/SmartRouteModal";
import PageBreadcrumb from "@/components/ui/PageBreadcrumb";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

interface MarkerData {
  id: string;
  title: string;
  description: string;
  lat: number;
  lng: number;
  category: MarkerCategory;
  image?: string;
}

interface RouteFormData {
  title: string;
  description: string;
  markerIds: string[];
}

// Category icons & labels
const categoryIcons = {
  [MarkerCategory.LIVING_PLACE]: L.icon({
    iconUrl: "/icons/home.svg",
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  }),
  [MarkerCategory.BURIAL_PLACE]: L.icon({
    iconUrl: "/icons/tombstone.svg",
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  }),
  [MarkerCategory.WORKING_PLACE]: L.icon({
    iconUrl: "/icons/briefcase.svg",
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  }),
  [MarkerCategory.EDUCATION_RECEIVED]: L.icon({
    iconUrl: "/icons/student.svg",
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  }),
  [MarkerCategory.EDUCATION_GIVEN]: L.icon({
    iconUrl: "/icons/teacher.svg",
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  }),
};

const categoryLabels: Record<MarkerCategory, string> = {
  [MarkerCategory.LIVING_PLACE]: "Yaşadığı Yerler",
  [MarkerCategory.BURIAL_PLACE]: "Mezar Yerleri",
  [MarkerCategory.WORKING_PLACE]: "Çalıştığı Yerler",
  [MarkerCategory.EDUCATION_RECEIVED]: "Eğitim Aldığı Yerler",
  [MarkerCategory.EDUCATION_GIVEN]: "Eğitim Verdiği Yerler",
};

const categoryColors: Record<MarkerCategory, { bg: string; text: string; badge: string }> = {
  [MarkerCategory.LIVING_PLACE]: {
    bg: "bg-emerald-500",
    text: "text-emerald-600 dark:text-emerald-400",
    badge: "bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400",
  },
  [MarkerCategory.BURIAL_PLACE]: {
    bg: "bg-slate-500",
    text: "text-slate-600 dark:text-slate-400",
    badge: "bg-slate-500/10 text-slate-600 dark:bg-slate-500/20 dark:text-slate-400",
  },
  [MarkerCategory.WORKING_PLACE]: {
    bg: "bg-blue-500",
    text: "text-blue-600 dark:text-blue-400",
    badge: "bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400",
  },
  [MarkerCategory.EDUCATION_RECEIVED]: {
    bg: "bg-purple-500",
    text: "text-purple-600 dark:text-purple-400",
    badge: "bg-purple-500/10 text-purple-600 dark:bg-purple-500/20 dark:text-purple-400",
  },
  [MarkerCategory.EDUCATION_GIVEN]: {
    bg: "bg-amber-500",
    text: "text-amber-600 dark:text-amber-400",
    badge: "bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400",
  },
};

// Sortable Item Component with DnD
interface SortableItemProps {
  marker: MarkerData;
  index: number;
  onRemove: (markerId: string) => void;
}

function SortableItem({ marker, index, onRemove }: SortableItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: marker.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const catStyle = categoryColors[marker.category] || {
    badge: "bg-black/5 dark:bg-white/10 text-neutral-600 dark:text-neutral-300",
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group flex items-center justify-between gap-3 rounded-2xl border-2 border-black/5 bg-black/5 p-3 transition-all dark:border-white/5 dark:bg-white/5 hover:border-black/10 dark:hover:border-white/10 ${
        isDragging ? "z-50 shadow-xl ring-2 ring-blue-500" : ""
      }`}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        {/* Drag Handle */}
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors"
          title="Sıralamak için sürükleyin"
        >
          <GripVertical size={16} />
        </button>

        {/* Index Badge */}
        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-xl bg-blue-600 font-bold text-white text-xs shadow-sm">
          {index + 1}
        </div>

        {/* Info */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h5 className="text-xs font-bold text-neutral-900 dark:text-white truncate">
              {marker.title}
            </h5>
            <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[9px] font-bold ${catStyle.badge}`}>
              {categoryLabels[marker.category]}
            </span>
          </div>
          {marker.description && (
            <p className="text-[11px] text-neutral-500 line-clamp-1 mt-0.5">
              {marker.description}
            </p>
          )}
        </div>
      </div>

      {/* Remove Button */}
      <button
        type="button"
        onClick={() => onRemove(marker.id)}
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-neutral-400 transition-all hover:bg-red-500/10 hover:text-red-600 active:scale-95"
        title="Rotadan Çıkar"
      >
        <Trash2 size={13} />
      </button>
    </div>
  );
}

// Auto map bounds helper
function MapBounds({ markers }: { markers: MarkerData[] }) {
  const map = useMap();

  useEffect(() => {
    if (markers && markers.length > 0) {
      const bounds = L.latLngBounds(markers.map((m) => [m.lat, m.lng]));
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    }
  }, [markers, map]);

  return null;
}

export default function CreateRoutePage() {
  const router = useRouter();
  const { toast } = useToast();
  const [markers, setMarkers] = useState<MarkerData[]>([]);
  const [selectedMarkers, setSelectedMarkers] = useState<MarkerData[]>([]);
  const [formData, setFormData] = useState<RouteFormData>({
    title: "",
    description: "",
    markerIds: [],
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<MarkerCategory[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<"map" | "list">("map");
  const [isSmartRouteModalOpen, setIsSmartRouteModalOpen] = useState(false);

  // DnD Sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Filtered markers
  const filteredMarkers = useMemo(() => {
    return markers.filter((marker) => {
      const matchesSearch =
        marker.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        marker.description.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCategory =
        selectedCategories.length === 0 ||
        selectedCategories.includes(marker.category);

      return matchesSearch && matchesCategory;
    });
  }, [markers, searchQuery, selectedCategories]);

  // Fetch markers on mount
  useEffect(() => {
    const fetchMarkers = async () => {
      try {
        setIsLoading(true);
        const response = await fetch("/api/markers");
        const data = await response.json();
        setMarkers(data);

        // Check if there is an AI suggested route in sessionStorage
        const savedAiRoute = sessionStorage.getItem("ai_suggested_route");
        if (savedAiRoute) {
          try {
            const parsed = JSON.parse(savedAiRoute);
            if (parsed.title) {
              setFormData({
                title: parsed.title.slice(0, 30),
                description: parsed.description || "",
                markerIds: parsed.markerIds || [],
              });
              const matched = (parsed.markerIds || [])
                .map((id: string) => data.find((m: MarkerData) => m.id === id))
                .filter(Boolean) as MarkerData[];
              setSelectedMarkers(matched);
              toast({
                title: "✨ AI Rota Önerisi Yüklendi",
                description: `"${parsed.title}" rotası ${matched.length} durakla forma başarıyla aktarıldı.`,
              });
            }
          } catch (err) {
            console.error("Failed to parse AI route from sessionStorage:", err);
          } finally {
            sessionStorage.removeItem("ai_suggested_route");
          }
        }
      } catch (error) {
        console.error("İşaretçiler çekilirken hata oluştu:", error);
        toast({
          title: "Hata",
          description: "İşaretçiler yüklenirken bir hata oluştu.",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchMarkers();
  }, [toast]);

  const toggleCategoryFilter = (category: MarkerCategory) => {
    setSelectedCategories((prev) =>
      prev.includes(category)
        ? prev.filter((c) => c !== category)
        : [...prev, category]
    );
  };

  const clearAllFilters = () => {
    setSearchQuery("");
    setSelectedCategories([]);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (active.id !== over?.id) {
      setSelectedMarkers((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over?.id);

        const reorderedItems = arrayMove(items, oldIndex, newIndex);

        setFormData((prev) => ({
          ...prev,
          markerIds: reorderedItems.map((item) => item.id),
        }));

        return reorderedItems;
      });
    }
  };

  const removeMarkerFromRoute = (markerId: string) => {
    setSelectedMarkers((prev) => prev.filter((m) => m.id !== markerId));
    setFormData((prev) => ({
      ...prev,
      markerIds: prev.markerIds.filter((id) => id !== markerId),
    }));
  };

  const toggleMarkerSelection = (marker: MarkerData) => {
    if (selectedMarkers.some((m) => m.id === marker.id)) {
      setSelectedMarkers((prev) => prev.filter((m) => m.id !== marker.id));
      setFormData((prev) => ({
        ...prev,
        markerIds: prev.markerIds.filter((id) => id !== marker.id),
      }));
    } else {
      setSelectedMarkers((prev) => [...prev, marker]);
      setFormData((prev) => ({
        ...prev,
        markerIds: [...prev.markerIds, marker.id],
      }));
    }
  };

  // Distance calculation
  const totalDistance = useMemo(() => {
    if (selectedMarkers.length < 2) return 0;
    let distance = 0;
    for (let i = 0; i < selectedMarkers.length - 1; i++) {
      const m1 = selectedMarkers[i];
      const m2 = selectedMarkers[i + 1];
      const R = 6371; // km
      const dLat = ((m2.lat - m1.lat) * Math.PI) / 180;
      const dLng = ((m2.lng - m1.lng) * Math.PI) / 180;
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((m1.lat * Math.PI) / 180) *
          Math.cos((m2.lat * Math.PI) / 180) *
          Math.sin(dLng / 2) *
          Math.sin(dLng / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      distance += R * c;
    }
    return distance;
  }, [selectedMarkers]);

  // Duration text
  const estimatedDurationText = useMemo(() => {
    if (selectedMarkers.length < 2) return "--";
    const totalMinutes = Math.ceil(totalDistance * 3); // ~3 min per km avg
    const hours = Math.floor(totalMinutes / 60);
    const remainingMinutes = totalMinutes % 60;
    if (hours > 0) {
      return `~${hours} sa ${remainingMinutes > 0 ? `${remainingMinutes} dk` : ""}`;
    }
    return `~${totalMinutes} dk`;
  }, [selectedMarkers.length, totalDistance]);

  const polylinePositions = useMemo(() => {
    return selectedMarkers.map((m) => [m.lat, m.lng]);
  }, [selectedMarkers]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedMarkers.length < 2) {
      toast({
        title: "Yetersiz durak",
        description: "Lütfen rotanızı oluşturmak için en az 2 durak seçin.",
        variant: "destructive",
      });
      return;
    }

    if (!formData.title.trim()) {
      toast({
        title: "Başlık gerekli",
        description: "Lütfen rotanız için bir başlık girin.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/routes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        toast({
          title: "🎉 Rota başarıyla oluşturuldu!",
          description: `"${formData.title}" rotası ${selectedMarkers.length} durakla kaydedildi.`,
        });
        router.push("/harita/rotalar");
      } else {
        const error = await response.json();
        toast({
          title: "Rota oluşturulurken hata oluştu",
          description: error.message || "Beklenmeyen bir hata oluştu.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Rota oluşturulurken hata oluştu:", error);
      toast({
        title: "Bağlantı hatası",
        description: "Rota oluşturulurken bir hata oluştu. Lütfen tekrar deneyin.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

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
            { label: "Rota Oluştur", isCurrent: true },
          ]}
          actions={
            <button
              type="button"
              onClick={() => setIsSmartRouteModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-blue-500/20 transition-all hover:from-blue-700 hover:to-indigo-700 active:scale-95"
            >
              <Sparkles size={14} />
              <span>AI Rota Önerisi Al</span>
            </button>
          }
        />

        {/* STUDIO LAYOUT: Left (Controls & Stops) | Right (Interactive Map/List Canvas) */}
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* LEFT PANEL: 5 Columns on Large Screens */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            {/* Card 1: Route Info */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="rounded-3xl border-2 border-black/5 bg-black/5 p-5 dark:border-white/5 dark:bg-white/5 sm:p-6 shadow-sm"
            >
              <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-neutral-900 dark:text-white">
                <Compass size={16} className="text-blue-500" />
                Rota Bilgileri
              </h3>

              <div className="space-y-4">
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="title" className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                      Rota Başlığı <span className="text-red-500">*</span>
                    </label>
                    <span className="text-[10px] font-semibold text-neutral-400">
                      {formData.title.length}/30
                    </span>
                  </div>
                  <input
                    id="title"
                    type="text"
                    required
                    maxLength={30}
                    value={formData.title}
                    onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder="Örn: Ahmet Hamdi Tanpınar Huzur Rotası"
                    className="rounded-2xl border-2 border-black/5 bg-black/5 px-4 py-2.5 text-xs font-semibold outline-none transition-colors focus:border-blue-500/50 dark:border-white/5 dark:bg-white/5"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="description" className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                      Açıklama
                    </label>
                    <span className="text-[10px] font-semibold text-neutral-400">
                      {formData.description.length}/300
                    </span>
                  </div>
                  <textarea
                    id="description"
                    rows={3}
                    maxLength={300}
                    value={formData.description}
                    onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                    placeholder="Bu edebi gezi rotasının teması ve hikayesi hakkında kısa bilgi..."
                    className="resize-none rounded-2xl border-2 border-black/5 bg-black/5 px-4 py-2.5 text-xs leading-relaxed outline-none transition-colors focus:border-blue-500/50 dark:border-white/5 dark:bg-white/5"
                  />
                </div>
              </div>

              {/* Live Route Metrics Summary Bar - Clean white/neutral values */}
              <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl border-2 border-black/5 bg-white/60 p-3 dark:border-white/5 dark:bg-black/30 text-center">
                <div>
                  <div className="text-sm font-black text-neutral-900 dark:text-white">
                    {selectedMarkers.length}
                  </div>
                  <div className="text-[10px] font-bold text-neutral-500">Durak</div>
                </div>
                <div className="border-x border-black/5 dark:border-white/5">
                  <div className="text-sm font-black text-neutral-900 dark:text-white">
                    {selectedMarkers.length > 1 ? `~${totalDistance.toFixed(1)} km` : "--"}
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

            {/* Card 2: Selected Stops DnD List */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.08 }}
              className="rounded-3xl border-2 border-black/5 bg-black/5 p-5 dark:border-white/5 dark:bg-white/5 sm:p-6 flex flex-col shadow-sm"
            >
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-bold text-neutral-900 dark:text-white">
                    <RouteIcon size={16} className="text-blue-500" />
                    Seçilen Duraklar ({selectedMarkers.length})
                  </h3>
                  <p className="text-[11px] text-neutral-500 mt-0.5">
                    {selectedMarkers.length > 1
                      ? "Durakların sırasını değiştirmek için sürükleyin."
                      : "Haritadan veya sağdaki listeden durak seçin."}
                  </p>
                </div>
                {selectedMarkers.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMarkers([]);
                      setFormData((prev) => ({ ...prev, markerIds: [] }));
                    }}
                    className="text-[11px] font-bold text-neutral-400 hover:text-red-500 transition-colors"
                  >
                    Tümünü Temizle
                  </button>
                )}
              </div>

              {/* Stops List */}
              <ScrollArea className="h-[280px] pr-2">
                {selectedMarkers.length > 0 ? (
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                  >
                    <SortableContext
                      items={selectedMarkers.map((m) => m.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      <div className="flex flex-col gap-2">
                        {selectedMarkers.map((marker, index) => (
                          <SortableItem
                            key={marker.id}
                            marker={marker}
                            index={index}
                            onRemove={removeMarkerFromRoute}
                          />
                        ))}
                      </div>
                    </SortableContext>
                  </DndContext>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400 mb-2">
                      <MapPin size={22} />
                    </div>
                    <h5 className="text-xs font-bold text-neutral-800 dark:text-neutral-200">
                      Henüz durak eklenmedi
                    </h5>
                    <p className="mt-1 text-[11px] text-neutral-400 max-w-[220px]">
                      Sağdaki harita veya listeden durakların üzerine tıklayarak ekleyin.
                    </p>
                  </div>
                )}
              </ScrollArea>

              {/* Actions & Status Bar */}
              <div className="mt-5 border-t border-black/5 pt-4 dark:border-white/5">
                <div className="mb-3 flex items-center justify-between text-xs">
                  {selectedMarkers.length < 2 ? (
                    <span className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-semibold">
                      <AlertCircle size={14} />
                      En az 2 durak seçmelisiniz
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">
                      <CheckCircle2 size={14} />
                      Rota kaydedilmeye hazır
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => router.back()}
                    className="rounded-2xl bg-black/5 px-4 py-2.5 text-xs font-bold text-neutral-700 dark:bg-white/5 dark:text-neutral-300 hover:bg-black/10 dark:hover:bg-white/10 active:scale-95 transition-all"
                  >
                    İptal
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || selectedMarkers.length < 2 || !formData.title.trim()}
                    className="inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-blue-700 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Check size={14} />
                    )}
                    <span>Rotayı Kaydet ({selectedMarkers.length} Durak)</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>

          {/* RIGHT PANEL: 7 Columns - Interactive Map & Search Canvas */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.12 }}
            className="lg:col-span-7 flex flex-col gap-4"
          >
            <div className="relative overflow-hidden rounded-3xl border-2 border-black/5 bg-black/5 dark:border-white/5 dark:bg-white/5 shadow-sm">
              {/* Studio Floating Header / Toolbar */}
              <div className="p-4 sm:p-5 border-b border-black/5 dark:border-white/5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  {/* Search Bar */}
                  <div className="relative flex-1">
                    <Search
                      size={14}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400"
                    />
                    <input
                      type="text"
                      placeholder="Durak adı veya açıklama ile ara..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full rounded-2xl border-2 border-black/5 bg-white/60 dark:bg-black/40 py-2 pl-9 pr-3 text-xs font-semibold outline-none transition-colors focus:border-blue-500 dark:border-white/5"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>

                  {/* Filter & View Mode Toggles */}
                  <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowFilters(!showFilters)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-2 text-xs font-bold transition-all ${
                        showFilters || selectedCategories.length > 0
                          ? "border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400"
                          : "border-black/5 bg-white/60 text-neutral-700 hover:bg-white dark:border-white/5 dark:bg-black/40 dark:text-neutral-300 dark:hover:bg-black/60"
                      }`}
                    >
                      <Filter size={13} />
                      <span>Kategoriler</span>
                      {selectedCategories.length > 0 && (
                        <span className="rounded-full bg-blue-600 px-1.5 text-[9px] text-white">
                          {selectedCategories.length}
                        </span>
                      )}
                    </button>

                    {/* Map / List View Switcher - Always with text labels & justify between on mobile */}
                    <div className="flex items-center rounded-xl border-2 border-black/5 bg-white/60 p-0.5 dark:border-white/5 dark:bg-black/40">
                      <button
                        type="button"
                        onClick={() => setViewMode("map")}
                        className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                          viewMode === "map"
                            ? "bg-neutral-900 text-white shadow-sm dark:bg-white dark:text-neutral-900"
                            : "text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                        }`}
                        title="Harita Görünümü"
                      >
                        <MapIcon size={13} />
                        <span>Harita</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode("list")}
                        className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                          viewMode === "list"
                            ? "bg-neutral-900 text-white shadow-sm dark:bg-white dark:text-neutral-900"
                            : "text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                        }`}
                        title="Liste Görünümü"
                      >
                        <LayoutList size={13} />
                        <span>Liste</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Filter Pills */}
                {showFilters && (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5 pt-2 border-t border-black/5 dark:border-white/5">
                    {Object.values(MarkerCategory).map((cat) => {
                      const isSelected = selectedCategories.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => toggleCategoryFilter(cat)}
                          className={`rounded-xl px-2.5 py-1 text-[11px] font-bold transition-all ${
                            isSelected
                              ? "bg-blue-600 text-white shadow-sm"
                              : "bg-black/5 text-neutral-600 hover:bg-black/10 dark:bg-white/5 dark:text-neutral-400 dark:hover:bg-white/10"
                          }`}
                        >
                          {categoryLabels[cat]}
                        </button>
                      );
                    })}
                    {selectedCategories.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedCategories([])}
                        className="rounded-xl px-2 py-1 text-[10px] font-bold text-red-500 hover:bg-red-500/10 transition-colors"
                      >
                        Sıfırla
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* VIEW 1: Interactive Map Canvas */}
              {viewMode === "map" ? (
                <div className="relative h-[560px] sm:h-[620px] w-full">
                  {isLoading ? (
                    <div className="flex h-full w-full items-center justify-center bg-black/5 dark:bg-white/5">
                      <div className="flex flex-col items-center gap-2">
                        <Loader2 size={24} className="animate-spin text-blue-500" />
                        <span className="text-xs font-semibold text-neutral-400">Harita yükleniyor...</span>
                      </div>
                    </div>
                  ) : (
                    <>
                      <MapContainer
                        center={[41.015, 28.979]}
                        zoom={11}
                        style={{ height: "100%", width: "100%" }}
                        className="z-0"
                      >
                        <TileLayer
                          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />

                        <MapBounds
                          markers={
                            selectedMarkers.length > 0
                              ? selectedMarkers
                              : filteredMarkers.length > 0
                              ? filteredMarkers
                              : markers
                          }
                        />

                        {/* All filtered markers on map */}
                        {filteredMarkers.map((marker) => {
                          const isSelected = selectedMarkers.some((m) => m.id === marker.id);
                          const selectedIndex = selectedMarkers.findIndex((m) => m.id === marker.id);
                          const cat = categoryColors[marker.category] || {
                            badge: "bg-black/5 dark:bg-white/10 text-neutral-600 dark:text-neutral-300",
                          };

                          return (
                            <Marker
                              key={marker.id}
                              position={[marker.lat, marker.lng]}
                              icon={
                                isSelected
                                  ? L.divIcon({
                                      className: "custom-route-marker",
                                      html: `<div style="background-color:#2563EB; color:white; border-radius:50%; width:30px; height:30px; display:flex; align-items:center; justify-content:center; font-weight:bold; border:2.5px solid white; box-shadow:0 4px 14px rgba(37,99,235,0.45); font-size:12px">${
                                        selectedIndex + 1
                                      }</div>`,
                                      iconSize: [30, 30],
                                      iconAnchor: [15, 15],
                                    })
                                  : categoryIcons[marker.category]
                              }
                              eventHandlers={{
                                click: () => toggleMarkerSelection(marker),
                              }}
                            >
                              <Popup closeButton={false} offset={[0, -8]}>
                                <div className="p-3.5 flex flex-col gap-2.5 min-w-[220px] max-w-[260px] text-neutral-900 dark:text-white">
                                  {/* Top Category Badge & Order status */}
                                  <div className="flex items-center justify-between gap-2">
                                    <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${cat.badge}`}>
                                      {categoryLabels[marker.category]}
                                    </span>
                                    {isSelected ? (
                                      <span className="flex items-center gap-1 rounded-md bg-blue-600 px-1.5 py-0.5 text-[10px] font-black text-white shadow-sm shadow-blue-500/20">
                                        Durak #{selectedIndex + 1}
                                      </span>
                                    ) : (
                                      <span className="text-[10px] font-medium text-neutral-400">
                                        Rotada değil
                                      </span>
                                    )}
                                  </div>

                                  {/* Title & Description */}
                                  <div>
                                    <h4 className="text-xs font-bold text-neutral-900 dark:text-white leading-snug">
                                      {marker.title}
                                    </h4>
                                    {marker.description && (
                                      <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400 line-clamp-2 leading-relaxed">
                                        {marker.description}
                                      </p>
                                    )}
                                  </div>

                                  {/* Action Button */}
                                  <button
                                    type="button"
                                    onClick={() => toggleMarkerSelection(marker)}
                                    className={`mt-1 flex items-center justify-center gap-1.5 w-full py-1.5 text-xs font-bold rounded-xl transition-all active:scale-95 shadow-sm ${
                                      isSelected
                                        ? "bg-red-500/10 text-red-600 hover:bg-red-500/20 dark:bg-red-500/20 dark:text-red-400"
                                        : "bg-blue-600 text-white hover:bg-blue-700 shadow-blue-500/20"
                                    }`}
                                  >
                                    {isSelected ? (
                                      <>
                                        <Trash2 size={12} />
                                        <span>Rotadan Çıkar</span>
                                      </>
                                    ) : (
                                      <>
                                        <Plus size={12} />
                                        <span>Rotaya Ekle</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                              </Popup>
                            </Marker>
                          );
                        })}

                        {/* Dynamic Polyline */}
                        {selectedMarkers.length > 1 && (
                          <Polyline
                            positions={polylinePositions as [number, number][]}
                            color="#2563EB"
                            weight={4}
                            opacity={0.85}
                            dashArray="8, 6"
                          />
                        )}
                      </MapContainer>

                      {/* Map Bottom Info Pills */}
                      <div className="absolute bottom-3 left-3 z-[1000] rounded-xl bg-white/90 dark:bg-neutral-900/90 backdrop-blur-md px-3 py-1.5 text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 shadow-lg border border-black/5 dark:border-white/10 pointer-events-none">
                        💡 İşaretçilere tıklayarak anında rotaya ekleyin veya çıkarın.
                      </div>

                      <div className="absolute bottom-3 right-3 z-[1000] rounded-xl bg-white/90 dark:bg-neutral-900/90 backdrop-blur-md px-3 py-1.5 text-[11px] font-bold text-neutral-700 dark:text-neutral-300 shadow-lg border border-black/5 dark:border-white/10 pointer-events-none">
                        {filteredMarkers.length} Durak Gösteriliyor
                      </div>
                    </>
                  )}
                </div>
              ) : (
                /* VIEW 2: Marker Cards List */
                <ScrollArea className="h-[560px] sm:h-[620px] p-4">
                  {filteredMarkers.length > 0 ? (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {filteredMarkers.map((marker, index) => {
                        const isSelected = selectedMarkers.some((m) => m.id === marker.id);
                        const selectedIndex = selectedMarkers.findIndex((m) => m.id === marker.id);
                        const cat = categoryColors[marker.category] || {
                          badge: "bg-black/5 dark:bg-white/10 text-neutral-600",
                        };

                        return (
                          <motion.div
                            key={marker.id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.2, delay: Math.min(index * 0.02, 0.25) }}
                            whileHover={{ y: -2, scale: 1.01 }}
                            className={`flex flex-col justify-between rounded-2xl border-2 p-3.5 transition-all ${
                              isSelected
                                ? "border-blue-500 bg-blue-500/10 dark:bg-blue-500/15 shadow-sm"
                                : "border-black/5 bg-white/60 hover:border-black/10 dark:border-white/5 dark:bg-black/40 dark:hover:border-white/10"
                            }`}
                          >
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <div className="relative h-7 w-7 shrink-0">
                                    <Image
                                      src={categoryIcons[marker.category].options.iconUrl}
                                      alt={marker.category}
                                      fill
                                      className="object-contain"
                                    />
                                  </div>
                                  <span className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold ${cat.badge}`}>
                                    {categoryLabels[marker.category]}
                                  </span>
                                </div>

                                {isSelected && (
                                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-[10px] font-black text-white">
                                    {selectedIndex + 1}
                                  </span>
                                )}
                              </div>

                              <h4 className="mt-2 text-xs font-bold text-neutral-900 dark:text-white line-clamp-1">
                                {marker.title}
                              </h4>
                              {marker.description && (
                                <p className="mt-1 text-[11px] text-neutral-500 line-clamp-2 leading-relaxed">
                                  {marker.description}
                                </p>
                              )}
                            </div>

                            <div className="mt-3 flex items-center justify-between border-t border-black/5 pt-2 dark:border-white/5">
                              <span className="text-[10px] text-neutral-400 font-mono">
                                {marker.lat.toFixed(3)}, {marker.lng.toFixed(3)}
                              </span>
                              <button
                                type="button"
                                onClick={() => toggleMarkerSelection(marker)}
                                className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-bold transition-all active:scale-95 ${
                                  isSelected
                                    ? "bg-red-500/10 text-red-600 hover:bg-red-500/20"
                                    : "bg-blue-600 text-white hover:bg-blue-700"
                                }`}
                              >
                                {isSelected ? (
                                  <>
                                    <Trash2 size={11} />
                                    <span>Çıkar</span>
                                  </>
                                ) : (
                                  <>
                                    <Plus size={11} />
                                    <span>Ekle</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                      <div className="flex h-14 w-14 items-center justify-center rounded-3xl bg-black/5 dark:bg-white/5 text-neutral-400 mb-3">
                        <MapPin size={24} />
                      </div>
                      <h4 className="text-sm font-bold text-neutral-800 dark:text-neutral-200">
                        Durak bulunamadı
                      </h4>
                      <p className="mt-1 text-xs text-neutral-400 max-w-xs">
                        Arama veya filtre kriterlerinizi değiştirerek tekrar deneyin.
                      </p>
                      {(searchQuery || selectedCategories.length > 0) && (
                        <button
                          type="button"
                          onClick={clearAllFilters}
                          className="mt-3 text-xs font-bold text-blue-500 hover:underline"
                        >
                          Filtreleri Temizle
                        </button>
                      )}
                    </div>
                  )}
                </ScrollArea>
              )}
            </div>
          </motion.div>
        </form>
      </div>

      {/* AI Smart Route Modal */}
      <SmartRouteModal
        isOpen={isSmartRouteModalOpen}
        onClose={() => setIsSmartRouteModalOpen(false)}
        onPreviewOnMap={(routeData) => {
          setFormData({
            title: routeData.title.slice(0, 30),
            description: routeData.description || "",
            markerIds: routeData.markerIds || [],
          });
          const matched = (routeData.markerIds || [])
            .map((id: string) => markers.find((m: MarkerData) => m.id === id))
            .filter(Boolean) as MarkerData[];
          setSelectedMarkers(matched);
          toast({
            title: "✨ AI Rota Önerisi Yüklendi",
            description: `"${routeData.title}" rotası ${matched.length} durakla stüdyoya aktarıldı.`,
          });
        }}
      />
    </div>
  );
}