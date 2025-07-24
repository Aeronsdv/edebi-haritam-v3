'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import { Save, X, Languages, ImageIcon } from 'lucide-react';
import dynamic from 'next/dynamic';
import L from 'leaflet';
import { MarkerCategory } from '@prisma/client';
import 'leaflet/dist/leaflet.css';
import 'leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css';
import 'leaflet-defaulticon-compatibility';
import { useMap } from 'react-leaflet';

const MapContainer = dynamic(
  () => import('react-leaflet').then((mod) => mod.MapContainer),
  { ssr: false }
);

const TileLayer = dynamic(
  () => import('react-leaflet').then((mod) => mod.TileLayer),
  { ssr: false }
);

const Marker = dynamic(
  () => import('react-leaflet').then((mod) => mod.Marker),
  { ssr: false }
);

const Popup = dynamic(
  () => import('react-leaflet').then((mod) => mod.Popup),
  { ssr: false }
);

// Dynamic Map Component
const DynamicMap = dynamic(
  () => Promise.resolve(({ markers, selectedLocation, onLocationSelect }: {
    markers: Array<{
      id?: string;
      lat: number;
      lng: number;
      category: MarkerCategory;
      title: string;
      description: string;
    }>;
    selectedLocation: { lat: number; lng: number } | null;
    onLocationSelect: (lat: number, lng: number) => void;
  }) => {
    const MapClickHandler = ({ onMapClick }: { onMapClick: (e: L.LeafletMouseEvent) => void }) => {
      const map = useMap();
      
      useEffect(() => {
        map.on('click', onMapClick);
        return () => {
          map.off('click', onMapClick);
        };
      }, [map, onMapClick]);

      return null;
    };

    return (
      <MapContainer
        center={markers.length > 0 ? [markers[0].lat, markers[0].lng] : [41.1, 29]}
        zoom={10}
        style={{ height: "100%", width: "100%" }}
        className="rounded-xl"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {markers.map((marker, index) => (
          <Marker
            key={marker.id || index}
            position={[marker.lat, marker.lng]}
            icon={categoryIcons[marker.category]}
          >
            <Popup>
              <div>
                <p className="font-medium">{marker.title}</p>
                <p className="text-sm text-gray-600">{marker.description}</p>
                <p className="text-xs text-gray-500 mt-1">
                  {marker.lat.toFixed(4)}, {marker.lng.toFixed(4)}
                </p>
              </div>
            </Popup>
          </Marker>
        ))}
        {selectedLocation && (
          <Marker
            position={[selectedLocation.lat, selectedLocation.lng]}
            icon={L.icon({
              iconUrl: '/icons/marker-plus.svg',
              iconSize: [30, 30],
              iconAnchor: [15, 30],
              popupAnchor: [0, -30]
            })}
          >
            <Popup>
              <div>
                <p className="text-sm">Yeni marker konumu</p>
                <p className="text-xs text-gray-500">
                  {selectedLocation.lat.toFixed(4)}, {selectedLocation.lng.toFixed(4)}
                </p>
              </div>
            </Popup>
          </Marker>
        )}
        <MapClickHandler 
          onMapClick={(e) => {
            const { lat, lng } = e.latlng;
            onLocationSelect(lat, lng);
          }} 
        />
      </MapContainer>
    );
  }),
  { ssr: false }
);

// Kategori simgeleri
const getIconPath = (category: MarkerCategory) => {
  switch (category) {
    case MarkerCategory.LIVING_PLACE: return '/icons/home.svg';
    case MarkerCategory.BURIAL_PLACE: return '/icons/tombstone.svg';
    case MarkerCategory.WORKING_PLACE: return '/icons/briefcase.svg';
    case MarkerCategory.EDUCATION_RECEIVED: return '/icons/student.svg';
    case MarkerCategory.EDUCATION_GIVEN: return '/icons/teacher.svg';
    default: return '/icons/home.svg';
  }
};

