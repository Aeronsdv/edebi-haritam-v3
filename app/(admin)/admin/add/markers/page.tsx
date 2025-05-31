"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { MarkerCategory } from '@prisma/client';
import L from 'leaflet';

interface MarkerFormData {
  title: string;
  description: string;
  lat: number;
  lng: number;
  category: MarkerCategory;
  image?: string;
}

export default function CreateMarkerPage() {
  const [categoryIcons, setCategoryIcons] = useState<{ [key in MarkerCategory]?: L.Icon }>({});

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
  const router = useRouter();
  const [formData, setFormData] = useState<MarkerFormData>({
    title: '',
    description: '',
    lat: 41.1,
    lng: 29,
    category: MarkerCategory.LIVING_PLACE,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [route, setRoute] = useState(true);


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
      const response = await fetch('/api/admin/markers/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        if (route) {
          router.refresh();
          setFormData({
            title: '',
            description: '',
            lat: 41.1,
            lng: 29,
            category: MarkerCategory.LIVING_PLACE,
          });
        } else {
          router.push('/harita');
        }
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
    <div className="container mx-auto py-8 px-4">
      <h1 className="text-2xl font-bold mb-6">Yeni İşaretçi Oluştur</h1>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700">Başlık</label>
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
              <label htmlFor="description" className="block text-sm font-medium text-gray-700">Açıklama</label>
              <textarea
                id="description"
                name="description"
                rows={4}
                required
                value={formData.description}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2 border"
              />
            </div>
            
            <div>
              <label htmlFor="category" className="block text-sm font-medium text-gray-700">Kategori</label>
              <select
                id="category"
                name="category"
                required
                value={formData.category}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2 border"
              >
                <option value={MarkerCategory.LIVING_PLACE}>Yaşadığı Yer</option>
                <option value={MarkerCategory.BURIAL_PLACE}>Defnedildiği Yer</option>
                <option value={MarkerCategory.WORKING_PLACE}>Çalıştığı Yer</option>
                <option value={MarkerCategory.EDUCATION_RECEIVED}>Eğitim Aldığı Yer</option>
                <option value={MarkerCategory.EDUCATION_GIVEN}>Eğitim Verdiği Yer</option>
              </select>
            </div>
            
            <div>
              <label htmlFor="image" className="block text-sm font-medium text-gray-700">Resim URL (isteğe bağlı)</label>
              <input
                type="text"
                id="image"
                name="image"
                value={formData.image || ''}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2 border"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700">Koordinatlar</label>
              <div className="grid grid-cols-2 gap-4 mt-1">
                <div>
                  <label htmlFor="lat" className="block text-xs text-gray-500">Enlem</label>
                  <input
                    type="number"
                    id="lat"
                    name="lat"
                    step="any"
                    required
                    value={formData.lat}
                    onChange={handleInputChange}
                    className="block w-full rounded-md border-gray-300 shadow-sm p-2 border"
                  />
                </div>
                <div>
                  <label htmlFor="lng" className="block text-xs text-gray-500">Boylam</label>
                  <input
                    type="number"
                    id="lng"
                    name="lng"
                    step="any"
                    required
                    value={formData.lng}
                    onChange={handleInputChange}
                    className="block w-full rounded-md border-gray-300 shadow-sm p-2 border"
                  />
                </div>
              </div>
              <p className="text-sm text-gray-500 mt-1">Haritaya tıklayarak konum seçebilirsiniz.</p>
            </div>
          </div>
          
          <div className="h-96 md:h-auto">
            <div className="text-sm font-medium text-gray-700 mb-1">Konum Seçimi</div>
            <MapContainer
              center={[formData.lat, formData.lng]}
              zoom={10}
              style={{ height: "100%", minHeight: "400px", width: "100%" }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <LocationMarker />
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
            disabled={isSubmitting}
            className="px-4 py-2 bg-blue-500 text-white rounded disabled:bg-blue-300"
          >
            {isSubmitting ? 'Kaydediliyor...' : 'Kaydet'}
          </button>
          <button
            type="button"
            onClick={() => setRoute(!route)}
            className="px-4 py-2 bg-green-500 text-white rounded disabled:bg-green-300"
          >
            {route ? 'Yeniden oluşturmayı kapat' : 'Yeniden oluşturmayı aç'}
          </button>
        </div>
      </form>
    </div>
  );
}