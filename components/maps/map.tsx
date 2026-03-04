"use client";

import { useEffect, useState, memo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, Tooltip, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css';
import 'leaflet-defaulticon-compatibility';
import L from 'leaflet';
import { MarkerCategory } from '@prisma/client';
import Image from 'next/image';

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

function MapComponent({ markers, isLoading, selectedRoute }: MapComponentProps) {
  const [, setSelectedMarker] = useState<Marker | null>(null);
  const [visibleMarkers, setVisibleMarkers] = useState<Marker[]>([]);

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
        className="z-0 rounded-xl sm:rounded-2xl lg:rounded-3xl"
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
              },
            }}
          >
            <Tooltip permanent direction="bottom" offset={[0, 10]} className="leaflet-marker-label">
              {marker.title}
            </Tooltip>
            <Popup className="leaflet-popup-mobile">
              <div className="max-w-xs">
                <h3 className="text-base sm:text-lg font-bold mb-2">{marker.title}</h3>
                <p className="text-sm mb-3 line-clamp-3">{marker.description}</p>
                {marker.image && (
                  <Image 
                    src={marker.image} 
                    alt={marker.title} 
                    className="mt-2 max-w-full h-auto rounded"
                    style={{ maxHeight: "120px" }}
                    width={120}
                    height={120}
                    loading="lazy"
                    placeholder="blur"
                    blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknywtN9VzG0ku4V+zY01Y0tJDMN+8sPt2LYoyJ5vMlQeZ9h78v8AQnq8IjHDlPpuEYLyFAF8/wDBY7MU5LlT/9k="
                  />
                )}
                <button
                  className="mt-3 px-3 py-2 text-sm bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors w-full"
                  onClick={() => window.location.href = `/markers/${marker.id}`}
                >
                  Detayları Görüntüle
                </button>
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
              >
                <Tooltip permanent direction="bottom" offset={[0, 10]} className="leaflet-marker-label">
                  {marker.title}
                </Tooltip>
                <Popup className="leaflet-popup-mobile">
                  <div className="max-w-xs">
                    <span className="text-xs sm:text-sm font-semibold text-blue-600 mb-1 block">Rota Noktası #{index + 1}</span>
                    <h3 className="text-base sm:text-lg font-bold mb-2">{marker.title}</h3>
                    <p className="text-sm line-clamp-2">{marker.description}</p>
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