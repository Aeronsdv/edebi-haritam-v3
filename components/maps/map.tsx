"use client";

import { useEffect, useRef, useState, memo } from 'react';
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

/** Kapsayıcının boyutu değişince (ör. yan panelle eşitlenince) haritayı yeniden ölçer. */
function MapResizeWatcher() {
  const map = useMap();
  useEffect(() => {
    const el = map.getContainer();
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(el);
    return () => ro.disconnect();
  }, [map]);
  return null;
}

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
  /** Listeden seçilen yer: harita oraya uçar ve açıklamasını açar */
  focusMarker?: Marker | null;
}

/** Seçilen yere yumuşakça uçar ve açılır kartını gösterir. */
function FlyToMarker({ marker, refs }: { marker?: Marker | null; refs: React.MutableRefObject<Record<string, L.Marker | null>> }) {
  const map = useMap();
  useEffect(() => {
    if (!marker) return;
    map.flyTo([marker.lat, marker.lng], Math.max(map.getZoom(), 15), { duration: 0.9 });
    const t = setTimeout(() => refs.current[marker.id]?.openPopup(), 950);
    return () => clearTimeout(t);
  }, [marker, map, refs]);
  return null;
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

function MapComponent({ markers, isLoading, selectedRoute, onEditMarker, onDeleteMarker, onMarkerClick, focusMarker }: MapComponentProps) {
  const markerRefs = useRef<Record<string, L.Marker | null>>({});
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
    <div className="flex size-full min-h-[50vh] items-center justify-center bg-black/[0.04] dark:bg-white/[0.04]">
      <span className="glass flex items-center gap-2.5 rounded-full px-4 py-2 text-[13.5px] font-medium text-neutral-600 dark:text-neutral-300">
        <span className="size-4 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" /> Harita yükleniyor…
      </span>
    </div>
  );

  if (isLoading) {
    return <MapSkeleton />;
  }

  // Rota için marker noktalarını ve çizgi rengi belirleme
  const routeMarkers = selectedRoute?.markers || [];
  const routePositions = routeMarkers.map(marker => [marker.lat, marker.lng] as [number, number]);
  const routeColor = '#4552e6'; // Sitenin mavi vurgusu

  return (
    <div className="relative size-full">
      <MapContainer
        center={[41.1, 29]}
        zoom={11}
        className="z-0 size-full"
        preferCanvas={true}
        zoomControl={false}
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
            ref={(r) => {
              markerRefs.current[marker.id] = r;
            }}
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
                    <span className="absolute bottom-2 left-2.5 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-neutral-800 backdrop-blur-md">
                      {categoryLabels[marker.category] || marker.category}
                    </span>
                  </div>
                ) : (
                  <div className="px-3.5 pb-0 pt-3.5">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-neutral-500">
                      {categoryLabels[marker.category] || marker.category}
                    </span>
                  </div>
                )}

                {/* Details Section */}
                <div className="p-3.5 space-y-1.5">
                  <h3 className="text-[15px] font-semibold leading-snug tracking-[-0.01em] text-neutral-900 dark:text-white">
                    {marker.title}
                  </h3>
                  {marker.description && (
                    <p className="line-clamp-3 text-[13px] leading-relaxed text-neutral-600 dark:text-neutral-300">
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
                          className="flex h-8 flex-1 cursor-pointer items-center justify-center gap-1 rounded-full bg-black/[0.05] text-[12px] font-medium text-neutral-800 hover:bg-black/[0.08] dark:bg-white/[0.1] dark:text-white"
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
                          className="flex h-8 flex-1 cursor-pointer items-center justify-center gap-1 rounded-full bg-red-500/10 text-[12px] font-medium text-red-600 hover:bg-red-500/15"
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
        <MapResizeWatcher />
        <FlyToMarker marker={focusMarker} refs={markerRefs} />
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
                  html: `<div class="flex size-6 items-center justify-center rounded-full border-2 border-white bg-blue-600 text-[11px] font-semibold text-white shadow-md">${index + 1}</div>`,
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
                      <span className="flex size-5 items-center justify-center rounded-full bg-blue-600 text-[10px] font-semibold text-white">
                        {index + 1}
                      </span>
                      <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-neutral-500">
                        {index + 1}. durak
                      </span>
                    </div>
                    <h3 className="text-[15px] font-semibold leading-snug text-neutral-900 dark:text-white">
                      {marker.title}
                    </h3>
                    {marker.description && (
                      <p className="line-clamp-2 text-[13px] leading-relaxed text-neutral-600 dark:text-neutral-300">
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
    prevProps.selectedRoute?.id === nextProps.selectedRoute?.id &&
    prevProps.focusMarker === nextProps.focusMarker &&
    prevProps.markers === nextProps.markers
  );
});