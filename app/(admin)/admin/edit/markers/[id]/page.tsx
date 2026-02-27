"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import {
    MapPin,
    User,
    Hash,
    FileText,
    ImageIcon,
    Loader2,
    Sparkles,
    AlertCircle,
    X,
    Eye,
    Navigation,
    Tag,
    Save,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import BackButton from "@/components/BackButton";
import { useToast } from "@/components/ui/use-toast";
import { MarkerCategory } from "@prisma/client";
import dynamic from "next/dynamic";

interface MapComponentProps {
    selectedLocation: { lat: number; lng: number } | null;
    onLocationSelect: (lat: number, lng: number) => void;
    category?: MarkerCategory;
    center?: [number, number];
}

const DynamicMap = dynamic(() => import("./MapComponent"), {
    ssr: false,
    loading: () => (
        <div className="w-full h-[400px] dark:bg-white/5 bg-black/5 rounded-2xl flex items-center justify-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin dark:text-neutral-400 text-neutral-500" />
            <span className="dark:text-neutral-400 text-neutral-500 text-sm">
                Harita yükleniyor...
            </span>
        </div>
    ),
}) as React.ComponentType<MapComponentProps>;

interface Artist {
    id: string;
    name: string;
}

interface MarkerFormData {
    title: string;
    description: string;
    lat: number;
    lng: number;
    category: MarkerCategory;
    image: string;
    artistId: string;
}

const categoryLabels: Record<MarkerCategory, string> = {
    [MarkerCategory.LIVING_PLACE]: "Yaşadığı Yer",
    [MarkerCategory.BURIAL_PLACE]: "Mezar Yeri",
    [MarkerCategory.WORKING_PLACE]: "Çalıştığı Yer",
    [MarkerCategory.EDUCATION_RECEIVED]: "Eğitim Aldığı Yer",
    [MarkerCategory.EDUCATION_GIVEN]: "Eğitim Verdiği Yer",
};

