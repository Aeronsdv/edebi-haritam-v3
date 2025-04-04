"use client";

import { useState } from 'react';
import { Search, MapPin, X } from 'lucide-react';
import { MarkerCategory } from '@prisma/client';
import Link from 'next/link';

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
  markers: Marker[];
}

interface SidePanelProps {
  categories: string[];
  selectedCategories: string[];
  onCategoryToggle: (category: string) => void;
  searchTerm: string;
  onSearch: (term: string) => void;
  popularRoutes: Route[];
  onRouteSelect: (routeId: string) => void;
  selectedRoute: Route | null;
}

export default function SidePanel({
  categories,
  selectedCategories,
  onCategoryToggle,
  searchTerm,
  onSearch,
  popularRoutes,
  onRouteSelect,
  selectedRoute
}: SidePanelProps) {
  const [searchInputValue, setSearchInputValue] = useState(searchTerm);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(searchInputValue);
  };

  const navigateToCreateRoute = () => {
    window.location.href = '/harita/rotalar/olustur';
  };

  const getCategoryDisplayName = (category: string) => {
    switch(category) {
      case 'LIVING_PLACE': return 'Yaşadığı Yer';
      case 'BURIAL_PLACE': return 'Defnedildiği Yer';
      case 'WORKING_PLACE': return 'Çalıştığı Yer';
      case 'EDUCATION_RECEIVED': return 'Eğitim Aldığı Yer';
      case 'EDUCATION_GIVEN': return 'Eğitim Verdiği Yer';
      default: return category;
    }
  };

  return (
    <div className="w-80 h-full overflow-y-auto">
      <div className='bg-neutral-900 rounded-3xl p-4 shadow-lg'>
        <h2 className="text-xl font-bold mb-4">Filtreler</h2>
        
        {/* Arama Formu */}
        <form onSubmit={handleSearchSubmit} className="mb-4">
          <div className="flex items-center border-2 border-neutral-800 rounded-xl overflow-hidden">
            <input
              type="text"
              placeholder="Yer veya rota ara..."
              className="flex-1 px-4 py-2 outline-none"
              value={searchInputValue}
              onChange={(e) => setSearchInputValue(e.target.value)}
            />
            <button type="submit" className="bg-blue-500 text-white rounded-r-xl p-3">
              <Search size={20} />
            </button>
          </div>
        </form>
        
        {/* Kategoriler */}
        <div>
          <h3 className="font-semibold mb-2">Kategoriler</h3>
          <div className="space-y-2">
            {categories.map((category) => (
              <label key={category} className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedCategories.includes(category)}
                  onChange={() => onCategoryToggle(category)}
                  className="rounded"
                />
                <span>{getCategoryDisplayName(category)}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
            
      <div className="bg-neutral-900 rounded-3xl p-4 mt-6 shadow-lg">
        <h2 className="text-xl font-bold mb-4">Rotalar</h2>
        {/* Seçilen Rota Detayları */}
        {selectedRoute && (
          <div className="mb-6 p-3 px-4 bg-blue-500/15 !border-blue-500/15 rounded-xl border-2">
            <div className="flex justify-between items-center mb-1">
              <h3 className="font-bold text-blue-700">{selectedRoute.title}</h3>
              <button 
                onClick={() => onRouteSelect('')} 
                className="text-xs text-blue-700 hover:underline"
              >
                <X size={20} />
              </button>
            </div>
            <p className="text-sm text-justify mb-2">{selectedRoute.description}</p>
            <div className="max-h-40 overflow-y-auto">
              <h4 className="text-sm font-semibold mb-1 text-neutral-500">Rota Noktaları:</h4>
              <ul className="space-y-1">
                {selectedRoute.markers.map((marker, index) => (
                  <li key={marker.id} className="flex items-center text-xs">
                    <MapPin size={14} className="mr-1 text-blue-600" />
                    <span>{index + 1}. {marker.title}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
        
        {/* Rota Oluştur Butonu */}
        <button
          onClick={navigateToCreateRoute}
          className="w-full bg-white/5 text-white py-3 px-4 font-medium rounded-xl mb-10 hover:bg-blue-500 transition-colors"
        >
          Rota Oluştur
        </button>
        
        {/* Popüler Rotalar */}
        <div>
          <h3 className="font-semibold mb-2">Popüler Rotalar</h3>
          {popularRoutes && popularRoutes.length > 0 ? (
            <div className="space-y-4">
              {popularRoutes.slice(0, 5).map((route) => (
                <div 
                  key={route.id} 
                  className={`border-2 border-neutral-800 rounded-xl p-3 px-4 hover:bg-neutral-800 cursor-pointer transition-colors ${
                    selectedRoute?.id === route.id ? 'bg-blue-500/15 !border-blue-500/15' : ''
                  }`}
                  onClick={() => onRouteSelect(route.id)}
                >
                  <h4 className="font-medium">{route.title}</h4>
                  <div className="flex justify-between text-sm text-neutral-500 mt-3">
                    <span>{route.markers?.length || 0} nokta</span>
                    <span>{route.views} görüntülenme</span>
                  </div>
                </div>
              ))}
              {popularRoutes.length > 5 && (
                <Link href="/harita/rotalar" className="text-blue-500 hover:underline mt-2 block text-center">
                  Tüm rotaları görüntüle
                </Link>
              )}
            </div>
          ) : (
            <p className="text-gray-500 italic">Henüz popüler rota bulunmuyor.</p>
          )}
        </div>
      </div>
    </div>
  );
}