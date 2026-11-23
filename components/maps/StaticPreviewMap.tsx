"use client";

import { useEffect, useState } from "react";
import { MapContainer, TileLayer, CircleMarker, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";

type MarkerPoint = { id: string; lat: number; lng: number };

/** Tüm noktaları kadraja sığdırır (İstanbul ağırlıklı görünüm). */
function FitToMarkers({ points }: { points: MarkerPoint[] }) {
  const map = useMap();
  useEffect(() => {
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(map.getContainer());
    return () => ro.disconnect();
  }, [map]);
  useEffect(() => {
    // Uzak (İstanbul dışı) noktalar kadrajı bozmasın diye İstanbul çevresine odaklan
    const near = points.filter((p) => p.lat > 40.7 && p.lat < 41.4 && p.lng > 28.4 && p.lng < 29.6);
    const use = near.length >= 2 ? near : points;
    if (use.length >= 2) {
      map.fitBounds(use.map((p) => [p.lat, p.lng]) as [number, number][], { padding: [40, 40], maxZoom: 13 });
    }
  }, [map, points]);
  return null;
}

/**
 * Sunucudaki gerçek işaretçileri gösteren, etkileşimsiz (kaydırma/yakınlaştırma
 * kapalı) önizleme haritası. Kart arka planı olarak kullanılır.
 */
export default function StaticPreviewMap() {
  const [points, setPoints] = useState<MarkerPoint[]>([]);

  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/api/markers", { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : []))
      .then((data: { id: string; lat: number; lng: number }[]) => {
        if (Array.isArray(data)) setPoints(data.filter((m) => Number.isFinite(m.lat) && Number.isFinite(m.lng)).map(({ id, lat, lng }) => ({ id, lat, lng })));
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, []);

  return (
    <MapContainer
      center={[41.03, 28.98]}
      zoom={11}
      zoomControl={false}
      attributionControl={false}
      dragging={false}
      scrollWheelZoom={false}
      doubleClickZoom={false}
      touchZoom={false}
      boxZoom={false}
      keyboard={false}
      className="preview-map h-full w-full !bg-transparent"
    >
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <FitToMarkers points={points} />
      {points.map((p) => (
        <CircleMarker
          key={p.id}
          center={[p.lat, p.lng]}
          radius={5}
          interactive={false}
          pathOptions={{ color: "#ffffff", weight: 2, fillColor: "#5b6cf9", fillOpacity: 1 }}
        />
      ))}
    </MapContainer>
  );
}
