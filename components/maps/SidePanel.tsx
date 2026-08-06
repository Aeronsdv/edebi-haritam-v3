"use client";

import { useState } from 'react';
import { Search, MapPin, X, Filter, Route, Plus, Eye, Sparkles } from 'lucide-react';
import { MarkerCategory } from '@prisma/client';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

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
  title: string;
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
  isLoading?: boolean;
  onOpenSmartRouteModal?: () => void;
}

export default function SidePanel({
  categories,
  selectedCategories,
  onCategoryToggle,
  searchTerm,
  onSearch,
  popularRoutes,
  onRouteSelect,
  selectedRoute,
  isLoading = false,
  onOpenSmartRouteModal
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

  // Skeleton loader component for popular routes
  const RoutesSkeleton = () => (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Card 
            key={index} 
            className="dark:bg-white/5 rounded-xl bg-black/5 border-0 animate-pulse"
          >
            <CardContent className="p-4">
              <div className="h-4 bg-black/20 dark:bg-white/20 rounded-md mb-2"></div>
              <div className="flex justify-between items-center">
                <div className="h-3 bg-black/10 dark:bg-white/10 rounded-md w-16"></div>
                <div className="h-3 bg-black/10 dark:bg-white/10 rounded-md w-12"></div>
              </div>
            </CardContent>
            
          </Card>
          
        ))}
      </div>
    </div>
  );

  return (
    <div className="w-full lg:w-80 h-auto lg:h-full overflow-y-auto space-y-4 lg:space-y-6">
      {/* Filtreler Kartı */}
      <Card className="dark:bg-white/5 bg-black/5 backdrop-blur-xl dark:border-white/5 border-black/5">
        <CardHeader className="pb-4">
          <CardTitle className="flex dark:text-white text-neutral-90 items-center gap-2 text-lg">
            <Filter size={20} />
            Filtreler
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Arama Formu */}
          <form onSubmit={handleSearchSubmit} className="space-y-2">
            <div className="relative gap-1 flex items-center">
              <Button 
                type="submit" 
                size="sm" 
                className="rounded-xl dark:bg-white/5 bg-black/5 hover:dark:bg-white/10 hover:bg-black/10 flex-shrink-0"
                disabled={isLoading}
              >
                <Search size={14} />
              </Button>
              <Input
                type="text"
                placeholder="Yer veya rota ara..."
                value={searchInputValue}
                onChange={(e) => setSearchInputValue(e.target.value)}
                className="rounded-xl bg-background/50 flex-1 min-w-0"
                disabled={isLoading}
              />
              
            </div>
          </form>
          
          {/* Kategoriler */}
          <div className="space-y-3">
            <h3 className="font-semibold text-sm dark:text-neutral-400 text-neutral-500 uppercase tracking-wide">Kategoriler</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
              {categories.map((category) => (
                <label key={category} className="flex items-center space-x-3 cursor-pointer group p-2 rounded-lg dark:hover:bg-white/5 hover:bg-black/5 transition-all hover:scale-105 active:scale-95 active:rounded-3xl">
                  <div className="relative flex-shrink-0">
                    <input
                      type="checkbox"
                      checked={selectedCategories.includes(category)}
                      onChange={() => onCategoryToggle(category)}
                      className="sr-only"
                      disabled={isLoading}
                    />
                    <div className={`w-5 h-5 rounded-lg transition-all duration-200 flex items-center justify-center  ${
                      selectedCategories.includes(category)
                        ? 'bg-primary border-primary shadow-md'
                        : 'dark:bg-white/5 bg-black/5'
                    }`}>
                      {selectedCategories.includes(category) && (
                        <svg
                          className="w-3 h-3 text-primary-foreground"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={3}
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      )}
                    </div>
                  </div>
                  <span className="text-sm group-hover:text-primary transition-colors truncate">
                    {getCategoryDisplayName(category)}
                  </span>
                </label>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
            
      {/* Rotalar Kartı */}
      <Card className="dark:bg-white/5 bg-black/5 backdrop-blur-xl dark:border-white/5 border-black/5">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-lg dark:text-white text-neutral-900">
            <Route size={20} />
            Rotalar
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Seçilen Rota Detayları */}
          {selectedRoute && (
            <Card className="dark:bg-blue-500/15 bg-blue-100 border-0">
              <CardContent className="p-4">
                <div className="flex justify-between items-start mb-3">
                  <h3 className="font-semibold dark:text-white text-neutral-900">{selectedRoute.title}</h3>
                  <Button 
                    variant="ghost"
                    size="sm"
                    onClick={() => onRouteSelect('')}
                    className="h-8 w-8 p-0 dark:hover:bg-white/5 hover:bg-black/5 hover:scale-105 active:scale-95 active:rounded-3xl transition-all"
                  >
                    <X size={16} />
                  </Button>
                </div>
                <p className="text-sm dark:text-neutral-400 text-neutral-500 mb-3 leading-relaxed">
                  {selectedRoute.description}
                </p>
                <div className="max-h-32 overflow-y-auto">
                  <h4 className="text-xs font-semibold mb-2 dark:text-neutral-400 text-neutral-500 uppercase tracking-wide">
                    Rota Noktaları
                  </h4>
                  <div className="space-y-1">
                    {selectedRoute.markers.map((marker, index) => (
                      <div key={marker.id} className="flex items-center gap-2 text-xs">
                        <div className="w-5 h-5 rounded-full dark:bg-white/5 bg-black/5 flex items-center justify-center text-primary font-semibold">
                          {index + 1}
                        </div>
                        <span className="truncate">{marker.title}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
          
          {/* AI Akıllı Rota Planlayıcı & Rota Oluştur Butonları */}
          <div className="space-y-2">
            {onOpenSmartRouteModal && (
              <Button
                onClick={onOpenSmartRouteModal}
                className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-medium shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all duration-200"
                disabled={isLoading}
              >
                <Sparkles size={16} className="mr-2 animate-pulse" />
                AI Akıllı Rota Planlayıcı
              </Button>
            )}

            <Button
              onClick={navigateToCreateRoute}
              className="w-full rounded-xl dark:bg-white/10 bg-black/5 hover:dark:bg-white/20 hover:bg-black/10 dark:text-white text-neutral-900 border dark:border-white/10 border-black/10 hover:scale-[1.02] active:scale-[0.98] transition-all"
              variant="outline"
              disabled={isLoading}
            >
              <Plus size={16} className="mr-2" />
              Manuel Rota Oluştur
            </Button>
          </div>
          
          {/* Popüler Rotalar */}
          <div className="space-y-3">
            <h3 className="font-semibold text-sm dark:text-neutral-400 text-neutral-500 uppercase tracking-wide">
              Popüler Rotalar
            </h3>
            {isLoading ? (
              <RoutesSkeleton />
            ) : popularRoutes && popularRoutes.length > 0 ? (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
                  {popularRoutes.slice(0, 5).map((route) => (
                    <Card 
                      key={route.id} 
                      className={`cursor-pointer transition-all hover:scale-105 active:scale-95 active:rounded-3xl rounded-xl ${
                        selectedRoute?.id === route.id 
                          ? 'dark:bg-blue-500/15 bg-blue-100 border-0' 
                          : 'dark:bg-white/5 bg-black/5 border-0'
                      }`}
                      onClick={() => onRouteSelect(route.id)}
                    >
                      <CardContent className="p-4">
                        <h4 className="font-medium dark:text-white text-sm mb-2 truncate">{route.title}</h4>
                        <div className="flex justify-between items-center text-xs dark:text-neutral-400 text-neutral-500">
                          <div className="flex items-center gap-1">
                            <MapPin size={12} />
                            <span>{route.markers?.length || 0} nokta</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Eye size={12} />
                            <span>{route.views}</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
                
                <div className="text-center pt-2">
                  <Link 
                    href="/harita/rotalar" 
                    className="dark:text-white  text-sm font-medium transition-colors"
                  >
                   Tüm rotaları görüntüle
                  </Link>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <Route size={32} className="mx-auto dark:text-neutral-400 text-neutral-500/50 mb-2" />
                <p className="text-sm dark:text-neutral-400 text-neutral-500">Henüz popüler rota bulunmuyor.</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}