const categoryIcons = {
  [MarkerCategory.LIVING_PLACE]: L.icon({
    iconUrl: getIconPath(MarkerCategory.LIVING_PLACE),
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    popupAnchor: [0, -30]
  }),
  [MarkerCategory.BURIAL_PLACE]: L.icon({
    iconUrl: getIconPath(MarkerCategory.BURIAL_PLACE),
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    popupAnchor: [0, -30]
  }),
  [MarkerCategory.WORKING_PLACE]: L.icon({
    iconUrl: getIconPath(MarkerCategory.WORKING_PLACE),
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    popupAnchor: [0, -30]
  }),
  [MarkerCategory.EDUCATION_RECEIVED]: L.icon({
    iconUrl: getIconPath(MarkerCategory.EDUCATION_RECEIVED),
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    popupAnchor: [0, -30]
  }),
  [MarkerCategory.EDUCATION_GIVEN]: L.icon({
    iconUrl: getIconPath(MarkerCategory.EDUCATION_GIVEN),
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    popupAnchor: [0, -30]
  }),
};

interface MapLocation {
  lat: number;
  lng: number;
  category: MarkerCategory;
}

interface MarkerData {
  id?: string;
  title: string;
  description: string;
  lat: number;
  lng: number;
  category: MarkerCategory;
}

interface Artist {
  id: string;
  name: string;
  image: string;
  gallery: string[];
  content_tr: string;
  content_en: string;
  content_edb: string;
  content_edb_en: string;
  map: MapLocation[];
  markers?: MarkerData[];
  source: Array<{source: string; source_des?: string}> | string;
  isPublished: boolean;
  lastUpdateUser: {
    userId: string;
    userName: string;
  };
  books?: Book[];
}

interface Book {
  id: string;
  name: string;
  artistId: string;
}

// Map bounds helper component
function MapBounds({ markers }: { markers: MapLocation[] }) {
  const map = useMap();
  
  useEffect(() => {
    if (markers.length > 0) {
      const bounds = L.latLngBounds(markers.map(marker => [marker.lat, marker.lng]));
      map.fitBounds(bounds);
    }
  }, [markers, map]);

  return null;
}

// Map click handler component
function MapClickHandler({ onMapClick }: { onMapClick: (e: L.LeafletMouseEvent) => void }) {
  const map = useMap();
  
  useEffect(() => {
    map.on('click', onMapClick);
    return () => {
      map.off('click', onMapClick);
    };
  }, [map, onMapClick]);

  return null;
}

