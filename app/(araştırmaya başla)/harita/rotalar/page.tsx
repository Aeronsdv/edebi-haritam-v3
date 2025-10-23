"use client";

import { useState, useEffect } from "react";
import BackButton from "@/components/BackButton";
import { MapPin, Users, Calendar, Eye, CircleAlert } from "lucide-react";
import Link from "next/link";

interface User {
  id: string;
  name: string;
  image?: string;
}

interface Marker {
  id: string;
  title: string;
  description: string;
  lat: number;
  lng: number;
  category: string;
}

interface Route {
  id: string;
  title: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  views: number;
  user: User;
  markers: Marker[];
}

export default function RotalarPage() {
  const [routes, setRoutes] = useState<Route[]>([]);
  const [filteredRoutes, setFilteredRoutes] = useState<Route[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<"az" | "za" | "views" | "date">("date");

  useEffect(() => {
    const fetchRoutes = async () => {
      try {
        const response = await fetch('/api/routes');
        if (!response.ok) {
          throw new Error('Rotalar yüklenemedi');
        }
        const data = await response.json();
        setRoutes(data);
        setFilteredRoutes(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Bir hata oluştu');
      } finally {
        setLoading(false);
      }
    };

    fetchRoutes();
  }, []);

  // Arama ve filtreleme
  useEffect(() => {
    let filtered = routes.filter(route => 
      route.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      route.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      route.user.name?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Sıralama
    switch (sortBy) {
      case "az":
        filtered.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case "za":
        filtered.sort((a, b) => b.title.localeCompare(a.title));
        break;
      case "views":
        filtered.sort((a, b) => b.views - a.views);
        break;
      case "date":
        filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        break;
    }

    setFilteredRoutes(filtered);
  }, [routes, searchTerm, sortBy]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getCategoryName = (category: string) => {
    const categories: { [key: string]: string } = {
      LIVING_PLACE: 'Yaşadığı Yer',
      BURIAL_PLACE: 'Defnedildiği Yer',
      WORKING_PLACE: 'Çalıştığı Yer',
      EDUCATION_RECEIVED: 'Eğitim Aldığı Yer',
      EDUCATION_GIVEN: 'Eğitim Verdiği Yer'
    };
    return categories[category] || category;
  };

  // Skeleton loader component for route cards
  const RouteCardSkeleton = () => (
    <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl overflow-hidden animate-pulse">
      <div className="p-6">
        <div className="h-6 bg-black/20 dark:bg-white/20 rounded-md mb-2"></div>
        <div className="space-y-2 mb-4">
          <div className="h-4 bg-black/10 dark:bg-white/10 rounded-md"></div>
          <div className="h-4 bg-black/10 dark:bg-white/10 rounded-md w-3/5"></div>
        </div>
        
        <div className="flex items-center gap-4 mb-4">
          <div className="h-4 bg-black/10 dark:bg-white/10 rounded-md w-20"></div>
          <div className="h-4 bg-black/10 dark:bg-white/10 rounded-md w-12"></div>
        </div>
        
        <div className="space-y-2 mb-4">
          <div className="h-4 bg-black/20 dark:bg-white/20 rounded-md w-16"></div>
          <div className="space-y-1">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="flex items-center gap-2">
                <div className="h-3 bg-blue-500/10 dark:bg-white/10 rounded-md w-4"></div>
                <div className="h-3 bg-black/10 dark:bg-white/10 rounded-md flex-1"></div>
                <div className="h-3 bg-black/10 dark:bg-white/10 rounded-md w-16"></div>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-4 border-t border-white/10 flex items-center justify-between">
          <div className="h-4 bg-black/10 dark:bg-white/10 rounded-md w-20"></div>
          <div className="h-3 bg-black/10 dark:bg-white/10 rounded-md w-24"></div>
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="pb-24">
        <section id="hero" className="flex flex-col mx-auto items-center justify-center max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 max-2xl:mt-20">
          {/* Header */}
          <div className="flex items-center justify-center gap-4 mb-8 w-full">
            <h4 className="text-4xl font-semibold dark:text-white text-center">Rotalar</h4>
          </div>

          <div className='w-full flex flex-col gap-8'>
            {/* Search and Filter - Keep active during loading */}
            <div className='flex flex-col md:flex-row gap-4'>
              {/* Search Bar */}
              <div className='dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-3 rounded-3xl flex-1'>
                <input
                  type="text"
                  placeholder="Rota adı, açıklama veya oluşturan kişiye göre ara..."
                  className="w-full p-3 bg-transparent rounded-xl dark:text-white dark:placeholder-neutral-400 placeholder-neutral-500"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  disabled={true}
                />
              </div>
              
              {/* Sort Options */}
              <div className='dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-3 rounded-3xl'>
                <select 
                  className="p-3 dark:bg-white/5 bg-black/5 rounded-xl dark:text-white w-full md:w-48"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as "az" | "za" | "views" | "date")}
                  disabled={true}
                >
                  <option value="date" className="dark:bg-neutral-900">En Yeni</option>
                  <option value="views" className="dark:bg-neutral-900">En Çok Görüntülenen</option>
                  <option value="az" className="dark:bg-neutral-900">A&#39;dan Z&#39;ye</option>
                  <option value="za" className="dark:bg-neutral-900">Z&#39;den A&#39;ya</option>
                </select>
              </div>
            </div>

            {/* Skeleton Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 3 }).map((_, index) => (
                <RouteCardSkeleton key={index} />
              ))}
            </div>
          </div>
        </section>
      </div>
    );
  }  if (error) {
    return (
       <div className="container mx-auto px-5 lg:-mt-20">
        <div className="dark:bg-red-500/20 bg-red-100 border-2 dark:border-red-500/20 border-red-100 dark:text-red-400 text-red-700 px-4 py-3 rounded-xl text-medium flex items-center gap-1">
          <CircleAlert size={20} />
          {error}
        </div>
      </div>
    );
  }
  return (
    <div className="pb-24">
      <section id="hero" className="flex flex-col mx-auto items-center justify-center max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 max-2xl:mt-20">
        {/* Header */}
        <div className="flex items-center justify-center gap-4 mb-8 w-full">
          <h4 className="text-4xl font-semibold dark:text-white text-center">Rotalar</h4>
        </div>

        <div className='w-full flex flex-col gap-8'>
          {/* Search and Filter */}
          <div className='flex flex-col md:flex-row gap-4'>
            {/* Search Bar */}
            <div className='dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-3 rounded-3xl flex-1'>
              <input
                type="text"
                placeholder="Rota adı, açıklama veya oluşturan kişiye göre ara..."
                className="w-full p-3 bg-transparent rounded-xl dark:text-white dark:placeholder-neutral-400 placeholder-neutral-500"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            {/* Sort Options */}
            <div className='dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-3 rounded-3xl'>
              <select 
                className="p-3 dark:bg-white/5 bg-black/5 rounded-xl dark:text-white w-full md:w-48"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as "az" | "za" | "views" | "date")}
              >
                <option value="date" className="dark:bg-neutral-900">En Yeni</option>
                <option value="views" className="dark:bg-neutral-900">En Çok Görüntülenen</option>
                <option value="az" className="dark:bg-neutral-900">A&#39;dan Z&#39;ye</option>
                <option value="za" className="dark:bg-neutral-900">Z&#39;den A&#39;ya</option>
              </select>
            </div>
          </div>          
          <div>
            {/* Routes Grid */}
            {filteredRoutes.length === 0 ? (
              <div className="text-center py-10">
                <MapPin className="w-12 h-12 mx-auto mb-4 text-blue-500" />
                <h3 className="text-xl font-semibold mb-2">
                  {routes.length === 0 ? "Henüz rota oluşturulmamış" : "Arama kriterlerinize uygun rota bulunamadı"}
                </h3>
                <p className="dark:text-neutral-400 text-neutral-500">
                  {routes.length === 0 
                    ? "İlk rotayı oluşturmak için harita sayfasına gidin."
                    : "Farklı arama terimleri veya filtreler deneyebilirsiniz."
                  }
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredRoutes.map((route) => (
                  <Link key={route.id} href={`/harita/rotalar/${route.id}`}>
                    <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl overflow-hidden hover:scale-105 transition-all cursor-pointer">
                      <div className="p-6">
                        <h2 className="text-xl font-semibold mb-2 line-clamp-2">
                          {route.title}
                        </h2>
                        {route.description && (
                          <p className="dark:text-neutral-400 text-neutral-500 mb-4 text-base line-clamp-3">
                            {route.description}
                          </p>
                        )}
                        
                        {/* Route Stats */}
                        <div className="flex items-center gap-4 text-sm dark:text-neutral-400 text-neutral-500 mb-4">
                          <div className="flex items-center gap-1">
                            <MapPin className="w-4 h-4" />
                            <span>{route.markers.length} durak</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Eye className="w-4 h-4" />
                            <span>{route.views}</span>
                          </div>
                        </div>
                        
                        {/* Markers Preview */}
                        <div className="space-y-2 mb-4">
                          <h4 className="text-sm font-semibold dark:text-neutral-400 text-neutral-500">Duraklar:</h4>
                          <div className="space-y-1">
                            {route.markers.slice(0, 3).map((marker, index) => (
                              <div key={marker.id} className="flex items-center gap-2 text-sm">
                                <span className="text-blue-500 font-mono">
                                  {index + 1}.
                                </span>
                                <span className="dark:text-neutral-400 text-neutral-500 truncate">
                                  {marker.title}
                                </span>
                                <span className="text-xs dark:text-neutral-400 text-neutral-500 px-2 py-1 dark:bg-white/5 bg-black/5 rounded-md">
                                  {getCategoryName(marker.category)}
                                </span>
                              </div>
                            ))}
                            {route.markers.length > 3 && (
                              <div className="text-xs dark:text-neutral-400 text-neutral-500 pl-6">
                                +{route.markers.length - 3} durak daha...
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Creator and Date */}
                        <div className="pt-4 border-t border-white/10 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Users className="w-4 h-4 dark:text-neutral-400 text-neutral-500" />
                            <span className="text-sm dark:text-neutral-400 text-neutral-500">
                              {route.user.name || 'Anonim'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 text-xs dark:text-neutral-400 text-neutral-500">
                            <Calendar className="w-3 h-3" />
                            <span>{formatDate(route.createdAt)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}