export default function EditMarkerPage() {
    const router = useRouter();
    const params = useParams();
    const markerId = params.id as string;
    const { toast } = useToast();

    const [artists, setArtists] = useState<Artist[]>([]);
    const [loadingArtists, setLoadingArtists] = useState(true);
    const [pageLoading, setPageLoading] = useState(true);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const errorRef = useRef<HTMLDivElement>(null);
    const [selectedLocation, setSelectedLocation] = useState<{
        lat: number;
        lng: number;
    } | null>(null);

    const [formData, setFormData] = useState<MarkerFormData>({
        title: "",
        description: "",
        lat: 41.1,
        lng: 29,
        category: MarkerCategory.LIVING_PLACE,
        image: "",
        artistId: "",
    });

    // Marker verilerini çek
    useEffect(() => {
        const abortController = new AbortController();

        const fetchMarker = async () => {
            try {
                setPageLoading(true);
                const response = await fetch(`/api/admin/markers/${markerId}`, {
                    signal: abortController.signal,
                });

                if (!response.ok) {
                    throw new Error("Marker bilgileri yüklenirken bir hata oluştu");
                }

                const data = await response.json();
                setFormData({
                    title: data.title || "",
                    description: data.description || "",
                    lat: data.lat || 41.1,
                    lng: data.lng || 29,
                    category: data.category || MarkerCategory.LIVING_PLACE,
                    image: data.image || "",
                    artistId: data.artistId || "",
                });
                setSelectedLocation({ lat: data.lat, lng: data.lng });
            } catch (err) {
                if (abortController.signal.aborted) return;
                setError(
                    err instanceof Error ? err.message : "Bir hata oluştu"
                );
            } finally {
                if (!abortController.signal.aborted) {
                    setPageLoading(false);
                }
            }
        };

        if (markerId) {
            fetchMarker();
        }

        return () => {
            abortController.abort();
        };
    }, [markerId]);

    // Artists listesini çek
    useEffect(() => {
        const fetchArtists = async () => {
            try {
                const response = await fetch("/api/artists/list");
                if (response.ok) {
                    const data = await response.json();
                    setArtists(data);
                }
            } catch (error) {
                console.error("Artists yüklenirken hata:", error);
            } finally {
                setLoadingArtists(false);
            }
        };
        fetchArtists();
    }, []);

    useEffect(() => {
        if (error && errorRef.current) {
            errorRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
        }
    }, [error]);

    const handleInputChange = (
        e: React.ChangeEvent<
            HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >
    ) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleLocationSelect = (lat: number, lng: number) => {
        setSelectedLocation({ lat, lng });
        setFormData((prev) => ({ ...prev, lat, lng }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        if (!formData.title.trim()) {
            setError("Lütfen bir başlık girin.");
            setLoading(false);
            return;
        }

        if (!formData.description.trim()) {
            setError("Lütfen bir açıklama girin.");
            setLoading(false);
            return;
        }

        try {
            const dataToSubmit = {
                id: markerId,
                title: formData.title,
                description: formData.description,
                lat: formData.lat,
                lng: formData.lng,
                category: formData.category,
                image: formData.image || undefined,
                artistId: formData.artistId || undefined,
            };

            const response = await fetch("/api/admin/markers", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(dataToSubmit),
            });

            if (response.ok) {
                toast({
                    title: "Marker güncellendi",
                    description: `"${formData.title}" başarıyla güncellendi.`,
                });
                router.push("/admin/manage/markers");
                router.refresh();
            } else {
                const errorData = await response.json();
                throw new Error(
                    errorData.message || "Marker güncellenirken hata oluştu"
                );
            }
        } catch (err) {
            const errorMessage =
                err instanceof Error
                    ? err.message
                    : "Marker güncellenirken bir hata oluştu.";
            setError(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    const filledFields = [
        formData.title,
        formData.description,
        selectedLocation,
        formData.category,
    ].filter(Boolean).length;

    const selectedArtist = artists.find((a) => a.id === formData.artistId);

    if (pageLoading) {
        return (
            <div className="flex items-center justify-center min-h-[400px] gap-3">
                <Loader2 className="w-6 h-6 animate-spin dark:text-neutral-400 text-neutral-500" />
                <span className="dark:text-neutral-400 text-neutral-500 text-sm">
                    Marker bilgileri yükleniyor...
                </span>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <BackButton />
                    <div>
                        <h1 className="text-2xl font-bold flex items-center gap-2 dark:text-white text-neutral-900">
                            {formData.title
                                ? `${formData.title} Düzenleniyor`
                                : "Marker Düzenleniyor"}
                        </h1>
                        <p className="dark:text-neutral-400 text-neutral-500 mt-1 text-sm">
                            Marker bilgilerini ve konumunu düzenleyin
                        </p>
                    </div>
                </div>
            </div>

            {/* Progress Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
                    <div
                        className="absolute inset-0 bg-gradient-to-br dark:from-blue-500/20 dark:via-indigo-500/10 dark:to-transparent from-blue-200 to-indigo-100"
                        aria-hidden
                    />
                    <div className="relative flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-blue-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                            <Sparkles className="w-6 h-6 dark:text-blue-200 text-blue-700" />
                        </div>
                        <div>
                            <div className="text-sm dark:text-neutral-400 text-neutral-500">
                                Tamamlanan
                            </div>
                            <div className="text-2xl font-semibold dark:text-white">
                                {filledFields}/4
                            </div>
                        </div>
                    </div>
                </div>

                <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
                    <div
                        className="absolute inset-0 bg-gradient-to-br dark:from-amber-500/20 dark:via-orange-500/10 dark:to-transparent from-amber-200 to-orange-100"
                        aria-hidden
                    />
                    <div className="relative flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-amber-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                            <Tag className="w-6 h-6 dark:text-amber-200 text-amber-700" />
                        </div>
                        <div>
                            <div className="text-sm dark:text-neutral-400 text-neutral-500">
                                Kategori
                            </div>
                            <div className="text-lg font-semibold dark:text-white truncate">
                                {categoryLabels[formData.category]}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
                    <div
                        className="absolute inset-0 bg-gradient-to-br dark:from-green-500/20 dark:via-emerald-500/10 dark:to-transparent from-green-200 to-emerald-100"
                        aria-hidden
                    />
                    <div className="relative flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-green-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                            <Navigation className="w-6 h-6 dark:text-green-200 text-green-700" />
                        </div>
                        <div>
                            <div className="text-sm dark:text-neutral-400 text-neutral-500">
                                Konum
                            </div>
                            <div className="text-lg font-semibold dark:text-white">
                                {selectedLocation ? "Seçildi ✓" : "Bekleniyor"}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
                    <div
                        className="absolute inset-0 bg-gradient-to-br dark:from-violet-500/20 dark:via-purple-500/10 dark:to-transparent from-violet-200 to-purple-100"
                        aria-hidden
                    />
                    <div className="relative flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-violet-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                            <User className="w-6 h-6 dark:text-violet-200 text-violet-700" />
                        </div>
                        <div>
                            <div className="text-sm dark:text-neutral-400 text-neutral-500">
                                Sanatçı
                            </div>
                            <div className="text-lg font-semibold dark:text-white truncate">
                                {selectedArtist ? selectedArtist.name : "Seçilmedi"}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Error Alert */}
            {error && (
                <div
                    ref={errorRef}
                    className="flex items-center gap-3 p-4 rounded-2xl border-2 dark:bg-red-500/10 bg-red-50 dark:border-red-500/20 border-red-200"
                >
                    <AlertCircle className="w-5 h-5 dark:text-red-400 text-red-600 flex-shrink-0" />
                    <p className="dark:text-red-400 text-red-600 text-sm">{error}</p>
                    <button onClick={() => setError(null)} className="ml-auto">
                        <X className="w-4 h-4 dark:text-red-400 text-red-600" />
                    </button>
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Section 1: Temel Bilgiler */}
                <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-6">
                    <div className="flex items-center gap-2 mb-6">
                        <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center">
                            <Hash className="w-4 h-4 dark:text-blue-300 text-blue-600" />
                        </div>
                        <h2 className="text-lg font-semibold dark:text-white text-neutral-900">
                            Temel Bilgiler
                        </h2>
                    </div>

                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                                <MapPin className="w-3.5 h-3.5" />
                                Başlık *
                            </Label>
                            <Input
                                type="text"
                                name="title"
                                placeholder="örn: Mevlana Müzesi"
                                value={formData.title}
                                onChange={handleInputChange}
                                required
                                className="dark:bg-white/5 bg-black/5 border-none dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400 rounded-xl"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                                <FileText className="w-3.5 h-3.5" />
                                Açıklama *
                            </Label>
                            <textarea
                                name="description"
                                rows={4}
                                required
                                value={formData.description}
                                onChange={handleInputChange}
                                className="flex w-full rounded-xl px-3 py-2 text-sm dark:bg-white/5 bg-black/5 border-none dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all resize-none"
                                placeholder="Marker hakkında kısa bir açıklama yazın..."
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                                    <Tag className="w-3.5 h-3.5" />
                                    Kategori *
                                </Label>
                                <select
                                    name="category"
                                    required
                                    value={formData.category}
                                    onChange={handleInputChange}
                                    className="flex h-10 w-full rounded-xl px-3 text-sm dark:bg-white/5 bg-black/5 dark:text-white text-neutral-900 focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all"
                                >
                                    {Object.entries(categoryLabels).map(([value, label]) => (
                                        <option
                                            key={value}
                                            value={value}
                                            className="dark:bg-neutral-900 bg-white"
                                        >
                                            {label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-2">
                                <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                                    <User className="w-3.5 h-3.5" />
                                    Sanatçı (Opsiyonel)
                                </Label>
                                <select
                                    name="artistId"
                                    value={formData.artistId}
                                    onChange={handleInputChange}
                                    disabled={loadingArtists}
                                    className="flex h-10 w-full rounded-xl px-3 text-sm dark:bg-white/5 bg-black/5 dark:text-white text-neutral-900 focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all disabled:opacity-50"
                                >
                                    <option value="" className="dark:bg-neutral-900 bg-white">
                                        {loadingArtists
                                            ? "Yükleniyor..."
                                            : "Sanatçı seçin (opsiyonel)"}
                                    </option>
                                    {artists.map((artist) => (
                                        <option
                                            key={artist.id}
                                            value={artist.id}
                                            className="dark:bg-neutral-900 bg-white"
                                        >
                                            {artist.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Section 2: Görsel */}
                <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-6">
                    <div className="flex items-center gap-2 mb-6">
                        <div className="w-8 h-8 rounded-lg bg-green-500/20 flex items-center justify-center">
                            <ImageIcon className="w-4 h-4 dark:text-green-300 text-green-600" />
                        </div>
                        <h2 className="text-lg font-semibold dark:text-white text-neutral-900">
                            Görsel
                        </h2>
                        <span className="ml-1 text-xs dark:text-neutral-500 text-neutral-400">
                            (Opsiyonel)
                        </span>
                    </div>

                    <div className="space-y-2">
                        <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                            <ImageIcon className="w-3.5 h-3.5" />
                            Resim URL
                        </Label>
                        <Input
                            type="text"
                            name="image"
                            placeholder="https://example.com/image.jpg"
                            value={formData.image}
                            onChange={handleInputChange}
                            className="dark:bg-white/5 bg-black/5 border-none dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400 rounded-xl"
                        />
                        {formData.image && (
                            <div className="flex items-center gap-3 p-3 rounded-2xl dark:bg-white/5 bg-black/5 mt-2">
                                <div className="w-8 h-8 rounded-lg dark:bg-green-500/10 bg-green-50 flex items-center justify-center flex-shrink-0">
                                    <ImageIcon className="w-4 h-4 dark:text-green-400 text-green-600" />
                                </div>
                                <p className="text-sm dark:text-neutral-300 text-neutral-700 truncate flex-1">
                                    {formData.image}
                                </p>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setFormData((prev) => ({ ...prev, image: "" }))
                                    }
                                    className="dark:text-neutral-400 text-neutral-500 dark:hover:text-red-400 hover:text-red-500 transition-colors"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Section 3: Konum Seçimi */}
                <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-6">
                    <div className="flex items-center gap-2 mb-6">
                        <div className="w-8 h-8 rounded-lg bg-rose-500/20 flex items-center justify-center">
                            <MapPin className="w-4 h-4 dark:text-rose-300 text-rose-600" />
                        </div>
                        <h2 className="text-lg font-semibold dark:text-white text-neutral-900">
                            Konum Seçimi
                        </h2>
                    </div>

                    <div className="space-y-4">
                        <div className="w-full h-[400px] rounded-2xl overflow-hidden border-2 dark:border-white/10 border-black/10">
                            <DynamicMap
                                selectedLocation={selectedLocation}
                                onLocationSelect={handleLocationSelect}
                                category={formData.category}
                                center={[formData.lat, formData.lng]}
                            />
                        </div>

                        <p className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1.5">
                            <Navigation className="w-3.5 h-3.5" />
                            Haritaya tıklayarak konumu değiştirebilirsiniz veya koordinatları
                            manuel güncelleyin.
                        </p>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label className="dark:text-neutral-300 text-neutral-700 text-sm">
                                    Enlem (Lat)
                                </Label>
                                <Input
                                    type="number"
                                    name="lat"
                                    step="any"
                                    required
                                    value={formData.lat}
                                    onChange={handleInputChange}
                                    className="dark:bg-white/5 bg-black/5 border-none dark:text-white text-neutral-900 rounded-xl"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label className="dark:text-neutral-300 text-neutral-700 text-sm">
                                    Boylam (Lng)
                                </Label>
                                <Input
                                    type="number"
                                    name="lng"
                                    step="any"
                                    required
                                    value={formData.lng}
                                    onChange={handleInputChange}
                                    className="dark:bg-white/5 bg-black/5 border-none dark:text-white text-neutral-900 rounded-xl"
                                />
                            </div>
                        </div>

                        {/* Coordinate Preview */}
                        {selectedLocation && (
                            <div className="p-4 rounded-2xl dark:bg-blue-500/10 bg-blue-50 border-2 dark:border-blue-500/20 border-blue-200">
                                <div className="flex items-center gap-2 mb-2">
                                    <Eye className="w-4 h-4 dark:text-blue-400 text-blue-600" />
                                    <span className="text-sm font-medium dark:text-blue-300 text-blue-700">
                                        Mevcut Konum
                                    </span>
                                </div>
                                <div className="text-sm space-y-1">
                                    {formData.title && (
                                        <p className="font-medium dark:text-white text-neutral-900">
                                            {formData.title}
                                        </p>
                                    )}
                                    <p className="dark:text-neutral-300 text-neutral-600 text-xs">
                                        {categoryLabels[formData.category]}
                                        {selectedArtist && ` · ${selectedArtist.name}`}
                                    </p>
                                    <p className="dark:text-neutral-500 text-neutral-400 text-xs font-mono">
                                        {selectedLocation.lat.toFixed(6)},{" "}
                                        {selectedLocation.lng.toFixed(6)}
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Section 4: İşlem Butonları */}
                <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-6">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl dark:bg-blue-500/10 bg-blue-50 flex items-center justify-center">
                                <MapPin className="w-5 h-5 dark:text-blue-400 text-blue-600" />
                            </div>
                            <div>
                                <p className="text-sm font-medium dark:text-white text-neutral-900">
                                    Değişiklikleri kaydetmeye hazır mısınız?
                                </p>
                                <p className="text-xs dark:text-neutral-400 text-neutral-500">
                                    Tüm değişiklikler anında uygulanacaktır
                                </p>
                            </div>
                        </div>

                        <div className="flex gap-3 w-full sm:w-auto">
                            <Button
                                type="button"
                                onClick={() => router.back()}
                                className="flex-1 sm:flex-none dark:bg-white/5 bg-black/5 dark:border-white/5 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl px-6"
                            >
                                İptal
                            </Button>
                            <Button
                                type="submit"
                                disabled={loading}
                                className="flex-1 sm:flex-none bg-blue-600 hover:bg-blue-700 text-white font-semibold hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl px-8 py-3 text-base"
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                                        Kaydediliyor...
                                    </>
                                ) : (
                                    <>
                                        <Save className="w-5 h-5 mr-2" />
                                        Değişiklikleri Kaydet
                                    </>
                                )}
                            </Button>
                        </div>
                    </div>
                </div>
            </form>
        </div>
    );
}