export default function ArtistEditPage() {
  const [artist, setArtist] = useState<Artist | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showTurkish, setShowTurkish] = useState(true);
  const params = useParams();
  const router = useRouter();
  const artistId = params.id as string;  const [formData, setFormData] = useState({
    name: '',
    image: '',
    content_tr: '',
    content_en: '',
    content_edb: '',
    content_edb_en: '',
    map: [] as MapLocation[],
    markers: [] as MarkerData[],
    gallery: [] as string[],
    source: [] as Array<{source: string; source_des?: string}>,
    isPublished: false,
  });

  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [markerInput, setMarkerInput] = useState<{
    title: string;
    description: string;
    category: MarkerCategory;
  }>({
    title: '',
    description: '',
    category: MarkerCategory.LIVING_PLACE
  });

  const [selectedCategory, setSelectedCategory] = useState<MarkerCategory | null>(null);

  const getCategoryDisplayName = (category: MarkerCategory): string => {
    switch(category) {
      case MarkerCategory.LIVING_PLACE: return 'Yaşadığı Yer';
      case MarkerCategory.BURIAL_PLACE: return 'Defnedildiği Yer';
      case MarkerCategory.WORKING_PLACE: return 'Çalıştığı Yer';
      case MarkerCategory.EDUCATION_RECEIVED: return 'Eğitim Aldığı Yer';
      case MarkerCategory.EDUCATION_GIVEN: return 'Eğitim Verdiği Yer';
      default: return category;
    }
  };

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const galleryFileInputRef = useRef<HTMLInputElement>(null);

  // Resim yükleme fonksiyonu
  const uploadImage = async (file: File, isGallery = false) => {
    if (!file) return;
    
    if (!artist?.id) {
      setUploadError('Sanatçı ID\'si bulunamadı');
      return;
    }

    setUploading(true);
    setUploadError(null);
    const formData = new FormData();
    formData.append('image', file);
    formData.append('entityId', artist.id);
    formData.append('entityType', 'artist');
    formData.append('purpose', isGallery ? 'gallery' : 'profile');
    
    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Sunucu hatası');
      }
      
      const data = await response.json();
      
      if (data.success) {
        if (isGallery) {
          setFormData(prev => ({
            ...prev,
            gallery: [...prev.gallery, data.url]
          }));
        } else {
          setFormData(prev => ({
            ...prev,
            image: data.url
          }));
        }
        return data.url;
      } else {
        setUploadError(data.error || 'Resim yükleme başarısız oldu');
        return null;
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Resim yükleme sırasında bir hata oluştu';
      setUploadError(errorMessage);
      return null;
    } finally {
      setUploading(false);
    }
  };

  // Resim seçme işleyicisi
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, isGallery = false) => {
    const file = e.target.files?.[0];
    if (file) {
      await uploadImage(file, isGallery);
    }
  };

  useEffect(() => {
    const fetchArtist = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/artist/${artistId}`);
        
        if (!response.ok) {
          throw new Error('Sanatçı bilgileri yüklenirken bir hata oluştu');
        }
        
        const data = await response.json();
        setArtist(data);          
        setFormData({
          name: data.name || '',
          image: data.image || '',
          content_tr: data.content_tr || '',
          content_en: data.content_en || '',
          content_edb: data.content_edb || '',
          content_edb_en: data.content_edb_en || '',
          map: data.map || [],
          markers: data.markers || [],
          gallery: data.gallery || [],
          source: Array.isArray(data.source) ? data.source : [],
          isPublished: data.isPublished || false,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Bir hata oluştu');
      } finally {
        setLoading(false);
      }
    };

    if (artistId) {
      fetchArtist();
    }
  }, [artistId]);

  // Marker ekleme fonksiyonu
  const handleAddMarkerItem = async () => {
    if (!selectedLocation || !artistId) return;

    const categoryLabels = {
      [MarkerCategory.LIVING_PLACE]: 'Yaşadığı Yer',
      [MarkerCategory.BURIAL_PLACE]: 'Mezar Yeri', 
      [MarkerCategory.WORKING_PLACE]: 'Çalıştığı Yer',
      [MarkerCategory.EDUCATION_RECEIVED]: 'Eğitim Aldığı Yer',
      [MarkerCategory.EDUCATION_GIVEN]: 'Eğitim Verdiği Yer'
    };

    const autoTitle = `${formData.name}'ın ${categoryLabels[markerInput.category]}`;
    const autoDescription = formData.content_tr 
      ? (formData.content_tr.length > 150 ? formData.content_tr.substring(0, 150) + '...' : formData.content_tr)
      : `${formData.name} ile ilgili konum bilgisi.`;

    const newMarker: MarkerData = {
      title: markerInput.title.trim() || autoTitle,
      description: markerInput.description.trim() || autoDescription,
      lat: selectedLocation.lat,
      lng: selectedLocation.lng,
      category: markerInput.category
    };

    try {
      const response = await fetch('/api/admin/markers/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newMarker,
          artistId: artistId
        }),
      });

      if (response.ok) {
        const createdMarker = await response.json();
        setFormData({
          ...formData,
          markers: [...formData.markers, { ...newMarker, id: createdMarker.id }]
        });
        setSelectedLocation(null);
        setMarkerInput({ title: '', description: '', category: MarkerCategory.LIVING_PLACE });
      }
    } catch (error) {
      console.error('Marker ekleme hatası:', error);
    }
  };

  // Konum seçme fonksiyonu
  const handleLocationSelect = (lat: number, lng: number) => {
    setSelectedLocation({ lat, lng });
  };

  // Marker silme fonksiyonu
  const handleDeleteMarker = async (markerId: string) => {
    try {
      const response = await fetch(`/api/admin/markers/${markerId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setFormData({
          ...formData,
          markers: formData.markers.filter(marker => marker.id !== markerId)
        });
      }
    } catch (error) {
      console.error('Marker silme hatası:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch(`/api/admin/artist/${artistId}/edit`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        router.push('/admin/manage/artists');
        router.refresh();
      }
    } catch (error) {
      console.error('Düzenleme hatası:', error);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 flex justify-center items-center h-64">
        <div className="loader">Yükleniyor...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-red-500/15 border-red-500/15 border-2 text-red-500 px-4 py-3 rounded-xl">
          {error}
        </div>
      </div>
    );
  }

  if (!artist) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center py-10">
          <p className="text-gray-500">Sanatçı bulunamadı.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-4xl font-semibold mb-8 text-center">
        {formData.name ? `${formData.name} Düzenleniyor` : 'Sanatçı Düzenleniyor'}
      </h1>
      <div className="flex flex-col lg:flex-row gap-8">
        <div className="lg:w-1/3">
          <div className="bg-neutral-900 rounded-3xl p-4 mb-6">
            <div className="relative h-64 w-full mb-4">
              {formData.image ? (
                <Image
                  src={formData.image}
                  alt={formData.name}
                  fill
                  className="object-cover rounded-xl"
                />
              ) : (
                <div className="h-full w-full bg-white/5 flex items-center justify-center rounded-xl">
                  <ImageIcon size={48} className="text-gray-500" />
                </div>
              )}
            </div>
              <div className="flex gap-2 mb-4">
              <input
                type="text"
                value={formData.image}
                onChange={(e) => setFormData({...formData, image: e.target.value})}
                placeholder="Resim URL'si"
                className="flex-1 p-3 bg-white/5 rounded-xl text-white"
              />
              <input
                type="file"
                ref={fileInputRef}
                onChange={(e) => handleFileChange(e, false)}
                accept="image/*"
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 bg-blue-500/15 text-blue-500 rounded-xl hover:bg-blue-500/25 transition-colors"
                disabled={uploading}
              >
                {uploading ? 'Yükleniyor...' : 'Yükle'}
              </button>
            </div>
            {uploadError && (
              <p className="text-red-500 text-sm mb-4">{uploadError}</p>
            )}
            
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              placeholder="Sanatçı Adı"
              className="w-full p-3 bg-white/5 rounded-xl text-white text-xl font-bold text-center"
            />
          </div>          <div className="bg-neutral-900 rounded-3xl p-4 mb-6">
            <h2 className="text-xl font-semibold mb-4">Marker'lar ({formData.markers.length}/3)</h2>
            
            {/* Mevcut markerlar */}
            <div className="space-y-3 mb-4">
              {formData.markers.map((marker, index) => (
                <div key={marker.id || index} className="bg-white/5 p-4 rounded-xl">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Image
                        src={getIconPath(marker.category)}
                        alt={marker.category}
                        className="w-6 h-6"
                        width={24}
                        height={24}
                      />
                      <div>
                        <h4 className="font-medium text-white">{marker.title}</h4>
                        <p className="text-sm text-gray-300">{getCategoryDisplayName(marker.category)}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => marker.id && handleDeleteMarker(marker.id)}
                      className="p-2 text-red-500 hover:bg-red-500/15 rounded-lg"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <p className="text-sm text-gray-400 mb-2">{marker.description}</p>
                  <p className="text-xs text-gray-500">
                    {marker.lat.toFixed(4)}, {marker.lng.toFixed(4)}
                  </p>
                </div>
              ))}
            </div>

            {/* Yeni marker ekleme formu */}
            {formData.markers.length < 3 && (
              <div className="space-y-3 mb-4 p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl">
                <h3 className="text-sm font-medium text-blue-300">Yeni Marker Ekle</h3>
                
                <div className="flex gap-4 mb-4">
                  <select
                    value={markerInput.category}
                    onChange={(e) => setMarkerInput({ ...markerInput, category: e.target.value as MarkerCategory })}
                    className="w-full p-2 border-2 border-white/5 rounded-xl bg-transparent"
                  >
                    <option className="bg-neutral-900" value={MarkerCategory.LIVING_PLACE}>Yaşadığı Yer</option>
                    <option className="bg-neutral-900" value={MarkerCategory.BURIAL_PLACE}>Mezar Yeri</option>
                    <option className="bg-neutral-900" value={MarkerCategory.WORKING_PLACE}>Çalıştığı Yer</option>
                    <option className="bg-neutral-900" value={MarkerCategory.EDUCATION_RECEIVED}>Eğitim Aldığı Yer</option>
                    <option className="bg-neutral-900" value={MarkerCategory.EDUCATION_GIVEN}>Eğitim Verdiği Yer</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleAddMarkerItem}
                    className="py-2 px-4 rounded-xl bg-white/5 text-white hover:bg-green-600 transition-all whitespace-nowrap"
                    disabled={!selectedLocation}
                  >
                    Marker Ekle
                  </button>
                </div>

                {/* Önizleme */}
                {formData.name && selectedLocation && (
                  <div className="mb-4 p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl">
                    <h4 className="text-sm font-medium text-blue-300 mb-2">Marker Önizlemesi:</h4>
                    <div className="text-sm">
                      <div className="font-medium text-white">
                        {markerInput.title.trim() || `${formData.name}'ın ${
                          markerInput.category === MarkerCategory.LIVING_PLACE ? 'Yaşadığı Yer' :
                          markerInput.category === MarkerCategory.BURIAL_PLACE ? 'Mezar Yeri' :
                          markerInput.category === MarkerCategory.WORKING_PLACE ? 'Çalıştığı Yer' :
                          markerInput.category === MarkerCategory.EDUCATION_RECEIVED ? 'Eğitim Aldığı Yer' :
                          'Eğitim Verdiği Yer'
                        }`}
                      </div>
                      <div className="text-gray-300 mt-1">
                        {markerInput.description.trim() || (formData.content_tr 
                          ? (formData.content_tr.length > 150 ? formData.content_tr.substring(0, 150) + '...' : formData.content_tr)
                          : `${formData.name} ile ilgili konum bilgisi.`
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <input 
                    type="text" 
                    placeholder="Marker başlığı"
                    value={markerInput.title || (formData.name ? `${formData.name}'ın ${
                      markerInput.category === MarkerCategory.LIVING_PLACE ? 'Yaşadığı Yer' :
                      markerInput.category === MarkerCategory.BURIAL_PLACE ? 'Mezar Yeri' :
                      markerInput.category === MarkerCategory.WORKING_PLACE ? 'Çalıştığı Yer' :
                      markerInput.category === MarkerCategory.EDUCATION_RECEIVED ? 'Eğitim Aldığı Yer' :
                      'Eğitim Verdiği Yer'
                    }` : '')}
                    onChange={(e) => setMarkerInput({ ...markerInput, title: e.target.value })} 
                    className="w-full p-2 border-2 border-white/5 rounded-xl" 
                  />
                  <input 
                    type="text" 
                    placeholder="Marker açıklaması"
                    value={markerInput.description || (formData.content_tr 
                      ? (formData.content_tr.length > 150 ? formData.content_tr.substring(0, 150) + '...' : formData.content_tr)
                      : '')}
                    onChange={(e) => setMarkerInput({ ...markerInput, description: e.target.value })} 
                    className="w-full p-2 border-2 border-white/5 rounded-xl" 
                  />
                </div>
              </div>
            )}

            {/* Harita */}
            <div className="w-full h-[400px] rounded-xl overflow-hidden border-2 border-white/5">
              <DynamicMap
                markers={formData.markers.map(m => ({
                  id: m.id,
                  lat: m.lat,
                  lng: m.lng,
                  category: m.category,
                  title: m.title,
                  description: m.description
                }))}
                selectedLocation={selectedLocation}
                onLocationSelect={handleLocationSelect}
              />
            </div>
          </div>

          <div className="bg-neutral-900 rounded-3xl p-4">
            <h2 className="text-xl font-semibold mb-4">Kaynaklar</h2>
            {formData.source.map((src, index) => (
              <div key={index} className="mb-4 space-y-2">
                <input
                  type="text"
                  value={src.source}
                  onChange={(e) => {
                    const newSources = [...formData.source];
                    newSources[index] = { ...src, source: e.target.value };
                    setFormData({...formData, source: newSources});
                  }}
                  placeholder="Kaynak URL'si"
                  className="w-full p-3 bg-white/5 rounded-xl text-white"
                />
                <input
                  type="text"
                  value={src.source_des || ''}
                  onChange={(e) => {
                    const newSources = [...formData.source];
                    newSources[index] = { ...src, source_des: e.target.value };
                    setFormData({...formData, source: newSources});
                  }}
                  placeholder="Kaynak Açıklaması"
                  className="w-full p-3 bg-white/5 rounded-xl text-white"
                />
                <button
                  onClick={() => {
                    const newSources = formData.source.filter((_, i) => i !== index);
                    setFormData({...formData, source: newSources});
                  }}
                  className="w-full p-3 bg-red-500/15 text-red-500 rounded-xl flex items-center justify-center gap-2"
                >
                  <X size={18} /> Kaynağı Sil
                </button>
              </div>
            ))}
            <button
              onClick={() => setFormData({
                ...formData,
                source: [...formData.source, { source: '' }]
              })}
              className="w-full p-3 bg-blue-500/15 text-blue-500 rounded-xl mt-2"
            >
              + Yeni Kaynak Ekle
            </button>
          </div>
        </div>

        <div className="lg:w-2/3">
          <div className="flex justify-between items-center mb-6 bg-neutral-900 rounded-3xl p-3">
            <div className="flex gap-4 items-center">
              <button
                onClick={handleSubmit}
                className="hover:bg-green-500/15 px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center text-green-500"
              >
                <Save size={18} /> Kaydet
              </button>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.isPublished}
                  onChange={(e) => setFormData({...formData, isPublished: e.target.checked})}
                  className="w-5 h-5 rounded-lg accent-green-500"
                />
                <span>Yayında</span>
              </label>
            </div>
            
            <button
              onClick={() => setShowTurkish(!showTurkish)}
              className="bg-white/5 px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center"
            >
              <Languages size={18} /> {showTurkish ? 'English' : 'Türkçe'}
            </button>
          </div>

          {showTurkish ? (
            <>
              <div className="mb-8">
                <h2 className="text-2xl font-bold mb-4">Hakkında (Türkçe)</h2>
                <textarea
                  value={formData.content_tr}
                  onChange={(e) => setFormData({...formData, content_tr: e.target.value})}
                  className="w-full p-4 bg-neutral-900 rounded-3xl text-white min-h-[300px]"
                  placeholder="Sanatçı hakkında Türkçe içerik..."
                />
              </div>

              <div className="mb-8">
                <h2 className="text-2xl font-bold mb-4">Edebi Kişiliği (Türkçe)</h2>
                <textarea
                  value={formData.content_edb}
                  onChange={(e) => setFormData({...formData, content_edb: e.target.value})}
                  className="w-full p-4 bg-neutral-900 rounded-3xl text-white min-h-[300px]"
                  placeholder="Sanatçının edebi kişiliği hakkında Türkçe içerik..."
                />
              </div>
            </>
          ) : (
            <>
              <div className="mb-8">
                <h2 className="text-2xl font-bold mb-4">About (English)</h2>
                <textarea
                  value={formData.content_en}
                  onChange={(e) => setFormData({...formData, content_en: e.target.value})}
                  className="w-full p-4 bg-neutral-900 rounded-3xl text-white min-h-[300px]"
                  placeholder="Content about the artist in English..."
                />
              </div>

              <div className="mb-8">
                <h2 className="text-2xl font-bold mb-4">Literary Personality (English)</h2>
                <textarea
                  value={formData.content_edb_en}
                  onChange={(e) => setFormData({...formData, content_edb_en: e.target.value})}
                  className="w-full p-4 bg-neutral-900 rounded-3xl text-white min-h-[300px]"
                  placeholder="Content about the artist's literary personality in English..."
                />
              </div>
            </>
          )}

          <div className="mb-8">
            <h2 className="text-2xl font-bold mb-4">Galeri</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {formData.gallery.map((img, index) => (
                <div key={index} className="relative">
                  <div className="relative h-64 w-full">
                    <Image
                      src={img}
                      alt={`${formData.name} - ${index + 1}`}
                      fill
                      className="object-cover rounded-3xl"
                    />
                  </div>
                  <button
                    onClick={() => {
                      const newGallery = formData.gallery.filter((_, i) => i !== index);
                      setFormData({...formData, gallery: newGallery});
                    }}
                    className="absolute top-2 right-2 p-2 bg-red-500/15 text-red-500 rounded-xl"
                  >
                    <X size={18} />
                  </button>
                </div>
              ))}              <div className="h-64 w-full bg-neutral-900 rounded-3xl flex flex-col items-center justify-center gap-4 p-4">
                <div className="flex gap-2 w-full">
                  <input
                    type="text"
                    placeholder="Resim URL'si ekle"
                    className="flex-1 p-3 bg-white/5 rounded-xl text-white"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        const input = e.target as HTMLInputElement;
                        if (input.value.trim()) {
                          setFormData({
                            ...formData,
                            gallery: [...formData.gallery, input.value.trim()]
                          });
                          input.value = '';
                        }
                      }
                    }}
                  />
                  <input
                    type="file"
                    ref={galleryFileInputRef}
                    onChange={(e) => handleFileChange(e, true)}
                    accept="image/*"
                    className="hidden"
                  />
                  <button
                    onClick={() => galleryFileInputRef.current?.click()}
                    className="px-4 py-2 bg-blue-500/15 text-blue-500 rounded-xl hover:bg-blue-500/25 transition-colors"
                    disabled={uploading}
                  >
                    {uploading ? 'Yükleniyor...' : 'Resim Yükle'}
                  </button>
                </div>
                {uploadError && (
                  <p className="text-red-500 text-sm">{uploadError}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
