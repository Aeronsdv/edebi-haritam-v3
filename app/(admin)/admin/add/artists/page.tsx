"use client";

import { useState, useRef, FormEvent, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Trash2 } from "lucide-react";
import BackButton from "@/components/BackButton";
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css';
import 'leaflet-defaulticon-compatibility';
import L from 'leaflet';
import { MarkerCategory } from '@prisma/client';
import { it } from "node:test";

interface MapLocation {
  lat: number;
  lng: number;
  category: MarkerCategory;
}

interface SourceItem {
  source: string;
  source_des: string;
}

interface FormData {
  id: string;
  name: string;
  image: string;
  gallery: string[];
  content_tr: string;
  content_en: string;
  content_edb: string;
  content_edb_en: string;
  map: MapLocation[];
  source: SourceItem[];
  isPublished: boolean;
}

export default function AddArtistPage() {
  const router = useRouter();
  const [form, setForm] = useState<FormData>({
    id: "",
    name: "",
    image: "",
    gallery: [],
    content_tr: "",
    content_en: "",
    content_edb: "",
    content_edb_en: "",
    map: [],
    source: [],
    isPublished: false,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [galleryInput, setGalleryInput] = useState("");
  const [sourceInput, setSourceInput] = useState<SourceItem>({ source: "", source_des: "" });  
  const [mapInput, setMapInput] = useState<MapLocation>({ lat: 0, lng: 0, category: MarkerCategory.LIVING_PLACE });
  const [selectedLocation, setSelectedLocation] = useState<{lat: number, lng: number} | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  const handleAddGalleryItem = () => {
    if (galleryInput.trim() !== "") {
      setForm((prev) => ({
        ...prev,
        gallery: [...prev.gallery, galleryInput],
      }));
      setGalleryInput("");
    }
  };
  const handleAddMapItem = () => {
    if (selectedLocation) {
      if (form.map.length < 3) {
        const newLocation: MapLocation = {
          lat: selectedLocation.lat,
          lng: selectedLocation.lng,
          category: mapInput.category
        };
        
        setForm((prev) => ({
          ...prev,
          map: [...prev.map, newLocation],
        }));
        setMapInput({ lat: 0, lng: 0, category: MarkerCategory.LIVING_PLACE });
        setSelectedLocation(null);
      }
    }
  };

  const handleAddSourceItem = () => {
    if (sourceInput.source.trim() !== "" && sourceInput.source_des.trim() !== "") {
      setForm((prev) => ({
        ...prev,
        source: [...prev.source, sourceInput],
      }));
      setSourceInput({ source: "", source_des: "" });
    }
  };

  function LocationMarker() {
    const map = useMapEvents({
      click(e) {
        if (form.map.length < 3) {
          const { lat, lng } = e.latlng;
          setSelectedLocation({ lat, lng });
          setMapInput(prev => ({ ...prev, lat, lng }));
        }
      }
    });

    return selectedLocation ? (
      <Marker position={selectedLocation}>
        <Popup>Seçilen Konum</Popup>
      </Marker>
    ) : null;
  }

  const handleRemoveGalleryItem = (index: number) => {
    setForm((prev) => ({
      ...prev,
      gallery: prev.gallery.filter((_, i) => i !== index),
    }));
  };

  const handleRemoveSourceItem = (index: number) => {
    setForm((prev) => ({
      ...prev,
      source: prev.source.filter((_, i) => i !== index),
    }));
  };

  const handleRemoveMapItem = (index: number) => {
    setForm((prev) => ({
      ...prev,
      map: prev.map.filter((_, i) => i !== index),
    }));
  };

  // Resim yükleme ile ilgili state'ler
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const galleryFileInputRef = useRef<HTMLInputElement>(null);

  // Resim yükleme fonksiyonu
  const uploadImage = async (file: File, isGallery = false) => {
    if (!file) return;
    
    if (!form.id) {
      setUploadError('Lütfen önce yazar ID\'sini girin veya oluşturun');
      return;
    }

    setUploading(true);
    setUploadError(null);
    const formData = new FormData();
    formData.append('image', file);
    formData.append('entityId', form.id || 'temp-' + Date.now());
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
          setGalleryInput(data.url);
        } else {
          setForm(prev => ({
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
  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>, isGallery = false) => {
    const file = e.target.files?.[0];
    if (file) {
      await uploadImage(file, isGallery);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
  
    try {
      const res = await fetch("/api/admin/artist/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Sanatçı eklenirken hata oluştu");
      }
      
      router.push("/admin/manage/artists");
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Sanatçı eklenirken hata oluştu";
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // ID alanını otomatik olarak oluşturma
  const generateIdFromName = () => {
    if (form.name.trim() === "") return;
    
    // Türkçe karakterleri değiştir
    const replacements: Record<string, string> = {
      'ı': 'i', 'ğ': 'g', 'ü': 'u', 'ş': 's', 'ö': 'o', 'ç': 'c',
      'İ': 'i', 'Ğ': 'g', 'Ü': 'u', 'Ş': 's', 'Ö': 'o', 'Ç': 'c'
    };
    
    let id = form.name.toLowerCase();
    
    // Türkçe karakterleri değiştir
    Object.keys(replacements).forEach(char => {
      id = id.replaceAll(char, replacements[char as keyof typeof replacements]);
    });
    
    // Boşlukları alt çizgi ile değiştir ve özel karakterleri kaldır
    id = id.replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
    
    setForm(prev => ({ ...prev, id }));
  };
  
  return (
    <div className="flex flex-col mx-auto items-center justify-center max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 pb-24">
      <div className='flex items-center mb-4'>
        <BackButton />
        <h4 className='text-4xl font-semibold mx-4'>Sanatçı Ekle</h4>
      </div>
      {error && <p className="text-red-500">{error}</p>}
      <form onSubmit={handleSubmit} className="bg-neutral-900 p-3 rounded-3xl gap-4 flex flex-col w-full">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input 
            type="text" 
            name="id" 
            placeholder="Yazar ID (örn: adil_erdem_bayazıt)" 
            value={form.id} 
            onChange={handleChange} 
            required 
            className="w-full p-2 border-2 border-white/5 rounded-xl" 
          />
          <button
            type="button"
            onClick={generateIdFromName}
            className="py-2 px-4 rounded-xl bg-white/5 text-white hover:bg-blue-600 transition-all"
          >
            İsimden ID Oluştur
          </button>
        </div>
        <input type="text" name="name" placeholder="Yazar adı (örn: Adil Erdem Bayazıt)" value={form.name} onChange={handleChange} required className="w-full p-2 border-2 border-white/5 rounded-xl" />
        
        <div className="flex flex-col gap-4">
          <label className="font-medium">Sanatçı Resmi</label>
          <div className="flex items-center gap-4">
            <input 
              type="text" 
              name="image" 
              placeholder="Yazar resmi (URL)" 
              value={form.image} 
              onChange={handleChange} 
              className="w-full p-3 border-2 border-white/5 rounded-xl" 
            />
            <button 
              type="button" 
              onClick={() => fileInputRef.current?.click()} 
              className="px-4 py-2 bg-blue-600 text-white whitespace-nowrap rounded-xl"
              disabled={uploading}
            >
              {uploading ? 'Yükleniyor...' : 'Resim Yükle'}
            </button>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={(e) => handleFileChange(e)} 
              accept="image/*" 
              className="hidden" 
            />
          </div>
          {uploadError && <p className="text-red-500 text-sm">{uploadError}</p>}
          {form.image && (
            <div className="mt-2">
              <p className="text-sm mb-1">Yüklenen resim:</p>
              <div className="relative h-40 w-40 mx-auto">
                <Image 
                  src={form.image} 
                  alt="Yüklenen resim" 
                  fill
                  objectFit="cover" 
                  className="border rounded-lg" 
                />
              </div>
            </div>
          )}
        </div>
        
        {/* Galeri resim yükleme alanı */}
        <div className="flex flex-col gap-4">
          <label className="font-medium">Galeri Resimleri</label>
          <div className="flex items-center gap-4">
            <input
              type="text"
              placeholder="Galeri resmi ekleyin (URL)"
              value={galleryInput}
              onChange={(e) => setGalleryInput(e.target.value)}
              className="w-full p-3 border-2 border-white/5 rounded-xl"
            />
            <button 
              type="button" 
              onClick={() => galleryFileInputRef.current?.click()} 
              className="py-2 px-4 rounded-xl bg-blue-600 text-white whitespace-nowrap"
              disabled={uploading}
            >
              {uploading ? 'Yükleniyor...' : 'Resim Yükle'}
            </button>
            <button 
              type="button" 
              onClick={handleAddGalleryItem} 
              className="py-2 px-4 rounded-xl bg-green-600 text-white hover:bg-green-700 transition-all"
            >
              Ekle
            </button>
            <input 
              type="file" 
              ref={galleryFileInputRef} 
              onChange={(e) => handleFileChange(e, true)} 
              accept="image/*" 
              className="hidden" 
            />
          </div>
          {form.gallery.length > 0 && (
            <div className="mt-2 grid grid-cols-1 md:grid-cols-3 gap-4">
              {form.gallery.map((item, index) => (
                <div key={index} className="p-3 border border-white/10 rounded-lg flex flex-col">
                  {item.startsWith('/') || item.startsWith('http') ? (
                    <div className="relative h-40 w-full mb-2">
                      <Image 
                        src={item} 
                        alt={`Galeri resmi ${index + 1}`} 
                        fill
                        objectFit="cover" 
                        className="rounded-md" 
                      />
                    </div>
                  ) : (
                    <div className="p-2 bg-gray-800 rounded mb-2 text-sm overflow-hidden truncate">
                      {item}
                    </div>
                  )}
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-400">Resim {index + 1}</span>
                    <button 
                      type="button" 
                      onClick={() => handleRemoveGalleryItem(index)} 
                      className="text-red-500 hover:text-red-700 p-1"
                    >
                      Kaldır
                    </button>
                  </div>
                </div>
              ))}

            </div>
          )}
        </div>
        
        <div className="flex flex-col gap-4 my-4">  
          <textarea name="content_edb" placeholder="İçerik EDB" value={form.content_edb} onChange={handleChange} className="w-full p-2 border-2 border-white/5 rounded-xl" />
          <textarea name="content_edb_en" placeholder="İçerik EDB (İngilizce)" value={form.content_edb_en} onChange={handleChange} className="w-full p-2 border-2 border-white/5 rounded-xl" />
        
          <textarea name="content_tr" placeholder="İçerik (Türkçe)" value={form.content_tr} onChange={handleChange} className="w-full p-2 border-2 border-white/5 rounded-xl" />
          <textarea name="content_en" placeholder="İçerik (İngilizce)" value={form.content_en} onChange={handleChange} className="w-full p-2 border-2 border-white/5 rounded-xl" />
        </div>

        <div className="flex flex-col justify-between mb-4">
          <div className="flex gap-4">
            <input type="text" placeholder="Kaynak" value={sourceInput.source} onChange={(e) => setSourceInput({ ...sourceInput, source: e.target.value })} className="w-full p-2 border-2 border-white/5 rounded-xl" />
            <input type="text" placeholder="Açıklama" value={sourceInput.source_des} onChange={(e) => setSourceInput({ ...sourceInput, source_des: e.target.value })} className="w-full p-2 border-2 border-white/5 rounded-xl" />
            <button type="button" onClick={handleAddSourceItem} className="py-2 px-4 rounded-xl bg-white/5 text-white hover:bg-green-600 transition-all">Ekle</button>
          </div>
          <ul className="mt-2">
            {form.source.map((item, index) => (
              <li key={index} className="mt-2 pb-2 border-b-2 border-white/5 flex items-center justify-between">
                <span>{item.source} - {item.source_des}</span>
                <button 
                  type="button" 
                  onClick={() => handleRemoveSourceItem(index)} 
                  className="text-red-500 hover:text-red-700 p-2.5 font-medium bg-red-500/10 rounded-xl"
                >
                  <Trash2 />
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col justify-between mb-4">
          <div className="w-full h-[400px] mb-4 rounded-xl overflow-hidden border-2 border-white/5">
            <MapContainer
              center={[41.1, 29]}
              zoom={10}
              className="w-full h-full"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <LocationMarker />
              {form.map.map((item, index) => (
                <Marker key={index} position={[item.lat, item.lng]}>
                  <Popup>
                    <div>
                      <p>{form.name} {item.category}</p>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>          <div className="flex gap-4">
            <select
              value={mapInput.category}
              onChange={(e) => setMapInput({ ...mapInput, category: e.target.value as MarkerCategory })}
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
              onClick={handleAddMapItem}
              className="py-2 px-4 rounded-xl bg-white/5 text-white hover:bg-green-600 transition-all"
              disabled={!selectedLocation || form.map.length >= 3}
            >
              {form.map.length >= 3 ? 'Maksimum 3 Konum' : 'Ekle'}
            </button>
          </div>
          <ul className="mt-2">
            {form.map.map((item, index) => (
              <li key={index} className="mt-2 pb-2 border-b-2 border-white/5 flex items-center justify-between">
                <span>
                  {item.lat.toFixed(4)}, {item.lng.toFixed(4)} - {item.category}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveMapItem(index)}
                  className="text-red-500 hover:text-red-700 p-2.5 font-medium bg-red-500/10 rounded-xl"
                >
                  <Trash2 />
                </button>
              </li>
            ))}
          </ul>
        </div>
        <label className="flex items-center space-x-2">
          <input type="checkbox" name="isPublished" checked={form.isPublished} onChange={handleChange} />
          <span>Yayınla</span>
        </label>
        <button type="submit" disabled={loading} className="w-full font-semibold rounded-xl py-3 bg-blue-600 text-white">{loading ? "Ekleniyor..." : "Sanatçıyı Ekle"}</button>
      </form>
    </div>
  );
}