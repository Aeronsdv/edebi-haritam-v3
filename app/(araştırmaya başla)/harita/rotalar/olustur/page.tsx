"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { MarkerCategory } from '@prisma/client';
import Image from 'next/image';
import { useToast } from '@/components/ui/use-toast';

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

export default function CreateRoutePage() {
  const router = useRouter();
  const { toast } = useToast();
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
      toast({
        title: "Yetersiz işaretçi",
        description: "Lütfen en az 2 işaretçi seçin.",
        variant: "destructive",
      });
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
        toast({
          title: "Rota başarıyla oluşturuldu!",
          description: `"${formData.title}" rotası ${selectedMarkers.length} durakla başarıyla kaydedildi.`,
        });
        
        // Kısa bir gecikme ile yönlendirme yaparak kullanıcının toast'ı görmesini sağla
        setTimeout(() => {
          router.push('/harita/rotalar');
        }, 1500);
      } else {
        const error = await response.json();
        toast({
          title: "Rota oluşturulurken hata oluştu",
          description: error.message || "Beklenmeyen bir hata oluştu.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Rota oluşturulurken hata oluştu:', error);
      toast({
        title: "Bağlantı hatası",
        description: "Rota oluşturulurken bir hata oluştu. Lütfen tekrar deneyin.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };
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
  // Rota çizgisi için pozisyonları oluştur
  const polylinePositions = selectedMarkers.map(marker => [marker.lat, marker.lng]);

  return (
    <div className="container mx-auto py-8 px-4">
      <h1 className="text-4xl font-semibold text-white text-center mb-4">Rota Oluştur</h1>
      
      <form onSubmit={handleSubmit} className="space-y-6 bg-white/5 p-3 rounded-3xl">
          <div className='flex justify-between items-start gap-6 max-md:flex-col'>
            <div className='flex flex-1/4 flex-col gap-6 max-md:w-full'>
              <div>
                <label htmlFor="title" className="block text-base font-medium ">
                  Rota Başlığı
                  <span className="text-sm text-neutral-500 ml-2">
                    ({30 - (formData.title?.length || 0)} karakter kaldı)
                  </span>
                </label>
                <input
                  type="text"
                  id="title"
                  name="title"
                  required
                  value={formData.title}
                  onChange={(e) => {
                    if (e.target.value.length <= 30) {
                      handleInputChange(e);
                    }
                  }}
                  maxLength={30}
                  className="mt-2 block w-full rounded-xl border-white/5 shadow-sm p-2 border-2"
                />
              </div>

              <div>
                <label htmlFor="description" className="block text-base font-medium">
                  Rota Açıklaması
                  <span className="text-sm text-neutral-500 ml-2">
                    ({300 - (formData.description?.length || 0)} karakter kaldı)
                  </span>
                </label>
                <textarea
                  id="description"
                  name="description"
                  rows={9}
                  value={formData.description}
                  onChange={(e) => {
                    if (e.target.value.length <= 300) {
                      handleInputChange(e);
                    }
                  }}
                  maxLength={300}
                  className="mt-2 block w-full rounded-xl border-white/5 shadow-sm p-2 border-2"
                />
              </div> 
            </div>

            <div className='flex flex-col flex-3/4'>
              <label className="block text-base font-medium mb-2">Rotanıza İşaretçi Ekleyin</label>
              <div className="max-h-96 flex flex-wrap gap-2 overflow-y-auto border-2 border-white/5 rounded-xl p-2">
                {markers.length > 0 ? (
                  markers.map((marker) => (
                    <div
                      key={marker.id}
                      className={`p-2 flex-1/3 rounded cursor-pointer flex items-center ${
                        selectedMarkers.some(m => m.id === marker.id)
                          ? 'bg-blue-500'
                          : 'bg-white/5'
                      }`}
                      onClick={() => toggleMarkerSelection(marker)}
                    >                      
                      <div className="w-10 h-10 mr-2">
                        <Image
                          src={categoryIcons[marker.category].options.iconUrl}
                          alt={marker.category} 
                          className="w-full h-full"
                          width={40}
                          height={40}
                        />
                      </div>
                      <div className="flex-1">
                        <div className="font-medium">{marker.title}</div>
                        <div className="text-sm text-neutral-500 truncate">{marker.description}</div>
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
                  <div className="text-center py-4 text-neutral-500">Henüz işaretçi bulunmuyor.</div>
                )}
              </div>

              <div className="mt-2 flex items-center">
                <div className="w-4 h-4 bg-blue-500 rounded-full mr-2"></div>
                <span className="text-sm text-neutral-600">Seçilen işaretçiler ({selectedMarkers.length})</span>
              </div>
            </div>
          </div>

          <div className="flex w-full">
            <div className="h-screen w-full md:h-auto">
              <div className="text-base font-medium mb-2">Rota Önizleme</div>
              <MapContainer
                center={[41.15, 29]}
                zoom={10}
                style={{ height: "100%", minHeight: "600px",  width: "100%", borderRadius: "12px" }}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> katkısıyla Edebi Haritam tarafından hazırlandı.'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                
                <MapBounds markers={selectedMarkers} />
                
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

          <div className="flex justify-end space-x-4 pt-6">
            <button
              type="button"
              onClick={() => router.back()}
              className="px-4 py-3 font-medium bg-white text-neutral-900 rounded-xl"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={isSubmitting || selectedMarkers.length < 2}
              className="px-4 py-3 bg-blue-500 font-medium text-white rounded-xl disabled:bg-blue-500/15"
            >
              {isSubmitting ? 'Kaydediliyor...' : 'Rotayı Kaydet'}
            </button>
          </div>
      </form>
    </div>
  );
}