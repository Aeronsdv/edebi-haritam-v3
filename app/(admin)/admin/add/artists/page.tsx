"use client";

import { useState, useRef, useEffect, FormEvent, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  Trash2,
  UserPlus,
  Hash,
  User,
  ImageIcon,
  Images,
  FileText,
  LinkIcon,
  MapPin,
  Eye,
  Upload,
  Plus,
  X,
  Loader2,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import BackButton from "@/components/BackButton";
import { useToast } from "@/components/ui/use-toast";
import { MarkerCategory } from '@prisma/client';
import dynamic from 'next/dynamic';
import { AdminAiEnrichBar, AiFieldButton } from "@/components/admin/AdminAiEnrichBar";

interface MarkerData {
  title: string;
  description: string;
  lat: number;
  lng: number;
  category: MarkerCategory;
}

interface MapComponentProps {
  markers: MarkerData[];
  selectedLocation: {lat: number, lng: number} | null;
  onLocationSelect: (lat: number, lng: number) => void;
}

const DynamicMap = dynamic(
  () => import('./MapComponent'),
  { 
    ssr: false,
    loading: () => (
      <div className="w-full h-[400px] dark:bg-white/[0.04] bg-black/[0.03] rounded-2xl flex items-center justify-center gap-2">
        <Loader2 className="w-5 h-5 animate-spin dark:text-neutral-400 text-neutral-500" />
        <span className="dark:text-neutral-400 text-neutral-500 text-sm">Harita yükleniyor...</span>
      </div>
    )
  }
) as React.ComponentType<MapComponentProps>;

const MDEditor = dynamic(
  () => import('@uiw/react-md-editor').then((mod) => mod.default),
  { ssr: false }
);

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
  markers: MarkerData[];
  source: SourceItem[];
  isPublished: boolean;
}

