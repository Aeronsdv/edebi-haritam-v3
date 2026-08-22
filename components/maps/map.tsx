"use client";

import { useEffect, useState, memo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, Tooltip, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css';
import 'leaflet-defaulticon-compatibility';
import L from 'leaflet';
import { MarkerCategory } from '@prisma/client';
import Image from 'next/image';
import { useSession } from 'next-auth/react';
import { Pencil, Trash2 } from 'lucide-react';
import { useViewIncrement } from '@/lib/hooks/useViewIncrement';

// Kategori simgelerini tanımlayalım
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

const categoryLabels: Record<string, string> = {
  LIVING_PLACE: 'Yaşadığı Yer',
  BURIAL_PLACE: 'Defnedildiği Yer',
  WORKING_PLACE: 'Çalıştığı Yer',
  EDUCATION_RECEIVED: 'Eğitim Aldığı Yer',
  EDUCATION_GIVEN: 'Eğitim Verdiği Yer',
};

const categoryBadgeStyles: Record<string, string> = {
  LIVING_PLACE: 'dark:bg-blue-500/20 bg-blue-100 dark:text-blue-300 text-blue-700 dark:border-blue-500/30 border-blue-200',
  BURIAL_PLACE: 'dark:bg-neutral-500/20 bg-neutral-200 dark:text-neutral-300 text-neutral-700 dark:border-neutral-500/30 border-neutral-300',
  WORKING_PLACE: 'dark:bg-emerald-500/20 bg-emerald-100 dark:text-emerald-300 text-emerald-700 dark:border-emerald-500/30 border-emerald-200',
  EDUCATION_RECEIVED: 'dark:bg-purple-500/20 bg-purple-100 dark:text-purple-300 text-purple-700 dark:border-purple-500/30 border-purple-200',
  EDUCATION_GIVEN: 'dark:bg-amber-500/20 bg-amber-100 dark:text-amber-300 text-amber-700 dark:border-amber-500/30 border-amber-200',
};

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

interface MapComponentProps {
  markers: Marker[];
  isLoading: boolean;
  selectedRoute: Route | null;
  onEditMarker?: (marker: Marker) => void;
  onDeleteMarker?: (markerId: string) => void;
  onMarkerClick?: (marker: Marker) => void;
}

// Harita sınırlarını ayarlayan yardımcı bileşen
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

function MapComponent({ markers, isLoading, selectedRoute, onEditMarker, onDeleteMarker, onMarkerClick }: MapComponentProps) {
  const { data: session } = useSession();
  const isAdmin = (session?.user as any)?.isAdmin || false;
  const [, setSelectedMarker] = useState<Marker | null>(null);
  const [visibleMarkers, setVisibleMarkers] = useState<Marker[]>([]);
  const { incrementMarkerView } = useViewIncrement();

  // Optimize marker rendering - only show visible markers when there are many
  useEffect(() => {
    if (markers.length > 100) {
      // For large datasets, implement viewport-based filtering
      setVisibleMarkers(markers.slice(0, 50)); // Limit to first 50 for now
    } else {
      setVisibleMarkers(markers);
    }
  }, [markers]);

  // Map skeleton loader component
  const MapSkeleton = () => (
    <div className="w-full h-full relative rounded-3xl overflow-hidden">
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-black/10 dark:bg-white/10"></div>
        
        {/* Loading overlay */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="bg-white dark:bg-black px-6 py-3 rounded-2xl shadow-lg">
            <div className="flex items-center gap-3">
              <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
              <span className="text-gray-700 dark:text-gray-300 font-medium">Harita yükleniyor...</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  if (isLoading) {
    return <MapSkeleton />;
  }

  // Rota için marker noktalarını ve çizgi rengi belirleme
  const routeMarkers = selectedRoute?.markers || [];
  const routePositions = routeMarkers.map(marker => [marker.lat, marker.lng] as [number, number]);
  const routeColor = '#3B82F6'; // Mavi renk

  return (
    <div className="h-[50vh] sm:h-[60vh] lg:h-[75vh] w-full relative">
      <MapContainer
        center={[41.1, 29]}
        zoom={11}
        style={{ height: "100%", width: "100%" }}
        className="z-0 rounded-3xl"
        preferCanvas={true}
        zoomControl={true}
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> katkısıyla Edebi Haritam tarafından hazırlandı.'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={18}
          tileSize={256}
          updateWhenIdle={false}
          updateWhenZooming={false}
          keepBuffer={2}
        />
        
        {/* Tüm işaretçileri göster - optimized rendering */}
        {visibleMarkers.map((marker) => (
          <Marker
            key={marker.id}
            position={[marker.lat, marker.lng]}
            icon={categoryIcons[marker.category]}
            eventHandlers={{
              click: () => {
                setSelectedMarker(marker);
                incrementMarkerView(marker.id);
                onMarkerClick?.(marker);
              },
            }}
          >
            <Tooltip permanent direction="bottom" offset={[0, 10]} className="leaflet-marker-label">
              {marker.title}
            </Tooltip>
            <Popup>
              <div className="w-[270px] font-sans overflow-hidden">
                {/* Visual Header Image if exists */}
                {marker.image ? (
                  <div className="relative w-full h-32 bg-neutral-100 dark:bg-neutral-900 overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={marker.image}
                      alt={marker.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                    <span className={`absolute bottom-2 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border backdrop-blur-md ${categoryBadgeStyles[marker.category] || 'bg-blue-500/20 text-blue-600'}`}>
                      {categoryLabels[marker.category] || marker.category}
                    </span>
                  </div>
                ) : (
                  <div className="pt-3.5 px-3.5 pb-1 flex items-center justify-between">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${categoryBadgeStyles[marker.category] || 'bg-blue-500/20 text-blue-600'}`}>
                      {categoryLabels[marker.category] || marker.category}
                    </span>
                  </div>
                )}

                {/* Details Section */}
                <div className="p-3.5 space-y-1.5">
                  <h3 className="text-sm font-bold text-neutral-900 dark:text-white leading-snug tracking-tight">
                    {marker.title}
                  </h3>
                  {marker.description && (
                    <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed line-clamp-3">
                      {marker.description}
                    </p>
                  )}

                  {/* Admin Action Buttons */}
                  {isAdmin && (onEditMarker || onDeleteMarker) && (
                    <div className="mt-3 pt-2.5 border-t border-neutral-200/60 dark:border-neutral-800 flex items-center gap-2">
                      {onEditMarker && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditMarker(marker);
                          }}
                          className="flex-1 h-7 rounded-lg dark:bg-blue-500/20 bg-blue-50 dark:hover:bg-blue-500/30 hover:bg-blue-100 dark:text-blue-300 text-blue-700 text-[11px] font-semibold flex items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer border border-blue-500/20"
                        >
                          <Pencil className="w-3 h-3" />
                          Düzenle
                        </button>
                      )}
                      {onDeleteMarker && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteMarker(marker.id);
                          }}
                          className="flex-1 h-7 rounded-lg dark:bg-red-500/20 bg-red-50 dark:hover:bg-red-500/30 hover:bg-red-100 dark:text-red-300 text-red-700 text-[11px] font-semibold flex items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer border border-red-500/20"
                        >
                          <Trash2 className="w-3 h-3" />
                          Sil
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
        <MapBounds markers={visibleMarkers} />
        {/* Seçilen rota varsa, noktaları çizgi ile birleştir */}
        {selectedRoute && routePositions.length > 1 && (
          <>
            <Polyline 
              positions={routePositions}
              pathOptions={{ color: routeColor, weight: 5, opacity: 0.7 }}
            />
            
            {/* Rota işaretçilerini öne çıkar ve numaralandır */}
            {routeMarkers.map((marker, index) => (
              <Marker
                key={`route-${marker.id}`}
                position={[marker.lat, marker.lng]}
                icon={L.divIcon({
                  className: 'custom-route-marker',
                  html: `<div style="background-color:${routeColor}; color:white; border-radius:50%; width:24px; height:24px; display:flex; align-items:center; justify-content:center; font-weight:bold; border:2px solid white">${index + 1}</div>`,
                  iconSize: [24, 24],
                  iconAnchor: [12, 12]
                })}
                eventHandlers={{
                  click: () => {
                    incrementMarkerView(marker.id);
                    onMarkerClick?.(marker);
                  },
                }}
              >
                <Tooltip permanent direction="bottom" offset={[0, 10]} className="leaflet-marker-label">
                  {marker.title}
                </Tooltip>
                <Popup>
                  <div className="w-[260px] p-3.5 space-y-1.5 font-sans">
                    <div className="flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center">
                        {index + 1}
                      </span>
                      <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                        Rota Noktası #{index + 1}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-neutral-900 dark:text-white leading-snug">
                      {marker.title}
                    </h3>
                    {marker.description && (
                      <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed line-clamp-2">
                        {marker.description}
                      </p>
                    )}
                  </div>
                </Popup>
              </Marker>
            ))}
            
            {/* Harita sınırlarını rota noktalarına göre ayarla */}
            <MapBounds markers={routeMarkers} />
          </>
        )}
      </MapContainer>
    </div>
  );
}

// Memo ile optimize edilmiş export
export default memo(MapComponent, (prevProps, nextProps) => {
  return (
    prevProps.isLoading === nextProps.isLoading &&
    prevProps.markers.length === nextProps.markers.length &&
    prevProps.selectedRoute?.id === nextProps.selectedRoute?.id
  );
});