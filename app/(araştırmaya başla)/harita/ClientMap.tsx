"use client";

import { useEffect, useState } from 'react';
import MapComponent from '@/components/maps/map';
import SidePanel from '@/components/maps/SidePanel';
import SmartRouteModal from '@/components/maps/SmartRouteModal';
import { MarkerCategory } from '@prisma/client';
import { useViewIncrement } from '@/lib/hooks/useViewIncrement';

import EditMarkerModal from '@/components/maps/EditMarkerModal';
import { useToast } from '@/components/ui/use-toast';

interface Marker {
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

export default function ClientMap() {
  const [markers, setMarkers] = useState<Marker[]>([]);
  const [rawRoutes, setRawRoutes] = useState<RawRoute[]>([]); // Now properly typed
  const [routes, setRoutes] = useState<Route[]>([]); // Store enriched routes
  const [filteredMarkers, setFilteredMarkers] = useState<Marker[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);
  const [isSmartRouteModalOpen, setIsSmartRouteModalOpen] = useState(false);
  const [editingMarker, setEditingMarker] = useState<Marker | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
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

    fetchMarkers();
    fetchRoutes();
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

    if (!window.confirm(`"${title}" konumunu silmek istediğinize emin misiniz?`)) return;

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
    <div className="w-full max-w-[98.6rem] mx-auto relative">
      <div className="flex flex-col lg:flex-row gap-6 h-full">
        {/* Harita Bölümü */}
        <div className="flex-1 order-2 lg:order-1 relative z-0">
          <MapComponent 
            markers={filteredMarkers} 
            isLoading={isLoading} 
            selectedRoute={selectedRoute}
            onEditMarker={handleEditMarker}
            onDeleteMarker={handleDeleteMarker}
          />
        </div>
        
        {/* Side Panel Bölümü */}
        <div className="w-full lg:w-80 order-1 lg:order-2 relative z-10">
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
          />
        </div>
      </div>

      {/* AI Smart Route Modal */}
      <SmartRouteModal 
        isOpen={isSmartRouteModalOpen}
        onClose={() => setIsSmartRouteModalOpen(false)}
        onPreviewOnMap={handlePreviewSmartRoute}
      />

      {/* Edit Marker Modal */}
      <EditMarkerModal
        marker={editingMarker}
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSuccess={handleMarkerUpdateSuccess}
      />
    </div>
  );
}