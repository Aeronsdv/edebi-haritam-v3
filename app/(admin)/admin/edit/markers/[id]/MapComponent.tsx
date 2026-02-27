import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css';
import 'leaflet-defaulticon-compatibility';
import { MarkerCategory } from '@prisma/client';

export interface MapComponentProps {
    selectedLocation: { lat: number, lng: number } | null;
    onLocationSelect: (lat: number, lng: number) => void;
    category?: MarkerCategory;
    center?: [number, number];
}

const categoryLabels: Record<MarkerCategory, string> = {
    [MarkerCategory.LIVING_PLACE]: 'Yaşadığı Yer',
    [MarkerCategory.BURIAL_PLACE]: 'Mezar Yeri',
    [MarkerCategory.WORKING_PLACE]: 'Çalıştığı Yer',
    [MarkerCategory.EDUCATION_RECEIVED]: 'Eğitim Aldığı Yer',
    [MarkerCategory.EDUCATION_GIVEN]: 'Eğitim Verdiği Yer'
};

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

export default function MapComponent({ selectedLocation, onLocationSelect, category, center }: MapComponentProps) {
    return (
        <MapContainer
            center={center || [41.1, 29]}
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
                    <Popup>
                        <div>
                            <p className="font-semibold">Seçilen Konum</p>
                            {category && <p className="text-xs">{categoryLabels[category]}</p>}
                            <p className="text-xs text-gray-500">
                                {selectedLocation.lat.toFixed(6)}, {selectedLocation.lng.toFixed(6)}
                            </p>
                        </div>
                    </Popup>
                </Marker>
            )}
        </MapContainer>
    );
}
