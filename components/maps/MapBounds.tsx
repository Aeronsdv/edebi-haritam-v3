import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';

interface MapLocation {
  lat: number;
  lng: number;
}

interface MapBoundsProps {
  markers: MapLocation[];
  padding?: [number, number];
}

export function MapBounds({ markers, padding = [50, 50] }: MapBoundsProps) {
  const map = useMap();
  
  useEffect(() => {
    if (markers.length > 0) {
      const bounds = L.latLngBounds(markers.map(marker => [marker.lat, marker.lng]));
      map.fitBounds(bounds, { padding });
    }
  }, [markers, map, padding]);

  return null;
}

export default MapBounds;