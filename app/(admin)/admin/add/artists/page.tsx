"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Trash2 } from "lucide-react";
import BackButton from "@/components/BackButton";

export default function AddArtistPage() {
  const router = useRouter();
  const [form, setForm] = useState({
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
  const [error, setError] = useState(null);
  const [galleryInput, setGalleryInput] = useState("");
  const [sourceInput, setSourceInput] = useState({ source: "", source_des: "" });
  const [mapInput, setMapInput] = useState({ map: "", map_des: "", map_des_en: "" });
  
  // Resim yükleme ile ilgili state'ler
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const fileInputRef = useRef(null);
  const galleryFileInputRef = useRef(null);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleRemoveGalleryItem = (index) => {
    setForm((prev) => ({
      ...prev,
      gallery: prev.gallery.filter((_, i) => i !== index),
    }));
  };

  const handleRemoveSourceItem = (index) => {
    setForm((prev) => ({
      ...prev,
      source: prev.source.filter((_, i) => i !== index),
    }));
  };

  const handleRemoveMapItem = (index) => {
    setForm((prev) => ({
      ...prev,
      map: prev.map.filter((_, i) => i !== index),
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

  const handleAddSourceItem = () => {
    if (sourceInput.source.trim() !== "" && sourceInput.source_des.trim() !== "") {
      setForm((prev) => ({
        ...prev,
        source: [...prev.source, sourceInput],
      }));
      setSourceInput({ source: "", source_des: "" });
    }
  };

  const handleAddMapItem = () => {
    if (mapInput.map.trim() !== "" && mapInput.map_des.trim() !== "") {
      setForm((prev) => ({
        ...prev,
        map: [...prev.map, mapInput],
      }));
      setMapInput({ map: "", map_des: "", map_des_en: "" });
    }
  };

  // Resim yükleme fonksiyonu
  const uploadImage = async (file, isGallery = false) => {
    if (!file) return;
    
    if (!form.id) {
      setUploadError('Lütfen önce yazar ID\'sini girin veya oluşturun');
      return;
    }

    setUploading(true);
    setUploadError(null);
      const formData = new FormData();
    formData.append('image', file);
    formData.append('entityId', form.id || 'temp-' + Date.now()); // If no ID yet, create temporary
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
          // Galeri için resim yükleme
          setGalleryInput(data.url);
        } else {
          // Ana resim için yükleme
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
    } catch (err) {
      setUploadError(err.message || 'Resim yükleme sırasında bir hata oluştu');
      return null;
    } finally {
      setUploading(false);
    }
  };

  // Resim seçme işleyicisi
  const handleFileChange = async (e, isGallery = false) => {
    const file = e.target.files[0];
    if (file) {
      await uploadImage(file, isGallery);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
  
    try {
      const res = await fetch("/api/artist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Sanatçı eklenirken hata oluştu");
      }
      
      router.push("/admin/manage/artists");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  
  // ID alanını otomatik olarak oluşturma
  const generateIdFromName = () => {
    if (form.name.trim() === "") return;
    
    // Türkçe karakterleri değiştir
    const replacements = {
      'ı': 'i', 'ğ': 'g', 'ü': 'u', 'ş': 's', 'ö': 'o', 'ç': 'c',
      'İ': 'i', 'Ğ': 'g', 'Ü': 'u', 'Ş': 's', 'Ö': 'o', 'Ç': 'c'
    };
    
    let id = form.name.toLowerCase();
    
    // Türkçe karakterleri değiştir
    Object.keys(replacements).forEach(char => {
      id = id.replaceAll(char, replacements[char]);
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
          <div className="flex gap-4">
            <input type="text" placeholder="Harita Link" value={mapInput.map} onChange={(e) => setMapInput({ ...mapInput, map: e.target.value })} className="w-full p-2 border-2 border-white/5 rounded-xl" />
            <input type="text" placeholder="Açıklama" value={mapInput.map_des} onChange={(e) => setMapInput({ ...mapInput, map_des: e.target.value })} className="w-full p-2 border-2 border-white/5 rounded-xl" />
            <input type="text" placeholder="Açıklama EN" value={mapInput.map_des_en} onChange={(e) => setMapInput({ ...mapInput, map_des_en: e.target.value })} className="w-full p-2 border-2 border-white/5 rounded-xl" />
            <button type="button" onClick={handleAddMapItem} className="py-2 px-4 rounded-xl bg-white/5 text-white hover:bg-green-600 transition-all">Ekle</button>
          </div>
          <ul className="mt-2">
            {form.map.map((item, index) => (
              <li key={index} className="mt-2 pb-2 border-b-2 border-white/5 flex items-center justify-between">
                <span>{item.map} - {item.map_des} - {item.map_des_en}</span>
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