"use client";

import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Polyline, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { Route as RouteIcon } from "lucide-react";

interface MiniMarker {
  id: string;
  lat: number;
  lng: number;
  title: string;
}

interface MiniRouteMapProps {
  markers: MiniMarker[];
}

function MiniMapController({ markers }: { markers: MiniMarker[] }) {
  const map = useMap();

  useEffect(() => {
    if (!map || markers.length === 0) return;

    if (markers.length === 1) {
      map.setView([markers[0].lat, markers[0].lng], 13);
    } else {
      const bounds = L.latLngBounds(markers.map((m) => [m.lat, m.lng]));
      map.fitBounds(bounds, { padding: [24, 24] });
    }
  }, [map, markers]);

  return null;
}

export default function MiniRouteMap({ markers }: MiniRouteMapProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || markers.length === 0) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-blue-500/10 via-purple-500/5 to-transparent">
        <div className="h-10 w-10 rounded-2xl bg-blue-500/15 flex items-center justify-center text-blue-500">
          <RouteIcon size={20} />
        </div>
      </div>
    );
  }

  const polylinePositions = markers.map((m) => [m.lat, m.lng]);

  return (
    <div className="w-full h-full relative pointer-events-none select-none">
      <MapContainer
        center={[markers[0]?.lat || 41.015, markers[0]?.lng || 28.979]}
        zoom={12}
        dragging={false}
        touchZoom={false}
        doubleClickZoom={false}
        scrollWheelZoom={false}
        boxZoom={false}
        keyboard={false}
        zoomControl={false}
        attributionControl={false}
        style={{ height: "100%", width: "100%" }}
        className="z-0 pointer-events-none"
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; OpenStreetMap'
        />

        <MiniMapController markers={markers} />

        {/* Small numbered marker pins */}
        {markers.map((marker, index) => {
          const icon = L.divIcon({
            className: "mini-route-node",
            html: `<div style="background-color:#2563EB; color:white; border-radius:50%; width:20px; height:20px; display:flex; align-items:center; justify-content:center; font-weight:800; border:2px solid white; box-shadow:0 2px 6px rgba(0,0,0,0.35); font-size:9px;">${
              index + 1
            }</div>`,
            iconSize: [20, 20],
            iconAnchor: [10, 10],
          });

          return (
            <Marker
              key={marker.id}
              position={[marker.lat, marker.lng]}
              icon={icon}
              interactive={false}
            />
          );
        })}

        {/* Route connection polyline */}
        {markers.length > 1 && (
          <Polyline
            positions={polylinePositions as [number, number][]}
            color="#2563EB"
            weight={3}
            opacity={0.85}
            dashArray="6, 5"
          />
        )}
      </MapContainer>
    </div>
  );
}
