'use client';

import { useState, useEffect } from 'react';
import { MarkerCategory } from '@prisma/client';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, MapPin, Save } from 'lucide-react';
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

interface EditMarkerModalProps {
  marker: Marker | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (updatedMarker: Marker) => void;
}

const categoryLabels: Record<MarkerCategory, string> = {
  LIVING_PLACE: 'Yaşadığı Yer',
  BURIAL_PLACE: 'Defnedildiği Yer',
  WORKING_PLACE: 'Çalıştığı Yer',
  EDUCATION_RECEIVED: 'Eğitim Aldığı Yer',
  EDUCATION_GIVEN: 'Eğitim Verdiği Yer',
};

export default function EditMarkerModal({
  marker,
  isOpen,
  onClose,
  onSuccess,
}: EditMarkerModalProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<MarkerCategory>('LIVING_PLACE');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [image, setImage] = useState('');

  useEffect(() => {
    if (marker) {
      setTitle(marker.title || '');
      setDescription(marker.description || '');
      setCategory(marker.category || 'LIVING_PLACE');
      setLat(String(marker.lat || ''));
      setLng(String(marker.lng || ''));
      setImage(marker.image || '');
    }
  }, [marker]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!marker) return;

    setLoading(true);
    try {
      const response = await fetch(`/api/admin/markers/${marker.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          category,
          lat: parseFloat(lat),
          lng: parseFloat(lng),
          image: image || null,
        }),
      });

      if (response.ok) {
        const updated = await response.json();
        toast({
          title: 'Marker Güncellendi',
          description: 'Marker bilgileri başarıyla kaydedildi.',
        });
        onSuccess(updated);
        onClose();
      } else {
        const data = await response.json();
        toast({
          title: 'Hata',
          description: data.message || 'Güncelleme yapılırken hata oluştu.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Marker güncelleme hatası:', error);
      toast({
        title: 'Hata',
        description: 'Sunucu ile iletişim kurulamadı.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[500px] rounded-[24px] dark:bg-neutral-900 bg-white border dark:border-white/10 border-black/10">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-semibold dark:text-white text-neutral-900">
            <MapPin className="w-5 h-5 text-blue-500" />
            Noktayı düzenle
          </DialogTitle>
          <DialogDescription className="dark:text-neutral-400 text-neutral-500">
            Harita konum bilgilerini ve detaylarını güncelleyin.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Başlık */}
          <div className="space-y-1.5">
            <Label htmlFor="title" className="text-sm font-medium dark:text-neutral-300 text-neutral-700">
              Başlık
            </Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Marker başlığı"
              required
              className="rounded-xl dark:bg-white/[0.04] bg-black/[0.03] dark:border-white/10 border-black/10 dark:text-white text-neutral-900"
            />
          </div>

          {/* Kategori */}
          <div className="space-y-1.5">
            <Label htmlFor="category" className="text-sm font-medium dark:text-neutral-300 text-neutral-700">
              Kategori
            </Label>
            <select
              id="category"
              value={category}
              onChange={(e) => setCategory(e.target.value as MarkerCategory)}
              className="w-full h-10 px-3 rounded-xl border text-sm dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 dark:text-white text-neutral-900 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            >
              {Object.entries(categoryLabels).map(([cat, label]) => (
                <option key={cat} value={cat}>
                  {label} ({cat})
                </option>
              ))}
            </select>
          </div>

          {/* Enlem / Boylam */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="lat" className="text-sm font-medium dark:text-neutral-300 text-neutral-700">
                Enlem (Lat)
              </Label>
              <Input
                id="lat"
                type="number"
                step="any"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                placeholder="41.0140"
                required
                className="rounded-xl dark:bg-white/[0.04] bg-black/[0.03] dark:border-white/10 border-black/10 dark:text-white text-neutral-900"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lng" className="text-sm font-medium dark:text-neutral-300 text-neutral-700">
                Boylam (Lng)
              </Label>
              <Input
                id="lng"
                type="number"
                step="any"
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                placeholder="28.9646"
                required
                className="rounded-xl dark:bg-white/[0.04] bg-black/[0.03] dark:border-white/10 border-black/10 dark:text-white text-neutral-900"
              />
            </div>
          </div>

          {/* Görsel URL */}
          <div className="space-y-1.5">
            <Label htmlFor="image" className="text-sm font-medium dark:text-neutral-300 text-neutral-700">
              Görsel URL (Opsiyonel)
            </Label>
            <Input
              id="image"
              value={image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="https://..."
              className="rounded-xl dark:bg-white/[0.04] bg-black/[0.03] dark:border-white/10 border-black/10 dark:text-white text-neutral-900"
            />
          </div>

          {/* Açıklama */}
          <div className="space-y-1.5">
            <Label htmlFor="description" className="text-sm font-medium dark:text-neutral-300 text-neutral-700">
              Açıklama
            </Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Marker detay açıklaması"
              rows={3}
              className="rounded-xl dark:bg-white/[0.04] bg-black/[0.03] dark:border-white/10 border-black/10 dark:text-white text-neutral-900 resize-none"
            />
          </div>

          <DialogFooter className="pt-2 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="rounded-xl dark:border-white/10 border-black/10"
            >
              İptal
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl gap-2"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Kaydet
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