export default function AddArtistPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [form, setForm] = useState<FormData>({
    id: "",
    name: "",
    image: "",
    gallery: [],
    content_tr: "",
    content_en: "",
    content_edb: "",
    content_edb_en: "",
    markers: [],
    source: [],
    isPublished: false,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const [imageInput, setImageInput] = useState("");
  const [imageInputError, setImageInputError] = useState<string | null>(null);
  const [galleryInput, setGalleryInput] = useState("");
  const [galleryInputError, setGalleryInputError] = useState<string | null>(null);
  const [sourceInput, setSourceInput] = useState<SourceItem>({ source: "", source_des: "" });  
  const [markerInput, setMarkerInput] = useState<MarkerData>({ 
    title: "", 
    description: "", 
    lat: 0, 
    lng: 0, 
    category: MarkerCategory.LIVING_PLACE 
  });
  const [selectedLocation, setSelectedLocation] = useState<{lat: number, lng: number} | null>(null);

  useEffect(() => {
    if (error && errorRef.current) {
      errorRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [error]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  const isValidUrl = (url: string) => {
    try {
      const trimmed = url.trim();
      if (trimmed.startsWith('/')) return true;
      const parsed = new URL(trimmed);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  };

  const handleAddGalleryItem = () => {
    if (galleryInput.trim() !== "") {
      if (!isValidUrl(galleryInput.trim())) {
        setGalleryInputError('Geçerli bir URL girin (http:// veya https:// ile başlamalı)');
        return;
      }
      setGalleryInputError(null);
      setForm((prev) => ({
        ...prev,
        gallery: [...prev.gallery, galleryInput],
      }));
      setGalleryInput("");
    }
  };

  const handleAddMarkerItem = () => {
    if (selectedLocation && markerInput.category) {
      const categoryLabels: Record<MarkerCategory, string> = {
        [MarkerCategory.LIVING_PLACE]: 'Yaşadığı Yer',
        [MarkerCategory.BURIAL_PLACE]: 'Mezar Yeri', 
        [MarkerCategory.WORKING_PLACE]: 'Çalıştığı Yer',
        [MarkerCategory.EDUCATION_RECEIVED]: 'Eğitim Aldığı Yer',
        [MarkerCategory.EDUCATION_GIVEN]: 'Eğitim Verdiği Yer'
      };

      const autoTitle = form.name 
        ? `${form.name}'ın ${categoryLabels[markerInput.category]}`
        : `${categoryLabels[markerInput.category]}`;

      let autoDescription = '';
      if (form.content_tr) {
        autoDescription = form.content_tr.length > 150 
          ? form.content_tr.substring(0, 150) + '...'
          : form.content_tr;
      } else {
        autoDescription = `${form.name || 'Bu sanatçı'} ile ilgili ${categoryLabels[markerInput.category].toLowerCase()} bilgisi.`;
      }

      const newMarker: MarkerData = {
        title: markerInput.title.trim() || autoTitle,
        description: markerInput.description.trim() || autoDescription,
        lat: selectedLocation.lat,
        lng: selectedLocation.lng,
        category: markerInput.category
      };
      
      setForm((prev) => ({
        ...prev,
        markers: [...prev.markers, newMarker],
      }));
      setMarkerInput({ 
        title: "", 
        description: "", 
        lat: 0, 
        lng: 0, 
        category: MarkerCategory.LIVING_PLACE 
      });
      setSelectedLocation(null);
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

  const handleLocationSelect = (lat: number, lng: number) => {
    setSelectedLocation({ lat, lng });
  };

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

  const handleRemoveMarkerItem = (index: number) => {
    setForm((prev) => ({
      ...prev,
      markers: prev.markers.filter((_, i) => i !== index),
    }));
  };

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const galleryFileInputRef = useRef<HTMLInputElement>(null);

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
      const artistData = {
        id: form.id,
        name: form.name,
        image: form.image,
        gallery: form.gallery,
        content_tr: form.content_tr,
        content_en: form.content_en,
        content_edb: form.content_edb,
        content_edb_en: form.content_edb_en,
        source: form.source,
        isPublished: form.isPublished
      };

      const artistRes = await fetch("/api/admin/artists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(artistData),
      });
      
      if (!artistRes.ok) {
        const errorData = await artistRes.json();
        throw new Error(errorData.message || "Sanatçı eklenirken hata oluştu");
      }

      for (const marker of form.markers) {
        const markerData = {
          title: marker.title,
          description: marker.description,
          lat: marker.lat,
          lng: marker.lng,
          category: marker.category,
          artistId: form.id
        };

        const markerRes = await fetch("/api/admin/markers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(markerData),
        });

        if (!markerRes.ok) {
          console.error(`Marker "${marker.title}" eklenirken hata oluştu`);
        }
      }
      
      toast({
        title: "Sanatçı eklendi",
        description: `${form.name} başarıyla eklendi.`,
      });
      router.push("/admin/manage/artists");
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Sanatçı eklenirken hata oluştu";
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const generateIdFromName = () => {
    if (form.name.trim() === "") return;
    
    const replacements: Record<string, string> = {
      'ı': 'i', 'ğ': 'g', 'ü': 'u', 'ş': 's', 'ö': 'o', 'ç': 'c',
      'İ': 'i', 'Ğ': 'g', 'Ü': 'u', 'Ş': 's', 'Ö': 'o', 'Ç': 'c'
    };
    
    let id = form.name.toLowerCase();
    Object.keys(replacements).forEach(char => {
      id = id.replaceAll(char, replacements[char as keyof typeof replacements]);
    });
    id = id.replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
    
    setForm(prev => ({ ...prev, id }));
  };

  const categoryLabels: Record<MarkerCategory, string> = {
    [MarkerCategory.LIVING_PLACE]: 'Yaşadığı Yer',
    [MarkerCategory.BURIAL_PLACE]: 'Mezar Yeri',
    [MarkerCategory.WORKING_PLACE]: 'Çalıştığı Yer',
    [MarkerCategory.EDUCATION_RECEIVED]: 'Eğitim Aldığı Yer',
    [MarkerCategory.EDUCATION_GIVEN]: 'Eğitim Verdiği Yer'
  };

  const currentMarkerTitle = markerInput.title.trim() || (form.name
    ? `${form.name}'ın ${categoryLabels[markerInput.category]}`
    : '');

  const currentMarkerDescription = markerInput.description.trim() || (form.content_tr
    ? (form.content_tr.length > 150 ? form.content_tr.substring(0, 150) + '...' : form.content_tr)
    : '');

  const filledFields = [form.id, form.name, form.image, form.content_tr].filter(Boolean).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-3xl sm:text-[34px] font-semibold flex items-center gap-2.5 dark:text-white text-neutral-900 tracking-[-0.035em]">
              Yeni Sanatçı Ekle
            </h1>
            <p className="dark:text-neutral-400 text-neutral-500 mt-1 text-sm">
              Yeni bir sanatçı profili oluşturun
            </p>
          </div>
        </div>
      </div>

      {/* Progress Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="relative overflow-hidden rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] p-5">
          <div className="hidden" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-11 h-11 rounded-[13px] bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-neutral-500 dark:text-neutral-400" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Tamamlanan</div>
              <div className="text-[28px] leading-none font-semibold tracking-[-0.035em] tabular-nums dark:text-white">{filledFields}/4</div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] p-5">
          <div className="hidden" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-11 h-11 rounded-[13px] bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-center">
              <Images className="w-6 h-6 text-neutral-500 dark:text-neutral-400" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Galeri</div>
              <div className="text-[28px] leading-none font-semibold tracking-[-0.035em] tabular-nums dark:text-white">{form.gallery.length}</div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] p-5">
          <div className="hidden" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-11 h-11 rounded-[13px] bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-center">
              <MapPin className="w-6 h-6 text-neutral-500 dark:text-neutral-400" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Marker</div>
              <div className="text-[28px] leading-none font-semibold tracking-[-0.035em] tabular-nums dark:text-white">{form.markers.length}</div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] p-5">
          <div className="hidden" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-11 h-11 rounded-[13px] bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-center">
              <LinkIcon className="w-6 h-6 text-neutral-500 dark:text-neutral-400" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Kaynak</div>
              <div className="text-[28px] leading-none font-semibold tracking-[-0.035em] tabular-nums dark:text-white">{form.source.length}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div ref={errorRef} className="flex items-center gap-3 p-4 rounded-2xl bg-red-500/[0.08] text-red-700 dark:text-red-300">
          <AlertCircle className="w-5 h-5 dark:text-red-400 text-red-600 flex-shrink-0" />
          <p className="dark:text-red-400 text-red-600 text-sm">{error}</p>
          <button onClick={() => setError(null)} className="ml-auto">
            <X className="w-4 h-4 dark:text-red-400 text-red-600" />
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Temel Bilgiler */}
        <div className="rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] p-6">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-8 h-8 rounded-full bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-center">
              <User className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
            </div>
            <h2 className="text-[17px] font-semibold tracking-[-0.015em] dark:text-white text-neutral-900">Temel Bilgiler</h2>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" />
                Sanatçı Adı
              </Label>
              <Input
                type="text"
                name="name"
                placeholder="örn: Adil Erdem Bayazıt"
                value={form.name}
                onChange={handleChange}
                required
                className="bg-white dark:bg-white/[0.04] border-black/[0.08] dark:border-white/10 dark:text-white text-neutral-900 placeholder:text-neutral-400 rounded-xl focus-visible:border-blue-500/50 focus-visible:ring-4 focus-visible:ring-blue-500/15 focus-visible:ring-offset-0"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                <Hash className="w-3.5 h-3.5" />
                Sanatçı ID
              </Label>
              <div className="flex gap-3">
                <Input
                  type="text"
                  name="id"
                  placeholder="örn: adil_erdem_bayazit"
                  value={form.id}
                  onChange={handleChange}
                  required
                  className="flex-1 bg-white dark:bg-white/[0.04] border-black/[0.08] dark:border-white/10 dark:text-white text-neutral-900 placeholder:text-neutral-400 rounded-xl focus-visible:border-blue-500/50 focus-visible:ring-4 focus-visible:ring-blue-500/15 focus-visible:ring-offset-0"
                />
                <Button
                  type="button"
                  onClick={generateIdFromName}
                  className="dark:bg-white/5 bg-black/5 dark:border-white/5 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10 active:scale-[0.97] transition-all rounded-full"
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  Otomatik Oluştur
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Profil Resmi */}
        <div className="rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] p-6">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-8 h-8 rounded-full bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-center">
              <ImageIcon className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
            </div>
            <h2 className="text-[17px] font-semibold tracking-[-0.015em] dark:text-white text-neutral-900">Profil Resmi</h2>
          </div>

          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <Input
                type="text"
                placeholder="Resim URL'si girin veya dosya yükleyin"
                value={imageInput}
                onChange={(e) => {
                  setImageInput(e.target.value);
                  if (imageInputError) setImageInputError(null);
                }}
                className="flex-1 bg-white dark:bg-white/[0.04] border-black/[0.08] dark:border-white/10 dark:text-white text-neutral-900 placeholder:text-neutral-400 rounded-xl focus-visible:border-blue-500/50 focus-visible:ring-4 focus-visible:ring-blue-500/15 focus-visible:ring-offset-0"
              />
              <Button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="!bg-blue-600 hover:!bg-blue-700 text-white active:scale-[0.97] transition-all rounded-full"
              >
                {uploading ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4 mr-2" />
                )}
                {uploading ? 'Yükleniyor...' : 'Yükle'}
              </Button>
              <Button
                type="button"
                onClick={() => {
                  if (imageInput.trim()) {
                    if (!isValidUrl(imageInput.trim())) {
                      setImageInputError('Geçerli bir URL girin (http:// veya https:// ile başlamalı)');
                      return;
                    }
                    setImageInputError(null);
                    setForm(prev => ({ ...prev, image: imageInput.trim() }));
                    setImageInput("");
                  }
                }}
                className="!bg-blue-600 hover:!bg-blue-500 text-white active:scale-[0.97] transition-all rounded-full"
              >
                <Plus className="w-4 h-4 mr-2" />
                Ekle
              </Button>
              <input
                type="file"
                ref={fileInputRef}
                onChange={(e) => handleFileChange(e)}
                accept="image/*"
                className="hidden"
              />
            </div>
            {uploadError && (
              <p className="text-sm dark:text-red-400 text-red-600 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" />
                {uploadError}
              </p>
            )}
            {imageInputError && (
              <p className="text-sm dark:text-red-400 text-red-600 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" />
                {imageInputError}
              </p>
            )}
            {form.image && (
              <div className="flex items-center gap-4 p-3 rounded-2xl dark:bg-white/[0.04] bg-black/[0.03]">
                <div className="relative h-24 w-24 rounded-xl overflow-hidden flex-shrink-0">
                  <Image
                    src={form.image}
                    alt="Yüklenen resim"
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium dark:text-white text-neutral-900">Profil resmi yüklendi</p>
                  <p className="text-xs dark:text-neutral-400 text-neutral-500 truncate mt-1">{form.image}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setForm(prev => ({ ...prev, image: '' }))}
                  className="dark:text-neutral-400 text-neutral-500 dark:hover:text-red-400 hover:text-red-500 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Section 3: Galeri */}
        <div className="rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] p-6">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-8 h-8 rounded-full bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-center">
              <Images className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
            </div>
            <h2 className="text-[17px] font-semibold tracking-[-0.015em] dark:text-white text-neutral-900">Galeri Resimleri</h2>
            {form.gallery.length > 0 && (
              <span className="ml-2 h-5 px-2 text-xs rounded-full bg-black/[0.06] text-neutral-600 dark:bg-white/[0.1] dark:text-neutral-300 flex items-center justify-center">
                {form.gallery.length}
              </span>
            )}
          </div>

          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <Input
                type="text"
                placeholder="Galeri resmi URL'si girin veya dosya yükleyin"
                value={galleryInput}
                onChange={(e) => {
                  setGalleryInput(e.target.value);
                  if (galleryInputError) setGalleryInputError(null);
                }}
                className="flex-1 bg-white dark:bg-white/[0.04] border-black/[0.08] dark:border-white/10 dark:text-white text-neutral-900 placeholder:text-neutral-400 rounded-xl focus-visible:border-blue-500/50 focus-visible:ring-4 focus-visible:ring-blue-500/15 focus-visible:ring-offset-0"
              />
              <Button
                type="button"
                onClick={() => galleryFileInputRef.current?.click()}
                disabled={uploading}
                className="!bg-blue-600 hover:!bg-blue-700 text-white active:scale-[0.97] transition-all rounded-full"
              >
                {uploading ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4 mr-2" />
                )}
                Yükle
              </Button>
              <Button
                type="button"
                onClick={handleAddGalleryItem}
                className="!bg-blue-600 hover:!bg-blue-500 text-white active:scale-[0.97] transition-all rounded-full"
              >
                <Plus className="w-4 h-4 mr-2" />
                Ekle
              </Button>
              <input
                type="file"
                ref={galleryFileInputRef}
                onChange={(e) => handleFileChange(e, true)}
                accept="image/*"
                className="hidden"
              />
            </div>

            {galleryInputError && (
              <p className="text-sm dark:text-red-400 text-red-600 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" />
                {galleryInputError}
              </p>
            )}

            {form.gallery.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {form.gallery.map((item, index) => (
                  <div key={index} className="relative group rounded-2xl overflow-hidden border dark:border-white/5 border-black/5 dark:bg-white/[0.04] bg-black/[0.03]">
                    {item.startsWith('/') || item.startsWith('http') ? (
                      <div className="relative h-40 w-full">
                        <Image
                          src={item}
                          alt={`Galeri resmi ${index + 1}`}
                          fill
                          className="object-cover"
                        />
                      </div>
                    ) : (
                      <div className="h-40 flex items-center justify-center p-4">
                        <p className="text-sm dark:text-neutral-400 text-neutral-500 truncate">{item}</p>
                      </div>
                    )}
                    <div className="flex items-center justify-between p-3">
                      <span className="text-xs dark:text-neutral-400 text-neutral-500">Resim {index + 1}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveGalleryItem(index)}
                        className="p-1.5 rounded-lg dark:bg-red-500/10 bg-red-50 dark:text-red-400 text-red-600 dark:hover:bg-red-500/20 hover:bg-red-100 transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {form.gallery.length === 0 && (
              <div className="flex flex-col items-center justify-center py-10 rounded-2xl border-3 border-dashed dark:border-white/5 border-black/5">
                <Images className="w-8 h-8 dark:text-neutral-600 text-neutral-300 mb-2" />
                <p className="text-sm dark:text-neutral-500 text-neutral-400">Henüz galeri resmi eklenmedi</p>
              </div>
            )}
          </div>
        </div>

        {/* Section 4: İçerikler */}
        <div className="rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] p-6 space-y-6">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-full bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-center">
              <FileText className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
            </div>
            <h2 className="text-[17px] font-semibold tracking-[-0.015em] dark:text-white text-neutral-900">İçerikler</h2>
          </div>

          <AdminAiEnrichBar
            type="artist"
            name={form.name}
            fields={{
              content_tr: form.content_tr,
              content_en: form.content_en,
              content_edb: form.content_edb,
              content_edb_en: form.content_edb_en,
            }}
            onEnrich={(enriched) => setForm((prev) => ({ ...prev, ...enriched }))}
          />

          <div className="space-y-5 pt-2">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                  Edebi İçerik (Türkçe)
                </Label>
                <AiFieldButton
                  label="🤖 AI ile Oluştur"
                  action="generate_edb"
                  type="artist"
                  name={form.name}
                  fields={{
                    content_tr: form.content_tr,
                    content_edb: form.content_edb,
                  }}
                  onEnrich={(enriched) => setForm((prev) => ({ ...prev, ...enriched }))}
                />
              </div>
              <div data-color-mode="auto">
                <MDEditor
                  value={form.content_edb}
                  onChange={(val) => setForm(prev => ({ ...prev, content_edb: val || '' }))}
                  height={250}
                  preview="edit"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                  Edebi İçerik (İngilizce)
                </Label>
                <AiFieldButton
                  label="🤖 AI ile Çevir (EN)"
                  action="translate_edb_en"
                  type="artist"
                  name={form.name}
                  fields={{
                    content_edb: form.content_edb,
                    content_edb_en: form.content_edb_en,
                  }}
                  onEnrich={(enriched) => setForm((prev) => ({ ...prev, ...enriched }))}
                />
              </div>
              <div data-color-mode="auto">
                <MDEditor
                  value={form.content_edb_en}
                  onChange={(val) => setForm(prev => ({ ...prev, content_edb_en: val || '' }))}
                  height={250}
                  preview="edit"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                Biyografi (Türkçe)
              </Label>
              <div data-color-mode="auto">
                <MDEditor
                  value={form.content_tr}
                  onChange={(val) => setForm(prev => ({ ...prev, content_tr: val || '' }))}
                  height={250}
                  preview="edit"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <Label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                  Biyografi (İngilizce)
                </Label>
                <AiFieldButton
                  label="🤖 AI ile Çevir (EN)"
                  action="translate_en"
                  type="artist"
                  name={form.name}
                  fields={{
                    content_tr: form.content_tr,
                    content_en: form.content_en,
                  }}
                  onEnrich={(enriched) => setForm((prev) => ({ ...prev, ...enriched }))}
                />
              </div>
              <div data-color-mode="auto">
                <MDEditor
                  value={form.content_en}
                  onChange={(val) => setForm(prev => ({ ...prev, content_en: val || '' }))}
                  height={250}
                  preview="edit"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section 5: Kaynaklar */}
        <div className="rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] p-6">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-8 h-8 rounded-full bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-center">
              <LinkIcon className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
            </div>
            <h2 className="text-[17px] font-semibold tracking-[-0.015em] dark:text-white text-neutral-900">Kaynaklar</h2>
            {form.source.length > 0 && (
              <span className="ml-2 h-5 px-2 text-xs rounded-full dark:bg-blue-500/20 bg-blue-100 dark:text-blue-400 text-blue-600 flex items-center justify-center">
                {form.source.length}
              </span>
            )}
          </div>

          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <Input
                type="text"
                placeholder="Kaynak URL / Adı"
                value={sourceInput.source}
                onChange={(e) => setSourceInput({ ...sourceInput, source: e.target.value })}
                className="flex-1 bg-white dark:bg-white/[0.04] border-black/[0.08] dark:border-white/10 dark:text-white text-neutral-900 placeholder:text-neutral-400 rounded-xl focus-visible:border-blue-500/50 focus-visible:ring-4 focus-visible:ring-blue-500/15 focus-visible:ring-offset-0"
              />
              <Input
                type="text"
                placeholder="Kaynak Açıklaması"
                value={sourceInput.source_des}
                onChange={(e) => setSourceInput({ ...sourceInput, source_des: e.target.value })}
                className="flex-1 bg-white dark:bg-white/[0.04] border-black/[0.08] dark:border-white/10 dark:text-white text-neutral-900 placeholder:text-neutral-400 rounded-xl focus-visible:border-blue-500/50 focus-visible:ring-4 focus-visible:ring-blue-500/15 focus-visible:ring-offset-0"
              />
              <Button
                type="button"
                onClick={handleAddSourceItem}
                className="bg-blue-600 hover:bg-blue-500 text-white active:scale-[0.97] transition-all rounded-full"
              >
                <Plus className="w-4 h-4 mr-2" />
                Ekle
              </Button>
            </div>

            {form.source.length > 0 ? (
              <div className="space-y-2">
                {form.source.map((item, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 p-3 rounded-2xl dark:bg-white/5 bg-black/5 dark:hover:bg-white/[0.07] hover:bg-black/[0.07] transition-all"
                  >
                    <div className="w-8 h-8 rounded-lg dark:bg-white/5 bg-black/5 flex items-center justify-center flex-shrink-0">
                      <LinkIcon className="w-4 h-4 dark:text-neutral-400 text-neutral-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium dark:text-white text-neutral-900 truncate">{item.source}</p>
                      <p className="text-xs dark:text-neutral-400 text-neutral-500 truncate">{item.source_des}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveSourceItem(index)}
                      className="p-2 rounded-xl dark:bg-red-500/10 bg-red-50 dark:text-red-400 text-red-600 dark:hover:bg-red-500/20 hover:bg-red-100 transition-all flex-shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-10 rounded-2xl border-3 border-dashed dark:border-white/5 border-black/5">
                <LinkIcon className="w-8 h-8 dark:text-neutral-600 text-neutral-300 mb-2" />
                <p className="text-sm dark:text-neutral-500 text-neutral-400">Henüz kaynak eklenmedi</p>
              </div>
            )}
          </div>
        </div>

        {/* Section 6: Marker'lar */}
        <div className="rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03] p-6">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-8 h-8 rounded-full bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-center">
              <MapPin className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
            </div>
            <h2 className="text-[17px] font-semibold tracking-[-0.015em] dark:text-white text-neutral-900">Harita Marker&apos;ları</h2>
            {form.markers.length > 0 && (
              <span className="ml-2 h-5 px-2 text-xs rounded-full dark:bg-rose-500/20 bg-rose-100 dark:text-rose-400 text-rose-600 flex items-center justify-center">
                {form.markers.length}
              </span>
            )}
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label className="dark:text-neutral-300 text-neutral-700 text-sm">Marker Başlığı</Label>
                <Input
                  type="text"
                  placeholder="Otomatik oluşturulacak..."
                  value={markerInput.title || currentMarkerTitle}
                  onChange={(e) => setMarkerInput({ ...markerInput, title: e.target.value })}
                  className="bg-white dark:bg-white/[0.04] border-black/[0.08] dark:border-white/10 dark:text-white text-neutral-900 placeholder:text-neutral-400 rounded-xl focus-visible:border-blue-500/50 focus-visible:ring-4 focus-visible:ring-blue-500/15 focus-visible:ring-offset-0"
                />
              </div>
              <div className="space-y-2">
                <Label className="dark:text-neutral-300 text-neutral-700 text-sm">Marker Açıklaması</Label>
                <Input
                  type="text"
                  placeholder="Otomatik oluşturulacak..."
                  value={markerInput.description || currentMarkerDescription}
                  onChange={(e) => setMarkerInput({ ...markerInput, description: e.target.value })}
                  className="bg-white dark:bg-white/[0.04] border-black/[0.08] dark:border-white/10 dark:text-white text-neutral-900 placeholder:text-neutral-400 rounded-xl focus-visible:border-blue-500/50 focus-visible:ring-4 focus-visible:ring-blue-500/15 focus-visible:ring-offset-0"
                />
              </div>
            </div>

            <div className="w-full h-[400px] rounded-2xl overflow-hidden border dark:border-white/10 border-black/10">
              <DynamicMap
                markers={form.markers}
                selectedLocation={selectedLocation}
                onLocationSelect={handleLocationSelect}
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <select
                value={markerInput.category}
                onChange={(e) => setMarkerInput({ ...markerInput, category: e.target.value as MarkerCategory })}
                className="flex-1 h-10 rounded-xl bg-white dark:bg-white/[0.04] border-black/[0.08] dark:border-white/10 border dark:text-white text-neutral-900 px-3 text-sm focus:ring-2 focus:ring-blue-500/40 outline-none transition-all"
              >
                <option value={MarkerCategory.LIVING_PLACE}>Yaşadığı Yer</option>
                <option value={MarkerCategory.BURIAL_PLACE}>Mezar Yeri</option>
                <option value={MarkerCategory.WORKING_PLACE}>Çalıştığı Yer</option>
                <option value={MarkerCategory.EDUCATION_RECEIVED}>Eğitim Aldığı Yer</option>
                <option value={MarkerCategory.EDUCATION_GIVEN}>Eğitim Verdiği Yer</option>
              </select>
              <Button
                type="button"
                onClick={handleAddMarkerItem}
                disabled={!selectedLocation}
                className="bg-blue-600 hover:bg-blue-500 text-white active:scale-[0.97] transition-all rounded-full disabled:opacity-40"
              >
                <MapPin className="w-4 h-4 mr-2" />
                Marker Ekle
              </Button>
            </div>

            {/* Marker Önizleme */}
            {form.name && selectedLocation && (
              <div className="p-4 rounded-2xl dark:bg-blue-500/10 bg-blue-50 border dark:border-blue-500/20 border-blue-200">
                <div className="flex items-center gap-2 mb-2">
                  <Eye className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                  <span className="text-sm font-medium dark:text-blue-300 text-blue-700">Marker Önizlemesi</span>
                </div>
                <div className="text-sm">
                  <p className="font-medium dark:text-white text-neutral-900">
                    {markerInput.title.trim() || `${form.name}'ın ${categoryLabels[markerInput.category]}`}
                  </p>
                  <p className="dark:text-neutral-300 text-neutral-600 mt-1 text-xs">
                    {markerInput.description.trim() || (form.content_tr
                      ? (form.content_tr.length > 150 ? form.content_tr.substring(0, 150) + '...' : form.content_tr)
                      : `${form.name} ile ilgili konum bilgisi.`
                    )}
                  </p>
                  <p className="dark:text-neutral-500 text-neutral-400 mt-1 text-xs">
                    {selectedLocation.lat.toFixed(4)}, {selectedLocation.lng.toFixed(4)}
                  </p>
                </div>
              </div>
            )}

            {/* Eklenen Marker'lar */}
            {form.markers.length > 0 ? (
              <div className="space-y-2">
                {form.markers.map((item, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 p-3 rounded-2xl dark:bg-white/5 bg-black/5 dark:hover:bg-white/[0.07] hover:bg-black/[0.07] transition-all"
                  >
                    <div className="w-10 h-10 rounded-xl dark:bg-rose-500/10 bg-rose-50 flex items-center justify-center flex-shrink-0">
                      <MapPin className="w-5 h-5 text-neutral-500 dark:text-neutral-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium dark:text-white text-neutral-900">{item.title}</p>
                      <p className="text-xs dark:text-neutral-400 text-neutral-500 truncate">{item.description}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-400 text-neutral-500">
                          {categoryLabels[item.category]}
                        </span>
                        <span className="text-[10px] dark:text-neutral-500 text-neutral-400">
                          {item.lat.toFixed(4)}, {item.lng.toFixed(4)}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveMarkerItem(index)}
                      className="p-2 rounded-xl dark:bg-red-500/10 bg-red-50 dark:text-red-400 text-red-600 dark:hover:bg-red-500/20 hover:bg-red-100 transition-all flex-shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-10 rounded-2xl border-3 border-dashed dark:border-white/5 border-black/5">
                <MapPin className="w-8 h-8 dark:text-neutral-600 text-neutral-300 mb-2" />
                <p className="text-sm dark:text-neutral-500 text-neutral-400">Henüz marker eklenmedi</p>
                <p className="text-xs dark:text-neutral-600 text-neutral-400 mt-1">Haritaya tıklayarak konum seçin</p>
              </div>
            )}
          </div>
        </div>

        {/* Section 7: Yayınlama & Gönder */}
        <div className="sticky bottom-[8.75rem] lg:bottom-4 z-30 rounded-[22px] border border-black/[0.08] bg-white/85 backdrop-blur-xl backdrop-saturate-150 shadow-[0_18px_50px_-20px_rgb(0_0_0/0.35)] dark:border-white/10 dark:bg-neutral-900/85 p-4 sm:px-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setForm(prev => ({ ...prev, isPublished: !prev.isPublished }))}
                className={`relative w-12 h-7 rounded-full transition-all duration-200 ${
                  form.isPublished
                    ? 'bg-green-500'
                    : 'dark:bg-white/10 bg-black/10'
                }`}
              >
                <div
                  className={`absolute top-1 w-5 h-5 bg-white rounded-full shadow-sm transition-all duration-200 ${
                    form.isPublished ? 'left-6' : 'left-1'
                  }`}
                />
              </button>
              <div>
                <p className="text-sm font-medium dark:text-white text-neutral-900">
                  {form.isPublished ? 'Yayında' : 'Taslak'}
                </p>
                <p className="text-xs dark:text-neutral-400 text-neutral-500">
                  {form.isPublished
                    ? 'Sanatçı profili herkese açık olacak'
                    : 'Sanatçı profili taslak olarak kaydedilecek'}
                </p>
              </div>
            </div>
            <input type="hidden" name="isPublished" value={form.isPublished ? 'true' : 'false'} />

            <Button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto bg-blue-600 hover:bg-blue-500 text-white font-medium active:scale-[0.98] transition-all rounded-full px-7 h-11 text-[15px] shadow-[0_8px_24px_-8px_rgb(69_82_230/0.6)]"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Ekleniyor...
                </>
              ) : (
                <>
                  <UserPlus className="w-5 h-5 mr-2" />
                  Sanatçıyı Ekle
                </>
              )}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}