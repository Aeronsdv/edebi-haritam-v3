"use client";

import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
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
  name: string;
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

export default function MapComponent({ markers, isLoading, selectedRoute }: MapComponentProps) {
  const [, setSelectedMarker] = useState<Marker | null>(null);

  if (isLoading) {
    return <div className="flex items-center justify-center h-full">Harita yükleniyor...</div>;
  }

  // Rota için marker noktalarını ve çizgi rengi belirleme
  const routeMarkers = selectedRoute?.markers || [];
  const routePositions = routeMarkers.map(marker => [marker.lat, marker.lng] as [number, number]);
  const routeColor = '#3B82F6'; // Mavi renk

  return (
    <div className="h-[50vh] sm:h-[60vh] lg:h-[75vh] w-full">
      <MapContainer
        center={[41.1, 29]}
        zoom={11}
        style={{ height: "100%", width: "100%" }}
        className="z-1 rounded-xl sm:rounded-2xl lg:rounded-3xl"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> katkısıyla Edebi Haritam tarafından hazırlandı.'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {/* Tüm işaretçileri göster */}
        {markers.map((marker) => (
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
        <MapBounds markers={markers} />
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