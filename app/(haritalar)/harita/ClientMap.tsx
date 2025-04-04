"use client";

import { useEffect, useState } from 'react';
import MapComponent from '@/components/maps/map';
import SidePanel from '@/components/maps/SidePanel';
import { MarkerCategory } from '@prisma/client';

interface Marker {
  id: string;
  title: string;
  description: string;
  lat: number;
  lng: number;
  category: MarkerCategory;
  image?: string;
}

interface Route {
  id: string;
  name: string;
  description: string;
  views: number;
  markers: Marker[]; // Doğrudan Marker nesnelerine referans
}

export default function ClientMap() {
  const [markers, setMarkers] = useState<Marker[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [filteredMarkers, setFilteredMarkers] = useState<Marker[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);

  useEffect(() => {
    // API'den işaretçileri çek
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

    // API'den rotaları çek
    const fetchRoutes = async () => {
      try {
        const response = await fetch('/api/routes');
        const routesData = await response.json();
        
        // Rotaları görüntülenme sayısına göre sırala
        const sortedRoutes = [...routesData].sort((a, b) => b.views - a.views);
        
        // API'den gelen rota bilgisini zenginleştir - marker ID'lerden tam marker nesneleri oluştur
        const enrichedRoutes = sortedRoutes.map(route => ({
          ...route,
          markers: Array.isArray(route.markers) 
            ? route.markers.map(markerId => {
                // Eğer markers string ID dizisiyse, marker nesnelerine dönüştür
                if (typeof markerId === 'string') {
                  return markers.find(m => m.id === markerId) || null;
                }
                // Eğer zaten marker nesneleriyse, doğrudan kullan
                return markerId;
              }).filter(Boolean) as Marker[]
            : []
        }));
        
        setRoutes(enrichedRoutes);
      } catch (error) {
        console.error('Rotalar çekilirken hata oluştu:', error);
      }
    };

    fetchMarkers();
    fetchRoutes();
  }, []);

  // Marker verisi geldiğinde, rotaları zenginleştir
  useEffect(() => {
    if (markers.length > 0 && routes.length > 0) {
      const enrichedRoutes = routes.map(route => ({
        ...route,
        markers: Array.isArray(route.markers) 
          ? route.markers.map(marker => {
              if (typeof marker === 'string') {
                return markers.find(m => m.id === marker) || null;
              }
              return marker;
            }).filter(Boolean) as Marker[]
          : []
      }));
      
      setRoutes(enrichedRoutes);
    }
  }, [markers]);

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
    const route = routes.find(r => r.id === routeId) || null;
    setSelectedRoute(route);
    
    // Seçilen rotanın görüntülenme sayısını arttır
    if (route) {
      // İstemci tarafında hemen güncelle (UI için)
      setRoutes(prev => 
        prev.map(r => 
          r.id === routeId 
            ? { ...r, views: r.views + 1 } 
            : r
        ).sort((a, b) => b.views - a.views) // Tekrar sırala
      );
      
      // API çağrısı yaparak veritabanında da güncelle
      try {
        const response = await fetch(`/api/routes/${routeId}/increment-views`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          }
        });
        
        if (!response.ok) {
          console.error('Görüntülenme sayısı güncellenirken hata oluştu');
        }
      } catch (error) {
        console.error('API çağrısı yapılırken hata oluştu:', error);
      }
    }
  };

  return (
    <div className="flex mx-auto max-w-[98.6rem] min-h-[40vh] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 gap-6">
      <div className="flex-1">
        <MapComponent 
          markers={filteredMarkers} 
          isLoading={isLoading} 
          selectedRoute={selectedRoute}
        />
      </div>
      <SidePanel 
        categories={Object.values(MarkerCategory)}
        selectedCategories={selectedCategories}
        onCategoryToggle={handleCategoryToggle}
        onSearch={handleSearch}
        searchTerm={searchTerm}
        popularRoutes={routes}
        onRouteSelect={handleRouteSelect}
        selectedRoute={selectedRoute}
      />
    </div>
  );
}