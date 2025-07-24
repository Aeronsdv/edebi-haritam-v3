"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { MarkerCategory } from '@prisma/client';
import L from 'leaflet';
import BackButton from '@/components/BackButton';

interface MarkerFormData {
  title: string;
  description: string;
  lat: number;
  lng: number;
  category: MarkerCategory;
  image?: string;
  artistId?: string;
}

interface Artist {
  id: string;
  name: string;
}

export default function CreateMarkerPage() {
  const router = useRouter();
  const [categoryIcons, setCategoryIcons] = useState<{ [key in MarkerCategory]?: L.Icon }>({});
  const [artists, setArtists] = useState<Artist[]>([]);
  const [loadingArtists, setLoadingArtists] = useState(true);
  
  const [formData, setFormData] = useState<MarkerFormData>({
    title: '',
    description: '',
    lat: 41.1,
    lng: 29,
    category: MarkerCategory.LIVING_PLACE,
    artistId: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const icons = {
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
    setCategoryIcons(icons);
  }, []);

  // Artists'i yükle
  useEffect(() => {
    const fetchArtists = async () => {
      try {
        const response = await fetch('/api/artists/list');
        if (response.ok) {
          const data = await response.json();
          setArtists(data);
        }
      } catch (error) {
        console.error('Artists yüklenirken hata:', error);
      } finally {
        setLoadingArtists(false);
      }
    };
    
    fetchArtists();
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const LocationMarker = () => {
    useMapEvents({
      click(e) {
        setFormData((prev) => ({
          ...prev,
          lat: e.latlng.lat,
          lng: e.latlng.lng,
        }));
      },
    });

    return formData.lat && formData.lng ? (
      <Marker 
        position={[formData.lat, formData.lng]} 
        icon={categoryIcons[formData.category]}
      />
    ) : null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const dataToSubmit = { ...formData };
      // Eğer artistId boş string ise null olarak gönder
      if (!dataToSubmit.artistId) {
        dataToSubmit.artistId = undefined;
      }

      const response = await fetch('/api/admin/markers/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(dataToSubmit),
      });

      if (response.ok) {
        router.push('/admin/manage/markers');
      } else {
        const error = await response.json();
        alert(`Hata: ${error.message}`);
      }
    } catch (error) {
      console.error('İşaretçi oluşturulurken hata oluştu:', error);
      alert('İşaretçi oluşturulurken bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col mx-auto items-center justify-center max-w-[98.6rem] max-sm:pl-5 max-sm:pr-5 pb-24">
      <div className='flex items-center mb-6'>
        <BackButton />
        <h1 className='text-4xl font-semibold mx-4'>Yeni Marker Oluştur</h1>
      </div>
      
      <form onSubmit={handleSubmit} className="bg-neutral-900 p-6 rounded-3xl gap-6 flex flex-col w-full">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            {/* Artist Seçimi */}
            <div>
              <label htmlFor="artistId" className="block text-sm font-medium text-white mb-2">
                Sanatçı (Opsiyonel)
              </label>
              <select
                id="artistId"
                name="artistId"
                value={formData.artistId || ''}
                onChange={handleInputChange}
                disabled={loadingArtists}
                className="w-full p-3 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="" className="bg-neutral-900">
                  {loadingArtists ? 'Yükleniyor...' : 'Sanatçı seçin (opsiyonel)'}
                </option>
                {artists.map((artist) => (
                  <option key={artist.id} value={artist.id} className="bg-neutral-900">
                    {artist.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="title" className="block text-sm font-medium text-white mb-2">
                Başlık *
              </label>
              <input
                type="text"
                id="title"
                name="title"
                required
                value={formData.title}
                onChange={handleInputChange}
                className="w-full p-3 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Marker başlığı"
              />
            </div>
            
            <div>
              <label htmlFor="description" className="block text-sm font-medium text-white mb-2">
                Açıklama *
              </label>
              <textarea
                id="description"
                name="description"
                rows={4}
                required
                value={formData.description}
                onChange={handleInputChange}
                className="w-full p-3 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Marker açıklaması"
              />
            </div>
            
            <div>
              <label htmlFor="category" className="block text-sm font-medium text-white mb-2">
                Kategori *
              </label>
              <select
                id="category"
                name="category"
                required
                value={formData.category}
                onChange={handleInputChange}
                className="w-full p-3 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value={MarkerCategory.LIVING_PLACE} className="bg-neutral-900">Yaşadığı Yer</option>
                <option value={MarkerCategory.BURIAL_PLACE} className="bg-neutral-900">Defnedildiği Yer</option>
                <option value={MarkerCategory.WORKING_PLACE} className="bg-neutral-900">Çalıştığı Yer</option>
                <option value={MarkerCategory.EDUCATION_RECEIVED} className="bg-neutral-900">Eğitim Aldığı Yer</option>
                <option value={MarkerCategory.EDUCATION_GIVEN} className="bg-neutral-900">Eğitim Verdiği Yer</option>
              </select>
            </div>
            
            <div>
              <label htmlFor="image" className="block text-sm font-medium text-white mb-2">
                Resim URL (opsiyonel)
              </label>
              <input
                type="text"
                id="image"
                name="image"
                value={formData.image || ''}
                onChange={handleInputChange}
                className="w-full p-3 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="https://example.com/image.jpg"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-white mb-2">Koordinatlar</label>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="lat" className="block text-xs text-gray-400 mb-1">Enlem</label>
                  <input
                    type="number"
                    id="lat"
                    name="lat"
                    step="any"
                    required
                    value={formData.lat}
                    onChange={handleInputChange}
                    className="w-full p-3 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="lng" className="block text-xs text-gray-400 mb-1">Boylam</label>
                  <input
                    type="number"
                    id="lng"
                    name="lng"
                    step="any"
                    required
                    value={formData.lng}
                    onChange={handleInputChange}
                    className="w-full p-3 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <p className="text-sm text-gray-400 mt-2">Haritaya tıklayarak konum seçebilirsiniz.</p>
            </div>
          </div>
          
          <div className="h-96 lg:h-auto">
            <div className="text-sm font-medium text-white mb-2">Konum Seçimi</div>
            <div className="w-full h-[500px] rounded-xl overflow-hidden border border-white/10">
              <MapContainer
                center={[formData.lat, formData.lng]}
                zoom={10}
                style={{ height: "100%", width: "100%" }}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <LocationMarker />
              </MapContainer>
            </div>
          </div>
        </div>
        
        <div className="flex justify-end space-x-4 pt-4">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-6 py-3 bg-gray-600 text-white rounded-xl hover:bg-gray-700 transition-all"
          >
            İptal
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:bg-blue-400 transition-all"
          >
            {isSubmitting ? 'Kaydediliyor...' : 'Marker Oluştur'}
          </button>
        </div>
      </form>
    </div>
  );
}