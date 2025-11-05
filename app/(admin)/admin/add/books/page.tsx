"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import BackButton from "@/components/BackButton";

export default function AddBookPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    id: "",
    name: "",
    image: "",
    content: "",
    content_info: "",
    content_summary: "",
    content_section: "",
    content_critism: "",
    content_edb: "",
    book_type: "",
    book_date: "",
    artistId: "",
    isPublished: false,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [artists, setArtists] = useState<{ id: string; name: string }[]>([]);

  // Resim yükleme ile ilgili state'ler
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    // Sanatçıları API'den çek
    const fetchArtists = async () => {
      try {
        const res = await fetch("/api/artist");
        if (!res.ok) throw new Error("Sanatçılar yüklenemedi");

        const data = await res.json();
        const list = Array.isArray(data?.artists) ? data.artists : [];
        setArtists(list.map((a: { id: string; name: string }) => ({ id: a.id, name: a.name })));
      } catch (err: unknown) {
        if (err instanceof Error) {
          console.error(err.message);
        }
      }
    };

    fetchArtists();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  // Resim yükleme fonksiyonu
  const uploadImage = async (file: File) => {
    if (!file) return;

    if (!form.id) {
      setUploadError('Lütfen önce eser ID\'sini girin veya oluşturun');
      return;
    }
    
    setUploading(true);
    setUploadError(null);
    
    const formData = new FormData();
    formData.append('image', file);
    formData.append('entityId', form.id || 'temp-' + Date.now());
    formData.append('entityType', 'book');
    formData.append('purpose', 'cover');
    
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
        setForm(prev => ({
          ...prev,
          image: data.url
        }));
        return data.url;
      } else {
        setUploadError(data.error || 'Resim yükleme başarısız oldu');
        return null;
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setUploadError(err.message);
      } else {
        setUploadError('Resim yükleme sırasında bir hata oluştu');
      }
      return null;
    } finally {
      setUploading(false);
    }
  };

  // Resim seçme işleyicisi
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await uploadImage(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
  
    try {
      const res = await fetch("/api/admin/book/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Eser eklenirken hata oluştu");
      }
        router.push("/admin/manage/books");
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Bir hata oluştu');
      }
    } finally {
      setLoading(false);
    }
  };
  
  // ID alanını otomatik olarak oluşturma
  const generateIdFromName = () => {
    if (form.name.trim() === "") return;
    
    // Türkçe karakterleri değiştir
    const replacements: {[key: string]: string} = {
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
    <div className="flex flex-col mx-auto items-center justify-center max-w-[98.6rem] max-sm:pl-5 max-sm:pr-5 pb-24">
      <div className='flex items-center mb-4'>
        <BackButton />
        <h4 className='text-4xl font-semibold mx-4'>Eser Ekle</h4>
      </div>
      {error && <p className="text-red-500">{error}</p>}
      <form onSubmit={handleSubmit} className="bg-neutral-900 p-3 rounded-3xl gap-4 flex flex-col w-full">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input 
            type="text" 
            name="id" 
            placeholder="Eser ID (örn: vatan_yahut_silistre)" 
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
        
        <input 
          type="text" 
          name="name" 
          placeholder="Eser adı (örn: Vatan yahut Silistre)" 
          value={form.name} 
          onChange={handleChange} 
          required 
          className="w-full p-2 border-2 border-white/5 rounded-xl" 
        />
        
        {/* Sanatçı Seçme Dropdown */}
        <select
          name="artistId"
          value={form.artistId}
          onChange={handleChange}
          required
          className="bg-neutral-800 text-white p-3 rounded-xl"
        >
          <option value="">Sanatçı Seç</option>
          {artists.map((artist) => (
            <option key={artist.id} value={artist.id}>
              {artist.name}
            </option>
          ))}
        </select>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input 
            type="text" 
            name="book_type" 
            placeholder="Eser türü (örn: Roman, Şiir, Tiyatro)" 
            value={form.book_type} 
            onChange={handleChange} 
            className="w-full p-2 border-2 border-white/5 rounded-xl" 
          />
          <input 
            type="text" 
            name="book_date" 
            placeholder="Yayın tarihi (örn: 1873)" 
            value={form.book_date} 
            onChange={handleChange} 
            className="w-full p-2 border-2 border-white/5 rounded-xl" 
          />
        </div>
        
        <div className="flex flex-col gap-4">
          <label className="font-medium">Eser Kapak Resmi</label>
          <div className="flex items-center gap-4">
            <input 
              type="text" 
              name="image" 
              placeholder="Eser kapak resmi (URL)" 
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
              onChange={handleFileChange} 
              accept="image/*" 
              className="hidden" 
            />
          </div>
          {uploadError && <p className="text-red-500 text-sm">{uploadError}</p>}
          {form.image && (
            <div className="mt-2">
              <p className="text-sm mb-1">Yüklenen kapak resmi:</p>
              <div className="relative h-40 w-32 mx-auto">
                <Image 
                  src={form.image} 
                  alt="Eser kapak resmi" 
                  fill
                  style={{ objectFit: "cover" }}
                  className="border rounded-lg" 
                />
              </div>
            </div>
          )}
        </div>
        
        <div className="flex flex-col gap-4 my-4">
          <label className="font-medium">Eser İçeriği</label>
          <textarea 
            name="content" 
            placeholder="Eser içeriği (metin)" 
            value={form.content} 
            onChange={handleChange} 
            rows={5}
            className="w-full p-2 border-2 border-white/5 rounded-xl" 
          />
          
          <label className="font-medium">Eser Hakkında Bilgi</label>
          <textarea 
            name="content_info" 
            placeholder="Eser hakkında bilgi" 
            value={form.content_info} 
            onChange={handleChange} 
            rows={5}
            className="w-full p-2 border-2 border-white/5 rounded-xl" 
          />
          
          <label className="font-medium">Eser Özeti</label>
          <textarea 
            name="content_summary" 
            placeholder="Eser özeti" 
            value={form.content_summary} 
            onChange={handleChange} 
            rows={5}
            className="w-full p-2 border-2 border-white/5 rounded-xl" 
          />
          
          <label className="font-medium">Eser Bölümleri</label>
          <textarea 
            name="content_section" 
            placeholder="Eser bölümleri" 
            value={form.content_section} 
            onChange={handleChange} 
            rows={5}
            className="w-full p-2 border-2 border-white/5 rounded-xl" 
          />
          
          <label className="font-medium">Eser Eleştirisi</label>
          <textarea 
            name="content_critism" 
            placeholder="Eser eleştirisi" 
            value={form.content_critism} 
            onChange={handleChange} 
            rows={5}
            className="w-full p-2 border-2 border-white/5 rounded-xl" 
          />
          
          <label className="font-medium">EDB İçeriği</label>
          <textarea 
            name="content_edb" 
            placeholder="Edebiyat içeriği (EDB)" 
            value={form.content_edb} 
            onChange={handleChange} 
            rows={5}
            className="w-full p-2 border-2 border-white/5 rounded-xl" 
          />
        </div>

        <label className="flex items-center space-x-2">
          <input 
            type="checkbox" 
            name="isPublished" 
            checked={form.isPublished} 
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleChange(e)} 
            className="rounded" 
          />
          <span>Yayınla</span>
        </label>
        
        <button 
          type="submit" 
          disabled={loading} 
          className="w-full font-semibold rounded-xl py-3 bg-blue-600 text-white hover:bg-blue-700 transition-all"
        >
          {loading ? "Ekleniyor..." : "Eseri Ekle"}
        </button>
      </form>
    </div>
  );
}