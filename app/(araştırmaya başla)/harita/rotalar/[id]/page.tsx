"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import BackButton from "@/components/BackButton";
import { MapPin, Users, Calendar, Eye, Route as RouteIcon, Navigation } from "lucide-react";
import { useViewIncrement } from '@/lib/hooks/useViewIncrement';
import dynamic from "next/dynamic";
import { MarkerCategory } from '@prisma/client';

// Harita bileşenini dinamik olarak import et (SSR'ı devre dışı bırak)
const MapComponent = dynamic(() => import("@/components/maps/map"), {
  ssr: false,
  loading: () => <p>Harita yükleniyor...</p>

});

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
  category: MarkerCategory;
  image?: string;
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

export default function RotaDetayPage() {
  const params = useParams();
  const routeId = params.id as string;
  const { data: session } = useSession();
  const { incrementRouteView } = useViewIncrement();
  
  const [route, setRoute] = useState<Route | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchRoute = async () => {
      try {
        const response = await fetch(`/api/routes/${routeId}`);
        if (!response.ok) {
          throw new Error('Rota bulunamadı');
        }
        const data = await response.json();
        setRoute(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Bir hata oluştu');
      } finally {
        setLoading(false);
      }
    };

    if (routeId) {
      fetchRoute();
    }
  }, [routeId]);

  // Sayfa yüklendiğinde görüntülenme sayısını artır
  useEffect(() => {
    const recordView = async () => {
      if (routeId && session?.user) {
        await incrementRouteView(routeId);
      }
    };
    
    recordView();
  }, [routeId, session, incrementRouteView]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };
  const getCategoryName = (category: MarkerCategory) => {
    const categories: { [key in MarkerCategory]: string } = {
      [MarkerCategory.LIVING_PLACE]: 'Yaşadığı Yer',
      [MarkerCategory.BURIAL_PLACE]: 'Mezar Yeri',
      [MarkerCategory.WORKING_PLACE]: 'Çalıştığı Yer',
      [MarkerCategory.EDUCATION_RECEIVED]: 'Eğitim Aldığı Yer',
      [MarkerCategory.EDUCATION_GIVEN]: 'Eğitim Verdiği Yer'
    };
    return categories[category] || category;
  };

  const getCategoryColor = (category: MarkerCategory) => {
    const colors: { [key in MarkerCategory]: string } = {
      [MarkerCategory.LIVING_PLACE]: 'bg-green-500/15 !text-green-500',
      [MarkerCategory.BURIAL_PLACE]: 'bg-gray-500/15 !text-gray-500',
      [MarkerCategory.WORKING_PLACE]: 'bg-blue-500/15 !text-blue-500',
      [MarkerCategory.EDUCATION_RECEIVED]: 'bg-yellow-500/15 !text-yellow-500',
      [MarkerCategory.EDUCATION_GIVEN]: 'bg-purple-500/15 !text-purple-500'
    };
    return colors[category] || 'bg-gray-500/15';
  };

  const openGoogleMapsDirections = () => {
    if (!route || route.markers.length === 0) return;

    // İlk marker başlangıç noktası
    const origin = `${route.markers[0].lat},${route.markers[0].lng}`;
    
    // Son marker bitiş noktası
    const destination = `${route.markers[route.markers.length - 1].lat},${route.markers[route.markers.length - 1].lng}`;
    
    // Ara duraklar (waypoints)
    const waypoints = route.markers
      .slice(1, -1) // İlk ve son marker hariç
      .map(marker => `${marker.lat},${marker.lng}`)
      .join('|');

    // Google Maps URL'si oluştur
    let googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}`;
    
    if (waypoints) {
      googleMapsUrl += `&waypoints=${waypoints}`;
    }
    
    // Yeni sekmede aç
    window.open(googleMapsUrl, '_blank');
  };

  const copyRouteCoordinates = () => {
    if (!route || route.markers.length === 0) return;

    const coordinates = route.markers
      .map((marker, index) => `${index + 1}. ${marker.title}: ${marker.lat}, ${marker.lng}`)
      .join('\n');

    navigator.clipboard.writeText(coordinates).then(() => {
      alert('Koordinatlar panoya kopyalandı!');
    });
  };
  if (loading) {
    return (
      <div className="pb-24">
        <section id="hero" className="flex flex-col mx-auto items-center justify-center max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 max-2xl:mt-20">
          <div className="flex items-center gap-4 mb-8 w-full">
            <BackButton />
            <h4 className="text-4xl font-semibold text-white">Rota Detayı</h4>
          </div>
          <div className="flex justify-center items-center h-64">
            <div className="loader text-white">Yükleniyor...</div>
          </div>
        </section>
      </div>
    );
  }
  if (error || !route) {
    return (
      <div className="pb-24">
        <section id="hero" className="flex flex-col mx-auto items-center justify-center max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 max-2xl:mt-20">
          <div className="flex items-center gap-4 mb-8 w-full">
            <BackButton />
            <h4 className="text-4xl font-semibold text-white">Rota Bulunamadı</h4>
          </div>
          <div className="bg-red-500/10 text-red-600 px-6 py-3 rounded-xl">
            {error || 'Bu rota bulunamadı veya silinmiş olabilir.'}
          </div>
        </section>
      </div>
    );
  }
  return (
    <div className="pb-24">
      <section id="hero" className="flex flex-col mx-auto items-center justify-center max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 max-2xl:mt-20">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8 w-full">
          <BackButton />
          <div>
            <h4 className="text-4xl font-semibold text-white mb-2">{route.title}</h4>
            <div className="flex items-center gap-4 text-neutral-400">
              <div className="flex items-center gap-1">
                <MapPin className="w-4 h-4" />
                <span>{route.markers.length} durak</span>
              </div>
              <div className="flex items-center gap-1">
                <Eye className="w-4 h-4" />
                <span>{route.views} görüntülenme</span>
              </div>
              <div className="flex items-center gap-1">
                <Users className="w-4 h-4" />
                <span>{route.user.name || 'Anonim'}</span>
              </div>
            </div>
          </div>
        </div>        
        <div className="w-full space-y-8">
          {/* Route Info and Markers in Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Route Info */}
            <div className="lg:col-span-1">
              <div className="rounded-3xl bg-white/5 border-2 border-white/5 backdrop-blur-3xl p-6">
                <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <RouteIcon className="w-5 h-5" />
                  Rota Bilgileri
                </h3>
                
                <div className="space-y-4">
                  {route.description && (
                    <div>
                      <h4 className="font-medium text-neutral-300 mb-2">Açıklama:</h4>
                      <p className="text-neutral-400">{route.description}</p>
                    </div>
                  )}
                  
                  <div>
                    <h4 className="font-medium text-neutral-300 mb-2">Oluşturan:</h4>
                    <p className="text-neutral-400">{route.user.name || 'Anonim'}</p>
                  </div>
                  
                  <div>
                    <h4 className="font-medium text-neutral-300 mb-2">Oluşturulma Tarihi:</h4>
                    <p className="text-neutral-400 flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      {formatDate(route.createdAt)}
                    </p>
                  </div>
                    {route.updatedAt !== route.createdAt && (
                    <div>
                      <h4 className="font-medium text-neutral-300 mb-2">Son Güncelleme:</h4>
                      <p className="text-neutral-400">{formatDate(route.updatedAt)}</p>
                    </div>
                  )}
                </div>

                {/* Google Maps Actions */}
                <div className="mt-6 pt-6 border-t border-white/10 space-y-3">
                  <button
                    onClick={openGoogleMapsDirections}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-colors font-medium"
                  >
                    <Navigation className="w-5 h-5" />
                    Yol Tarifi Al
                  </button>
                  <button
                    onClick={copyRouteCoordinates}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl transition-colors font-medium"
                  >
                    <MapPin className="w-5 h-5" />
                    Koordinatları Al
                  </button>
                </div>
              </div>
            </div>

            {/* Route Markers */}
            <div className="lg:col-span-2">
              <div className="rounded-3xl bg-white/5 border-2 border-white/5 backdrop-blur-3xl p-6">
                <div className="mb-4">
                  <h3 className="text-xl font-semibold">Rota Durakları</h3>
                  <p className="text-neutral-400 mt-1">
                    Bu rotada toplam {route.markers.length} durak bulunmaktadır
                  </p>
                </div>
                
                <div className="space-y-4 max-h-96 overflow-y-auto">
                  {route.markers.map((marker, index) => (
                    <div
                      key={marker.id}
                      className="flex items-start gap-4 p-4 bg-white/5 rounded-xl"
                    >
                      <div className="flex-shrink-0">
                        <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-sm font-bold">
                          {index + 1}
                        </div>
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-white mb-1">
                          {marker.title}
                        </h4>
                        <p className="text-neutral-400 text-sm mb-2">
                          {marker.description}
                        </p>
                          <div className="flex items-center justify-between">
                          <span className={`text-xs px-2 py-1 rounded-md ${getCategoryColor(marker.category)} font-medium`}>
                            {getCategoryName(marker.category)}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-neutral-500">
                              {marker.lat.toFixed(6)}, {marker.lng.toFixed(6)}
                            </span>
                            <button
                              onClick={() => {
                                const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${marker.lat},${marker.lng}`;
                                window.open(googleMapsUrl, '_blank');
                              }}
                              className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
                              title="Google Maps'te görüntüle"
                            >
                              🗺️
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Route Map */}
          <div className="rounded-t-3xl rounded-b-4xl bg-white/5 border-2 border-white/5 backdrop-blur-3xl overflow-hidden">
            <div className="p-6 border-white/5">
              <h3 className="text-xl font-semibold">Rota Haritası</h3>
              <p className="text-neutral-400 mt-1">
                Rotadaki durakların harita üzerindeki konumları ve güzergah
              </p>
            </div>
            <div className="p-3 pt-0">                  
                <MapComponent 
                
                markers={route.markers}
                isLoading={false}
                selectedRoute={{
                  id: route.id,
                  name: route.title,
                  description: route.description || '',
                  views: route.views,
                  markers: route.markers
                }}
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}