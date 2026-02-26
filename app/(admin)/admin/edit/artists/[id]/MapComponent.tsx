import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css';
import 'leaflet-defaulticon-compatibility';
import { MarkerCategory } from '@prisma/client';

export interface MarkerData {
  id?: string;
  title: string;
  description: string;
  lat: number;
  lng: number;
  category: MarkerCategory;
}

export interface MapComponentProps {
  markers: MarkerData[];
  selectedLocation: {lat: number, lng: number} | null;
  onLocationSelect: (lat: number, lng: number) => void;
}

function LocationMarker({ onLocationSelect }: { 
  onLocationSelect: (lat: number, lng: number) => void
}) {
  useMapEvents({
    click(e) {
      const { lat, lng } = e.latlng;
      onLocationSelect(lat, lng);
    }
  });

  return null;
}

export default function MapComponent({ markers, selectedLocation, onLocationSelect }: MapComponentProps) {
  return (
    <MapContainer
      center={markers.length > 0 ? [markers[0].lat, markers[0].lng] : [41.1, 29]}
      zoom={10}
      className="w-full h-full"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <LocationMarker 
        onLocationSelect={onLocationSelect} 
      />
      
      {/* Seçilen konum */}
      {selectedLocation && (
        <Marker position={selectedLocation}>
          <Popup>Seçilen Konum</Popup>
        </Marker>
      )}
      
      {/* Mevcut marker'lar */}
      {markers.map((item, index) => (
        <Marker key={item.id || index} position={[item.lat, item.lng]}>
          <Popup>
            <div>
              <p><strong>{item.title}</strong></p>
              <p>{item.description}</p>
              <p>{item.category}</p>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
