// app/routes/create/page.tsx
"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { MarkerCategory } from '@prisma/client';

interface Marker {
  id: string;
  title: string;
  description: string;
  lat: number;
  lng: number;
  category: MarkerCategory;
  image?: string;
}

interface RouteFormData {
  title: string;
  description: string;
  markerIds: string[];
}

// Kategori simgelerini tanımlayalım
const categoryIcons = {
  [MarkerCategory.LIVING_PLACE]: L.icon({
    iconUrl: '/icons/home.svg',
    iconSize: [25, 25],
  }),
  [MarkerCategory.BURIAL_PLACE]: L.icon({
    iconUrl: '/icons/tombstone.svg',
    iconSize: [25, 25],
  }),
  [MarkerCategory.WORKING_PLACE]: L.icon({
    iconUrl: '/icons/briefcase.svg',
    iconSize: [25, 25],
  }),
  [MarkerCategory.EDUCATION_RECEIVED]: L.icon({
    iconUrl: '/icons/student.svg',
    iconSize: [25, 25],
  }),
  [MarkerCategory.EDUCATION_GIVEN]: L.icon({
    iconUrl: '/icons/teacher.svg',
    iconSize: [25, 25],
  }),
};

export default function CreateRoutePage() {
  const router = useRouter();
  const [markers, setMarkers] = useState<Marker[]>([]);
  const [selectedMarkers, setSelectedMarkers] = useState<Marker[]>([]);
  const [formData, setFormData] = useState<RouteFormData>({
    title: '',
    description: '',
    markerIds: [],
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    // API'den işaretçileri çek
    const fetchMarkers = async () => {
      try {
        const response = await fetch('/api/markers');
        const data = await response.json();
        setMarkers(data);
      } catch (error) {
        console.error('İşaretçiler çekilirken hata oluştu:', error);
      }
    };

    fetchMarkers();
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const toggleMarkerSelection = (marker: Marker) => {
    if (selectedMarkers.some(m => m.id === marker.id)) {
      setSelectedMarkers(selectedMarkers.filter(m => m.id !== marker.id));
      setFormData(prev => ({
        ...prev,
        markerIds: prev.markerIds.filter(id => id !== marker.id)
      }));
    } else {
      setSelectedMarkers([...selectedMarkers, marker]);
      setFormData(prev => ({
        ...prev,
        markerIds: [...prev.markerIds, marker.id]
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (selectedMarkers.length < 2) {
      alert('Lütfen en az 2 işaretçi seçin.');
      return;
    }
    
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/routes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        router.push('/routes');
      } else {
        const error = await response.json();
        alert(`Hata: ${error.message}`);
      }
    } catch (error) {
      console.error('Rota oluşturulurken hata oluştu:', error);
      alert('Rota oluşturulurken bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Rota çizgisi için pozisyonları oluştur
  const polylinePositions = selectedMarkers.map(marker => [marker.lat, marker.lng]);

  return (
    <div className="container mx-auto py-8 px-4">
      <h1 className="text-2xl font-bold mb-6">Yeni Rota Oluştur</h1>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700">Rota Başlığı</label>
              <input
                type="text"
                id="title"
                name="title"
                required
                value={formData.title}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2 border"
              />
            </div>
            
            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700">Rota Açıklaması</label>
              <textarea
                id="description"
                name="description"
                rows={4}
                value={formData.description || ''}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2 border"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Rotanıza İşaretçi Ekleyin</label>
              <div className="max-h-96 overflow-y-auto border rounded-md p-2">
                {markers.length > 0 ? (
                  markers.map((marker) => (
                    <div
                      key={marker.id}
                      className={`p-2 mb-2 rounded cursor-pointer flex items-center ${
                        selectedMarkers.some(m => m.id === marker.id)
                          ? 'bg-blue-100 border border-blue-300'
                          : 'bg-gray-50 border border-gray-200'
                      }`}
                      onClick={() => toggleMarkerSelection(marker)}
                    >
                      <div className="w-6 h-6 mr-2">
                        <img 
                          src={`/icons/${marker.category.toLowerCase().replace('_', '-')}.svg`} 
                          alt={marker.category} 
                          className="w-full h-full"
                        />
                      </div>
                      <div className="flex-1">
                        <div className="font-medium">{marker.title}</div>
                        <div className="text-xs text-gray-500 truncate">{marker.description}</div>
                      </div>
                      <div className="w-6 text-blue-500">
                        {selectedMarkers.some(m => m.id === marker.id) && (
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-4 text-gray-500">Henüz işaretçi bulunmuyor.</div>
                )}
              </div>

              <div className="mt-2 flex items-center">
                <div className="w-4 h-4 bg-blue-500 rounded-full mr-2"></div>
                <span className="text-sm text-gray-600">Seçilen işaretçiler ({selectedMarkers.length})</span>
              </div>
            </div>
          </div>
          
          <div className="h-96 md:h-auto">
            <div className="text-sm font-medium text-gray-700 mb-1">Rota Önizleme</div>
            <MapContainer
              center={[39.9334, 32.8597]}
              zoom={6}
              style={{ height: "100%", minHeight: "400px", width: "100%" }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              
              {selectedMarkers.map((marker, index) => (
                <Marker
                  key={marker.id}
                  position={[marker.lat, marker.lng]}
                  icon={categoryIcons[marker.category]}
                >
                  <Popup>
                    <div>
                      <span className="inline-block bg-blue-500 text-white text-xs px-2 py-1 rounded-full mr-2">
                        {index + 1}
                      </span>
                      <strong>{marker.title}</strong>
                    </div>
                  </Popup>
                </Marker>
              ))}
              
              {selectedMarkers.length > 1 && (
                <Polyline 
                  positions={polylinePositions as [number, number][]} 
                  color="blue" 
                  weight={3} 
                  opacity={0.7} 
                  dashArray="5, 10"
                />
              )}
            </MapContainer>
          </div>
        </div>
        
        <div className="flex justify-end space-x-4">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-4 py-2 bg-gray-300 text-gray-800 rounded"
          >
            İptal
          </button>
          <button
            type="submit"
            disabled={isSubmitting || selectedMarkers.length < 2}
            className="px-4 py-2 bg-blue-500 text-white rounded disabled:bg-blue-300"
          >
            {isSubmitting ? 'Kaydediliyor...' : 'Rotayı Kaydet'}
          </button>
        </div>
      </form>
    </div>
  );
}