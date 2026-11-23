"use client";

import { islandConfirm } from "@/lib/island";
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import SidePanel from '@/components/maps/SidePanel';
import SmartRouteModal from '@/components/maps/SmartRouteModal';
import { MarkerCategory } from '@prisma/client';
import { useViewIncrement } from '@/lib/hooks/useViewIncrement';

import EditMarkerModal from '@/components/maps/EditMarkerModal';

// Leaflet `window` gerektirdiği için harita yalnızca tarayıcıda yüklenir
const MapComponent = dynamic(() => import('@/components/maps/map'), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse bg-black/[0.04] dark:bg-white/[0.04]" />,
});
import { useToast } from '@/components/ui/use-toast';

export interface Marker {
  id: string;
  title: string;
  description: string;
  lat: number;
  lng: number;
  category: MarkerCategory;
  image?: string;
}

interface RawRoute {
  id: string;
  title: string;
  description: string;
  views: number;
  markers: string[]; // Array of marker IDs
}

interface Route {
  id: string;
  title: string;
  description: string;
  views: number;
  markers: Marker[]; // Array of Marker objects
}

/** initialMarkers sunucuda (önbellekten) hazırlanır; işaretler için ayrıca istek atılmaz. */
export default function ClientMap({ initialMarkers }: { initialMarkers?: Marker[] | null }) {
  const [markers, setMarkers] = useState<Marker[]>(initialMarkers ?? []);
  const [rawRoutes, setRawRoutes] = useState<RawRoute[]>([]); // Now properly typed
  const [routes, setRoutes] = useState<Route[]>([]); // Store enriched routes
  const [filteredMarkers, setFilteredMarkers] = useState<Marker[]>(initialMarkers ?? []);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(!initialMarkers);
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);
  const [isSmartRouteModalOpen, setIsSmartRouteModalOpen] = useState(false);
  const [editingMarker, setEditingMarker] = useState<Marker | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [focusMarker, setFocusMarker] = useState<Marker | null>(null);
  const { incrementRouteView } = useViewIncrement();
  const { toast } = useToast();

  // Fetch initial data
  useEffect(() => {
    const fetchMarkers = async () => {
      try {
        const response = await fetch('/api/markers');
        const data = await response.json();
        setMarkers(data);
        setFilteredMarkers(data);
        setIsLoading(false);
      } catch (error) {
        console.error('İşaretçiler çekilirken hata oluştu:', error);
        setIsLoading(false);
      }
    };

    const fetchRoutes = async () => {
      try {
        const response = await fetch('/api/routes');
        const routesData = await response.json();
        
        // Rotaları görüntülenme sayısına göre sırala
        const sortedRoutes = [...routesData].sort((a, b) => b.views - a.views);
        setRawRoutes(sortedRoutes);
      } catch (error) {
        console.error('Rotalar çekilirken hata oluştu:', error);
      }
    };

    if (!initialMarkers) fetchMarkers();
    fetchRoutes();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- yalnızca ilk yüklemede çalışır
  }, []);

  // Enrich routes when markers or raw routes change
  useEffect(() => {
    if (markers.length > 0 && rawRoutes.length > 0) {
      const enrichedRoutes = rawRoutes.map(route => ({
        ...route,
        markers: Array.isArray(route.markers) 
          ? route.markers.map(markerId => {
              if (typeof markerId === 'string') {
                return markers.find(m => m.id === markerId) || null;
              }
              return markerId;
            }).filter(Boolean) as Marker[]
          : []
      }));
      
      setRoutes(enrichedRoutes);
    }
  }, [markers, rawRoutes]); // Only depend on markers and raw routes

  // Filtreleme yapıldığında işaretçileri güncelle
  useEffect(() => {
    let filtered = [...markers];
    
    // Kategori filtresi uygula
    if (selectedCategories.length > 0) {
      filtered = filtered.filter(marker => selectedCategories.includes(marker.category));
    }
    
    // Arama terimi filtresi uygula
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(marker => 
        marker.title.toLowerCase().includes(term) || 
        marker.description.toLowerCase().includes(term)
      );
    }
    
    setFilteredMarkers(filtered);
  }, [selectedCategories, searchTerm, markers]);

  const handleCategoryToggle = (category: string) => {
    setSelectedCategories(prev => 
      prev.includes(category) 
        ? prev.filter(c => c !== category) 
        : [...prev, category]
    );
  };

  const handleSearch = (term: string) => {
    setSearchTerm(term);
  };

  const handleRouteSelect = async (routeId: string) => {
    if (!routeId) {
      setSelectedRoute(null);
      return;
    }

    const route = routes.find(r => r.id === routeId) || null;
    setSelectedRoute(route);
    
    if (route) {
      try {
        // Yeni hook kullanarak görüntülenme artır
        const result = await incrementRouteView(routeId);
        
        if (result.success && !result.message?.includes('zaten görüntülediniz')) {
          // Başarılı görüntülenme kaydı - local state'i güncelle
          setRawRoutes(prev => 
            prev.map(r => 
              r.id === routeId 
                ? { ...r, views: r.views + 1 } 
                : r
            ).sort((a, b) => b.views - a.views)
          );
        }
      } catch (error) {
        console.error('Görüntülenme sayısı güncellenirken hata oluştu:', error);
      }
    }
  };

  const handlePreviewSmartRoute = (aiRouteData: { title: string; description: string; markerIds: string[] }) => {
    const routeMarkers = aiRouteData.markerIds
      .map(id => markers.find(m => m.id === id))
      .filter(Boolean) as Marker[];

    setSelectedRoute({
      id: 'ai-smart-route-preview',
      title: aiRouteData.title,
      description: aiRouteData.description,
      views: 0,
      markers: routeMarkers,
    });
  };

  const handleEditMarker = (marker: Marker) => {
    setEditingMarker(marker);
    setIsEditModalOpen(true);
  };

  const handleDeleteMarker = async (markerId: string) => {
    const targetMarker = markers.find(m => m.id === markerId);
    const title = targetMarker ? targetMarker.title : 'Bu marker';

    if (!(await islandConfirm(`"${title}" konumunu silmek istediğinize emin misiniz?`))) return;

    try {
      const response = await fetch(`/api/admin/markers/${markerId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast({
          title: 'Marker Silindi',
          description: `"${title}" haritadan silindi.`,
        });
        setMarkers(prev => prev.filter(m => m.id !== markerId));
      } else {
        const data = await response.json();
        toast({
          title: 'Hata',
          description: data.message || 'Silme işlemi başarısız.',
          variant: 'destructive',
        });
      }
    } catch (err) {
      console.error('Marker silme hatası:', err);
      toast({
        title: 'Hata',
        description: 'Silme işlemi sırasında sunucu hatası oluştu.',
        variant: 'destructive',
      });
    }
  };

  const handleMarkerUpdateSuccess = (updatedMarker: Marker) => {
    setMarkers(prev => prev.map(m => m.id === updatedMarker.id ? updatedMarker : m));
  };

  return (
    <div className="relative">
      <div className="relative isolate flex flex-col overflow-hidden rounded-[28px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] lg:block lg:h-[calc(100dvh-13rem)] lg:min-h-[560px]">
        {/* Harita */}
        <div className="relative z-0 h-[58vh] lg:absolute lg:inset-0 lg:h-auto">
          <MapComponent
            markers={filteredMarkers}
            isLoading={isLoading}
            selectedRoute={selectedRoute}
            onEditMarker={handleEditMarker}
            onDeleteMarker={handleDeleteMarker}
            focusMarker={focusMarker}
          />
        </div>

        {/* Yüzen panel (masaüstü) / haritanın altı (mobil) */}
        <aside className="relative z-[500] flex h-[70vh] flex-col border-t border-black/[0.06] dark:border-white/[0.07] lg:absolute lg:bottom-3 lg:left-3 lg:top-3 lg:h-auto lg:w-[360px] lg:rounded-[24px] lg:border lg:bg-white/95 lg:shadow-[0_20px_50px_-20px_rgba(0,0,0,0.35)] lg:backdrop-blur-xl lg:backdrop-saturate-[1.8] lg:dark:bg-neutral-950/95">
          <SidePanel
            categories={Object.values(MarkerCategory)}
            selectedCategories={selectedCategories}
            onCategoryToggle={handleCategoryToggle}
            onSearch={handleSearch}
            searchTerm={searchTerm}
            popularRoutes={routes}
            onRouteSelect={handleRouteSelect}
            selectedRoute={selectedRoute}
            isLoading={isLoading}
            onOpenSmartRouteModal={() => setIsSmartRouteModalOpen(true)}
            markers={filteredMarkers}
            totalMarkers={markers.length}
            onMarkerFocus={(m) => {
              setFocusMarker(m);
              if (typeof window !== 'undefined' && window.innerWidth < 1024) window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            focusedMarkerId={focusMarker?.id ?? null}
          />
        </aside>
      </div>

      <SmartRouteModal isOpen={isSmartRouteModalOpen} onClose={() => setIsSmartRouteModalOpen(false)} onPreviewOnMap={handlePreviewSmartRoute} />
      <EditMarkerModal marker={editingMarker} isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} onSuccess={handleMarkerUpdateSuccess} />
    </div>
  );
}
