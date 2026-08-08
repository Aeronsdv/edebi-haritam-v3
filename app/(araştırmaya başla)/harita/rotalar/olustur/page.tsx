"use client";

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { MapContainer, TileLayer, Marker, Popup, Polyline, Tooltip, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { MarkerCategory } from '@prisma/client';
import Image from 'next/image';
import { useToast } from '@/components/ui/use-toast';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Search, Filter, MapPin, Users, GraduationCap, Briefcase, Home, Cross, GripVertical, LayoutList, Map as MapIcon, Sparkles } from 'lucide-react';
import SmartRouteModal from '@/components/maps/SmartRouteModal';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import {
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import posthog from "posthog-js";

interface Marker {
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

// Kategori simgelerini ve etiketlerini tanımlayalım
const categoryIcons = {
  [MarkerCategory.LIVING_PLACE]: L.icon({
    iconUrl: '/icons/home.svg',
    iconSize: [30, 30],
  }),
  [MarkerCategory.BURIAL_PLACE]: L.icon({
    iconUrl: '/icons/tombstone.svg',
    iconSize: [30, 30],
  }),
  [MarkerCategory.WORKING_PLACE]: L.icon({
    iconUrl: '/icons/briefcase.svg',
    iconSize: [30, 30],
  }),
  [MarkerCategory.EDUCATION_RECEIVED]: L.icon({
    iconUrl: '/icons/student.svg',
    iconSize: [30, 30],
  }),
  [MarkerCategory.EDUCATION_GIVEN]: L.icon({
    iconUrl: '/icons/teacher.svg',
    iconSize: [30, 30],
  }),
};

const categoryLabels = {
  [MarkerCategory.LIVING_PLACE]: 'Yaşadığı Yerler',
  [MarkerCategory.BURIAL_PLACE]: 'Mezar Yerleri',
  [MarkerCategory.WORKING_PLACE]: 'Çalıştığı Yerler',
  [MarkerCategory.EDUCATION_RECEIVED]: 'Eğitim Aldığı Yerler',
  [MarkerCategory.EDUCATION_GIVEN]: 'Eğitim Verdiği Yerler',
};

const categoryColors = {
  [MarkerCategory.LIVING_PLACE]: 'bg-green-500',
  [MarkerCategory.BURIAL_PLACE]: 'bg-gray-500',
  [MarkerCategory.WORKING_PLACE]: 'bg-blue-500',
  [MarkerCategory.EDUCATION_RECEIVED]: 'bg-purple-500',
  [MarkerCategory.EDUCATION_GIVEN]: 'bg-orange-500',
};

// Sortable Item Component
interface SortableItemProps {
  marker: Marker;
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
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-3 p-3 hover:dark:bg-white/10 hover:bg-black/10 ${
        isDragging ? 'z-50' : ''
      }`}
    >
      <div
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing dark:text-neutral-400 text-neutral-500 hover:dark:text-white hover:text-black transition-colors"
      >
        <GripVertical className="w-4 h-4" />
      </div>
      
      <div className="w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold">
        {index + 1}
      </div>
      
      <div className="w-8 h-8 relative">
        <Image
          src={categoryIcons[marker.category].options.iconUrl}
          alt={marker.category}
          className="w-full h-full"
          width={32}
          height={32}
        />
      </div>
      
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="font-medium dark:text-white truncate">{marker.title}</span>
          <span className={`text-xs px-2 py-1 dark:bg-white/5 bg-black/5 dark:text-neutral-400 text-neutral-500 rounded-md font-medium`}>
            {categoryLabels[marker.category]}
          </span>
        </div>
        <p className="text-xs dark:text-neutral-400 text-neutral-500 truncate">{marker.description}</p>
      </div>
      
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => onRemove(marker.id)}
        className="text-red-400 hover:text-red-300 hover:bg-red-500/20 p-1 h-auto"
      >
        <Cross className="w-4 h-4" />
      </Button>
    </div>
  );
}

export default function CreateRoutePage() {
  const router = useRouter();
  const { toast } = useToast();
  const [markers, setMarkers] = useState<Marker[]>([]);
  const [selectedMarkers, setSelectedMarkers] = useState<Marker[]>([]);
  const [formData, setFormData] = useState<RouteFormData>({
    title: '',
    description: '',
    markerIds: [],
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<MarkerCategory[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');

  // DnD Sensors
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Filtrelenmiş markerları hesapla
  const filteredMarkers = useMemo(() => {
    return markers.filter(marker => {
      const matchesSearch = 
        marker.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        marker.description.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesCategory = selectedCategories.length === 0 || 
        selectedCategories.includes(marker.category);
      
      return matchesSearch && matchesCategory;
    });
  }, [markers, searchQuery, selectedCategories]);

  const [isSmartRouteModalOpen, setIsSmartRouteModalOpen] = useState(false);

  useEffect(() => {
    // API'den işaretçileri çek
    const fetchMarkers = async () => {
      try {
        setIsLoading(true);
        const response = await fetch('/api/markers');
        const data = await response.json();
        setMarkers(data);

        // Check if there is an AI suggested route in sessionStorage
        const savedAiRoute = sessionStorage.getItem('ai_suggested_route');
        if (savedAiRoute) {
          try {
            const parsed = JSON.parse(savedAiRoute);
            if (parsed.title) {
              setFormData({
                title: parsed.title.slice(0, 30),
                description: parsed.description || '',
                markerIds: parsed.markerIds || [],
              });
              const matched = (parsed.markerIds || [])
                .map((id: string) => data.find((m: Marker) => m.id === id))
                .filter(Boolean) as Marker[];
              setSelectedMarkers(matched);
              toast({
                title: '✨ AI Rota Önerisi Yüklendi',
                description: `"${parsed.title}" rotası ${matched.length} durakla forma başarıyla aktarıldı.`,
              });
            }
          } catch (err) {
            console.error('Failed to parse AI route from sessionStorage:', err);
          } finally {
            sessionStorage.removeItem('ai_suggested_route');
          }
        }
      } catch (error) {
        console.error('İşaretçiler çekilirken hata oluştu:', error);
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
    setSelectedCategories(prev => 
      prev.includes(category) 
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  };

  const clearAllFilters = () => {
    setSearchQuery('');
    setSelectedCategories([]);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (active.id !== over?.id) {
      setSelectedMarkers((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over?.id);

        const reorderedItems = arrayMove(items, oldIndex, newIndex);
        
        // formData'yı da güncelle
        setFormData(prev => ({
          ...prev,
          markerIds: reorderedItems.map(item => item.id)
        }));
        
        return reorderedItems;
      });
    }
  };

  const removeMarkerFromRoute = (markerId: string) => {
    setSelectedMarkers(prev => prev.filter(m => m.id !== markerId));
    setFormData(prev => ({
      ...prev,
      markerIds: prev.markerIds.filter(id => id !== markerId)
    }));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const toggleMarkerSelection = (marker: Marker) => {
    if (selectedMarkers.some(m => m.id === marker.id)) {
      setSelectedMarkers(selectedMarkers.filter(m => m.id !== marker.id));
      setFormData(prev => ({
        ...prev,
        markerIds: prev.markerIds.filter(id => id !== marker.id)
      }));
    } else {
      setSelectedMarkers([...selectedMarkers, marker]);
      setFormData(prev => ({
        ...prev,
        markerIds: [...prev.markerIds, marker.id]
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (selectedMarkers.length < 2) {
      toast({
        title: "Yetersiz işaretçi",
        description: "Lütfen en az 2 işaretçi seçin.",
        variant: "destructive",
      });
      return;
    }
    
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/routes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        posthog.capture("route_created", {
          stop_count: selectedMarkers.length,
          approximate_distance_km: Number(totalDistance.toFixed(1)),
        });
        toast({
          title: "Rota başarıyla oluşturuldu!",
          description: `"${formData.title}" rotası ${selectedMarkers.length} durakla başarıyla kaydedildi.`,
        });
        
        router.push('/harita/rotalar');

      } else {
        const error = await response.json();
        toast({
          title: "Rota oluşturulurken hata oluştu",
          description: error.message || "Beklenmeyen bir hata oluştu.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Rota oluşturulurken hata oluştu:', error);
      toast({
        title: "Bağlantı hatası",
        description: "Rota oluşturulurken bir hata oluştu. Lütfen tekrar deneyin.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  // Rota çizgisi için pozisyonları oluştur
  const polylinePositions = selectedMarkers.map(marker => [marker.lat, marker.lng]);

  // Toplam mesafeyi hesapla (yaklaşık)
  const calculateTotalDistance = () => {
    if (selectedMarkers.length < 2) return 0;
    
    let totalDistance = 0;
    for (let i = 0; i < selectedMarkers.length - 1; i++) {
      const marker1 = selectedMarkers[i];
      const marker2 = selectedMarkers[i + 1];
      
      // Haversine formülü kullanarak yaklaşık mesafe hesapla
      const R = 6371; // Dünya'nın yarıçapı (km)
      const dLat = (marker2.lat - marker1.lat) * Math.PI / 180;
      const dLng = (marker2.lng - marker1.lng) * Math.PI / 180;
      const a = 
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(marker1.lat * Math.PI / 180) * Math.cos(marker2.lat * Math.PI / 180) * 
        Math.sin(dLng/2) * Math.sin(dLng/2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
      const distance = R * c;
      
      totalDistance += distance;
    }
    
    return totalDistance;
  };

  const totalDistance = calculateTotalDistance();

function MapBounds({ markers }: { markers: Marker[] }) {
  const map = useMap();
  
  useEffect(() => {
    if (markers && markers.length > 0) {
      const bounds = L.latLngBounds(markers.map(marker => [marker.lat, marker.lng]));
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [markers, map]);
  
  return null;
}

  return (
    <div className="pb-24">
      <section id="hero" className="flex flex-col mx-auto items-center justify-center max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 max-2xl:mt-20">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8 w-full">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.back()}
              type="button"
              className="flex items-center justify-center w-12 h-12 rounded-xl bg-blue-500 hover:bg-blue-600 transition-colors"
            >
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div>
              <h4 className="text-4xl font-semibold dark:text-white mb-2">Rota Oluştur</h4>
              <div className="flex items-center gap-4 dark:text-neutral-400 text-neutral-500">
                <div className="flex items-center gap-1">
                  <MapPin className="w-4 h-4" />
                  <span>Edebi figürler için özel rotalar oluşturun</span>
                </div>
              </div>
            </div>
          </div>

          <Button
            type="button"
            onClick={() => setIsSmartRouteModalOpen(true)}
            className="rounded-2xl bg-gradient-to-r from-blue-600 to-blue-600 hover:from-blue-700 hover:to-indigo-700 text-white font-medium shadow-lg shadow-blue-500/20 px-5 py-6 hover:scale-[1.02] active:scale-[0.98] transition-all duration-200"
          >
            <Sparkles className="w-5 h-5 mr-2" />
            AI Rota Önerisi Al
          </Button>
        </div>
      
        <form onSubmit={handleSubmit} className="w-full space-y-8">
          {/* Route Info and Markers in Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            
            {/* Form Alanları */}
            <div className='lg:col-span-1 flex flex-col'>
              <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl p-6 flex flex-col flex-1">
                <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  Rota Bilgileri
                </h3>
                
                <div className="space-y-4">
                  <div>
                    <label htmlFor="title" className="block font-medium dark:text-neutral-400 text-neutral-500 mb-2">
                      Rota Başlığı
                      <span className="text-xs ml-2 px-2 py-1 dark:bg-white/5 bg-black/5 rounded-md">
                        {30 - (formData.title?.length || 0)} karakter kaldı
                      </span>
                    </label>
                    <Input
                      type="text"
                      id="title"
                      name="title"
                      required
                      value={formData.title}
                      onChange={(e) => {
                        if (e.target.value.length <= 30) {
                          handleInputChange(e);
                        }
                      }}
                      maxLength={30}
                      placeholder="Örn: Nazım Hikmet'in İstanbul'u"
                      className="dark:bg-white/5 bg-black/5  dark:text-white placeholder:dark:text-neutral-400 placeholder:text-neutral-500"
                    />
                  </div>

                  <div>
                    <label htmlFor="description" className="block font-medium dark:text-neutral-400 text-neutral-500 mb-2">
                      Rota Açıklaması
                      <span className="text-xs ml-2 px-2 py-1 dark:bg-white/5 bg-black/5 rounded-md">
                        {300 - (formData.description?.length || 0)} karakter kaldı
                      </span>
                    </label>
                    <textarea
                      id="description"
                      name="description"
                      rows={6}
                      value={formData.description}
                      onChange={(e) => {
                        if (e.target.value.length <= 300) {
                          handleInputChange(e);
                        }
                      }}
                      maxLength={300}
                      placeholder="Bu rota hakkında kısa bir açıklama yazın..."
                      className="w-full rounded-lg dark:bg-white/5 bg-black/5 dark:text-white placeholder:dark:text-neutral-400 placeholder:text-neutral-500 p-3 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <h4 className="font-medium dark:text-neutral-400 text-neutral-500 mb-2">Seçilen Duraklar:</h4>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xs px-2 py-1 bg-blue-500 text-white rounded-md font-medium">
                        {selectedMarkers.length} durak
                      </span>
                      {selectedMarkers.length > 1 && (
                        <span className="text-xs dark:text-neutral-400 text-neutral-500">Sürükleyerek sıralayın</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex-1 flex flex-col">
                  <ScrollArea className="h-72 w-full rounded-lg dark:bg-white/5 bg-black/5">
                    {selectedMarkers.length > 0 ? (
                      <DndContext
                        sensors={sensors}
                        collisionDetection={closestCenter}
                        onDragEnd={handleDragEnd}
                      >
                        <SortableContext 
                          items={selectedMarkers.map(m => m.id)} 
                          strategy={verticalListSortingStrategy}
                        >
                          <div className="">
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
                      <div className="text-center py-6 dark:text-neutral-400 text-neutral-500 text-sm">
                        <MapPin className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        <p>Henüz durak seçilmedi</p>
                        <p className="text-xs opacity-75">Sağ panelden durak seçin</p>
                      </div>
                    )}
                  </ScrollArea>
                </div>
              </div>
            </div>

            {/* Marker Seçimi */}
            <div className='lg:col-span-2 flex flex-col'>
              <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl p-6 flex flex-col flex-1">
                <div className="mb-4 flex items-start justify-between">
                  <div>
                    <h3 className="text-xl font-semibold">Durak Seçimi</h3>
                    <p className="dark:text-neutral-400 text-neutral-500 mt-1">
                      Rotanıza eklemek istediğiniz durakları seçin
                    </p>
                  </div>
                  <div className="flex items-center dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-xl p-1 gap-1">
                    <button
                      type="button"
                      onClick={() => setViewMode('list')}
                      className={`p-2 rounded-lg transition-all ${viewMode === 'list' ? 'bg-blue-500 text-white' : 'dark:text-neutral-400 text-neutral-500 hover:dark:bg-white/10 hover:bg-black/10'}`}
                    >
                      <LayoutList className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('map')}
                      className={`p-2 rounded-lg transition-all ${viewMode === 'map' ? 'bg-blue-500 text-white' : 'dark:text-neutral-400 text-neutral-500 hover:dark:bg-white/10 hover:bg-black/10'}`}
                    >
                      <MapIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                
                {/* Arama ve Filtreler */}
                <div className="space-y-4 mb-6">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 dark:text-neutral-400 text-neutral-500 w-4 h-4" />
                    <Input
                      type="text"
                      placeholder="Durak ara..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 dark:text-white placeholder:dark:text-neutral-400 placeholder:text-neutral-500"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setShowFilters(!showFilters)}
                      className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 dark:text-white hover:dark:bg-white/10 hover:bg-black/10"
                    >
                      <Filter className="w-4 h-4 mr-2" />
                      Kategoriler <span className='ml-1'>{showFilters ? '△' : '▽'}</span>
                    </Button>
                    {(searchQuery || selectedCategories.length > 0) && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={clearAllFilters}
                        className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 dark:text-white hover:dark:bg-white/10 hover:bg-black/10"
                      >
                        Temizle
                      </Button>
                    )}
                  </div>

                  {showFilters && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap gap-2">
                        {Object.values(MarkerCategory).map((category) => (
                          <button
                            key={category}
                            onClick={() => toggleCategoryFilter(category)}
                            className={`text-xs px-3 py-2 rounded-md font-medium transition-colors ${
                              selectedCategories.includes(category) 
                                ? `bg-blue-500 text-white` 
                                : 'dark:bg-white/5 bg-black/5 dark:text-neutral-400 text-neutral-500 hover:dark:bg-white/10 hover:bg-black/10'
                            }`}
                          >
                            {categoryLabels[category]}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                
                {/* Marker Listesi / Harita */}
                {viewMode === 'map' ? (
                  <div className="h-96 rounded-xl overflow-hidden relative">
                    {isLoading ? (
                      <div className="flex items-center justify-center h-full dark:bg-white/5 bg-black/5 rounded-xl">
                        <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                      </div>
                    ) : (
                      <>
                        <MapContainer
                          center={[41.15, 29]}
                          zoom={10}
                          style={{ height: '100%', width: '100%' }}
                          className="rounded-xl"
                        >
                          <TileLayer
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> katkısıyla Edebi Haritam tarafından hazırlandı.'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                          />
                          <MapBounds markers={filteredMarkers.length > 0 ? filteredMarkers : markers} />
                          {filteredMarkers.map((marker) => {
                            const isSelected = selectedMarkers.some(m => m.id === marker.id);
                            const selectedIndex = selectedMarkers.findIndex(m => m.id === marker.id);
                            return (
                              <Marker
                                key={marker.id}
                                position={[marker.lat, marker.lng]}
                                icon={isSelected
                                  ? L.divIcon({
                                      className: 'custom-route-marker',
                                      html: `<div style="background-color:#3B82F6; color:white; border-radius:50%; width:28px; height:28px; display:flex; align-items:center; justify-content:center; font-weight:bold; border:2px solid white; font-size:12px">${selectedIndex + 1}</div>`,
                                      iconSize: [28, 28],
                                      iconAnchor: [14, 14],
                                    })
                                  : categoryIcons[marker.category]
                                }
                                eventHandlers={{ click: () => toggleMarkerSelection(marker) }}
                              >
                                <Tooltip permanent direction="bottom" offset={[0, 10]} className="leaflet-marker-label">
                                  {marker.title}
                                </Tooltip>
                              </Marker>
                            );
                          })}
                        </MapContainer>
                        <div className="absolute bottom-3 left-3 z-[1000] bg-white/90 dark:bg-black/80 text-xs px-3 py-1.5 rounded-lg text-neutral-600 dark:text-neutral-300 shadow pointer-events-none">
                          Markerlere tıklayarak durak ekle / çıkar
                        </div>
                      </>
                    )}
                  </div>
                ) : (
                <div className="space-y-4 max-h-96 overflow-y-auto">
                  {isLoading ? (
                    <div className="space-y-3">
                      {[...Array(6)].map((_, i) => (
                        <div key={i} className="animate-pulse">
                          <div className="dark:bg-white/5 bg-black/5 rounded-lg p-4 flex items-center gap-3">
                            <div className="w-10 h-10 dark:bg-white/20 bg-black/20 rounded-full"></div>
                            <div className="flex-1 space-y-2">
                              <div className="h-4 dark:bg-white/20 bg-black/20 rounded w-3/4"></div>
                              <div className="h-3 dark:bg-white/10 bg-black/10 rounded w-1/2"></div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : filteredMarkers.length > 0 ? (
                    <div className="space-y-4">
                      {filteredMarkers.map((marker) => {
                        const isSelected = selectedMarkers.some(m => m.id === marker.id);
                        return (
                          <div
                            key={marker.id}
                            className={`cursor-pointer transition-all duration-200 p-4 rounded-xl ${
                              isSelected
                                ? 'bg-blue-500/20 border-blue-500'
                                : 'dark:bg-white/5 bg-black/5 '
                            }`}
                            onClick={() => toggleMarkerSelection(marker)}
                          >
                            <div className="flex items-start gap-4">
                              <div className="w-10 h-10 relative flex-shrink-0">
                                <Image
                                  src={categoryIcons[marker.category].options.iconUrl}
                                  alt={marker.category}
                                  className="w-full h-full"
                                  width={40}
                                  height={40}
                                />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                  <h4 className="font-semibold dark:text-white truncate">{marker.title}</h4>
                                  <span className={`text-xs px-2 py-1 rounded-md dark:bg-white/5 bg-black/5 dark:text-neutral-400 text-neutral-500 font-medium`}>
                                    {categoryLabels[marker.category]}
                                  </span>
                                </div>
                                <p className="text-sm dark:text-neutral-400 text-neutral-500 line-clamp-2">{marker.description}</p>
                                <div className="flex items-center justify-between mt-2">
                                  <div className="text-xs dark:text-neutral-400 text-neutral-500">
                                    {marker.lat.toFixed(4)}, {marker.lng.toFixed(4)}
                                  </div>
                                  {isSelected && (
                                    <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                                      <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                      </svg>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-8 dark:text-neutral-400 text-neutral-500">
                      <MapPin className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      {searchQuery || selectedCategories.length > 0 ? (
                        <div>
                          <p className="text-lg font-medium mb-2">Arama kriterlerine uygun durak bulunamadı</p>
                          <p className="text-sm">Farklı anahtar kelimeler deneyin veya filtreleri temizleyin</p>
                        </div>
                      ) : (
                        <div>
                          <p className="text-lg font-medium mb-2">Henüz durak bulunmuyor</p>
                          <p className="text-sm">Sistem yöneticisi tarafından duraklar eklenene kadar bekleyin</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                )}
              </div>
            </div>

          {/* Harita Önizleme - grid içinde full width */}
          <div className="lg:col-span-3">
          <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl overflow-hidden">
            <div className="p-6 dark:border-white/5 border-black/5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-semibold flex items-center gap-2">
                    <MapPin className="w-5 h-5" />
                    Rota Önizleme
                  </h3>
                  <p className="dark:text-neutral-400 text-neutral-500 mt-1">
                    Rotadaki durakların harita üzerindeki konumları ve güzergah
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {selectedMarkers.length > 0 && (
                    <span className="text-xs px-2 py-1 bg-blue-500 text-white rounded-md font-medium">
                      {selectedMarkers.length} durak
                    </span>
                  )}
                  {selectedMarkers.length > 1 && (
                    <span className="text-xs px-2 py-1 dark:text-green-400 text-green-500 rounded-md font-medium">
                      ~{totalDistance.toFixed(1)} km
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="p-3 pt-0">
              <div className="rounded-xl overflow-hidden relative">
                <MapContainer
                  center={[41.15, 29]}
                  zoom={10}
                  style={{ height: "500px", width: "100%" }}
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> katkısıyla Edebi Haritam tarafından hazırlandı.'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  
                  <MapBounds markers={selectedMarkers} />
                  
                  {selectedMarkers.map((marker, index) => (
                    <Marker
                      key={marker.id}
                      position={[marker.lat, marker.lng]}
                      icon={categoryIcons[marker.category]}
                    >
                      <Popup>
                        <div className="p-2 min-w-[200px]">
                          <div className="flex items-center gap-2 mb-3">
                            <span className="text-xs px-2 py-1 bg-blue-500 text-white rounded-md font-semibold">
                              Durak {index + 1}
                            </span>
                            <span className={`text-xs px-2 py-1 ${categoryColors[marker.category]} text-white rounded-md`}>
                              {categoryLabels[marker.category]}
                            </span>
                          </div>
                          <h3 className="font-bold text-lg mb-2">{marker.title}</h3>
                          <p className="text-sm text-gray-600 mb-3">{marker.description}</p>
                          {index < selectedMarkers.length - 1 && (
                            <div className="text-xs text-gray-500 border-t pt-2">
                              <span className="font-medium">Sonraki durak:</span> {selectedMarkers[index + 1].title}
                            </div>
                          )}
                          {index === selectedMarkers.length - 1 && selectedMarkers.length > 1 && (
                            <div className="text-xs text-green-600 border-t pt-2 font-medium">
                              🏁 Rota sonu
                            </div>
                          )}
                        </div>
                      </Popup>
                    </Marker>
                  ))}
                  
                  {selectedMarkers.length > 1 && (
                    <Polyline 
                      positions={polylinePositions as [number, number][]} 
                      color="#3b82f6" 
                      weight={4} 
                      opacity={0.8} 
                      dashArray="10, 5"
                    />
                  )}
                </MapContainer>
                
                {selectedMarkers.length === 0 && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-lg">
                    <div className="text-center text-white">
                      <MapPin className="w-16 h-16 mx-auto mb-4 opacity-50" />
                      <p className="text-lg font-medium">Harita önizleme için durak seçin</p>
                      <p className="text-sm opacity-75">En az 2 durak seçerek rotanızı görselleştirin</p>
                    </div>
                  </div>
                )}
              </div>
              
              {/* Rota İstatistikleri */}
              {selectedMarkers.length > 1 && (
                <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="dark:bg-white/5 bg-black/5 rounded-xl p-3 text-center">
                    <div className="text-2xl font-bold text-blue-400">{selectedMarkers.length}</div>
                    <div className="text-sm dark:text-neutral-400 text-neutral-500">Toplam Durak</div>
                  </div>
                  <div className="dark:bg-white/5 bg-black/5 rounded-xl p-3 text-center">
                    <div className="text-2xl font-bold text-green-400">~{totalDistance.toFixed(1)} km</div>
                    <div className="text-sm dark:text-neutral-400 text-neutral-500">Yaklaşık Mesafe</div>
                  </div>
                  <div className="dark:bg-white/5 bg-black/5 rounded-xl p-3 text-center">
                    <div className="text-2xl font-bold text-purple-400">
                      {(() => {
                        const totalMinutes = Math.ceil(totalDistance * 2);
                        const hours = Math.floor(totalMinutes / 60);
                        const days = Math.floor(hours / 24);
                        const remainingHours = hours % 24;
                        const remainingMinutes = totalMinutes % 60;
                        
                        if (days > 0) {
                          return `~${days} gün ${remainingHours > 0 ? `${remainingHours} sa` : ''}`;
                        } else if (hours > 0) {
                          return `~${hours} sa ${remainingMinutes > 0 ? `${remainingMinutes} dk` : ''}`;
                        } else {
                          return `~${totalMinutes} dk`;
                        }
                      })()}
                    </div>
                    <div className="text-sm dark:text-neutral-400 text-neutral-500">Tahmini Süre</div>
                  </div>
                </div>
              )}
            </div>
          </div>
          </div>
          </div>

          {/* Form Butonları */}
          <div className="flex justify-between items-center ">
            <div className="text-sm dark:text-neutral-400 text-neutral-500 max-md:hidden">
              {selectedMarkers.length < 2 && (
                <span className="flex items-center gap-2 text-red-400">
                  <Cross className="w-4 h-4" />
                  En az 2 durak seçmelisiniz
                </span>
              )}
              {selectedMarkers.length >= 2 && (
                <span className="flex items-center gap-2 text-green-400">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  Rota oluşturmaya hazır
                </span>
              )}
            </div>
            
            <div className="flex gap-3">
              <Button
                type="button"
                variant="default"
                onClick={() => router.back()}
                className="dark:bg-white/5 rounded-xl bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 dark:text-white hover:scale-105 active:scale-95 active:rounded-3xl transition-all"
              >
                İptal
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || selectedMarkers.length < 2 || !formData.title.trim()}
                className="!bg-blue-600 hover:!bg-blue-700 text-white px-6 disabled:opacity-50 disabled:cursor-not-allowed hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl"
              >
                {isSubmitting ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2  border-white border-t-transparent rounded-full animate-spin"></div>
                    Kaydediliyor...
                  </div>
                ) : (
                  `Rotayı Kaydet (${selectedMarkers.length} durak)`
                )}
              </Button>
            </div>
          </div>
        </form>
      </section>

      {/* AI Smart Route Modal */}
      <SmartRouteModal
        isOpen={isSmartRouteModalOpen}
        onClose={() => setIsSmartRouteModalOpen(false)}
        onPreviewOnMap={(routeData) => {
          setFormData({
            title: routeData.title.slice(0, 30),
            description: routeData.description || '',
            markerIds: routeData.markerIds || [],
          });
          const matched = (routeData.markerIds || [])
            .map((id: string) => markers.find((m: Marker) => m.id === id))
            .filter(Boolean) as Marker[];
          setSelectedMarkers(matched);
          toast({
            title: '✨ AI Rota Önerisi Yüklendi',
            description: `"${routeData.title}" rotası ${matched.length} durakla düzenleyiciye aktarıldı.`,
          });
        }}
      />
    </div>
  );
}