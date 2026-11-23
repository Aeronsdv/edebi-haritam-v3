"use client";

/**
 * Sanatçı detayındaki küçük konum haritası.
 * Leaflet `window` gerektirdiği için sayfaya yalnızca `dynamic(..., { ssr: false })` ile yüklenir.
 */

import { useEffect } from "react";
import L from "leaflet";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";

export interface ArtistMapMarker {
  id: string;
  title: string;
  description: string;
  lat: number;
  lng: number;
  category: string;
}

const ICONS: Record<string, string> = {
  LIVING_PLACE: "/icons/home.svg",
  BURIAL_PLACE: "/icons/tombstone.svg",
  WORKING_PLACE: "/icons/briefcase.svg",
  EDUCATION_RECEIVED: "/icons/student.svg",
  EDUCATION_GIVEN: "/icons/teacher.svg",
};

const iconCache: Record<string, L.Icon> = {};
function iconFor(category: string) {
  const url = ICONS[category] ?? ICONS.LIVING_PLACE;
  return (iconCache[url] ??= L.icon({ iconUrl: url, iconSize: [30, 30] }));
}

function FitBounds({ markers }: { markers: ArtistMapMarker[] }) {
  const map = useMap();
  useEffect(() => {
    if (markers.length) map.fitBounds(L.latLngBounds(markers.map((m) => [m.lat, m.lng] as [number, number])), { padding: [40, 40], maxZoom: 14 });
  }, [markers, map]);
  return null;
}

export default function ArtistLocationsMap({
  markers,
  labels,
  onMarkerClick,
}: {
  markers: ArtistMapMarker[];
  labels: Record<string, string>;
  onMarkerClick?: (id: string) => void;
}) {
  if (!markers.length) return null;
  return (
    <MapContainer center={[markers[0].lat, markers[0].lng]} zoom={11} className="z-0 size-full" preferCanvas zoomControl={false} scrollWheelZoom={false}>
      <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={18} />
      {markers.map((m, i) => (
        <Marker key={m.id || i} position={[m.lat, m.lng]} icon={iconFor(m.category)} eventHandlers={{ click: () => m.id && onMarkerClick?.(m.id) }}>
          <Popup>
            <div className="w-[240px] space-y-1.5 p-1 font-sans">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">{labels[m.category] ?? m.category}</p>
              <p className="text-[13px] font-semibold leading-snug text-neutral-900">{m.title}</p>
              {m.description && <p className="line-clamp-3 text-[12px] leading-relaxed text-neutral-600">{m.description}</p>}
            </div>
          </Popup>
        </Marker>
      ))}
      <FitBounds markers={markers} />
    </MapContainer>
  );
}
