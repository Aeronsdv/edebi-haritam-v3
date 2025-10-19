'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { ArrowLeft, Save, Eye, Pin, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';

// Markdown editor'ü dynamic import ile yüklüyoruz (SSR'yi devre dışı bırakmak için)
const MDEditor = dynamic(
  () => import('@uiw/react-md-editor').then((mod) => mod.default),
  { ssr: false }
);

const categories = [
  { value: 'FEATURE', label: 'Yeni Özellik' },
  { value: 'BUGFIX', label: 'Hata Düzeltme' },
  { value: 'IMPROVEMENT', label: 'İyileştirme' },
  { value: 'DESIGN', label: 'Tasarım' },
  { value: 'PERFORMANCE', label: 'Performans' },
  { value: 'SECURITY', label: 'Güvenlik' },
  { value: 'CONTENT', label: 'İçerik' },
  { value: 'OTHER', label: 'Diğer' },
];

export default function YeniGuncellemePage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    excerpt: '',
    category: 'FEATURE',
    version: '',
    tags: '',
    isPublished: false,
    isPinned: false,
  });

  const handleSubmit = async (e: React.FormEvent, publish: boolean = false) => {
    e.preventDefault();
    setSaving(true);

    try {
      const response = await fetch('/api/updates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          isPublished: publish,
        }),
      });

      if (!response.ok) {
        throw new Error('Güncelleme oluşturulamadı');
      }

      const data = await response.json();
      alert(publish ? 'Güncelleme yayınlandı!' : 'Güncelleme taslak olarak kaydedildi!');
      router.push('/admin/manage/guncellemeler');
    } catch (error) {
      console.error('Kayıt hatası:', error);
      alert('Bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;

    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value,
    });
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" asChild>
            <Link href="/admin/manage/guncellemeler">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Geri
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-white">Yeni Güncelleme</h1>
            <p className="text-white/60">Site için yeni güncelleme oluşturun</p>
          </div>
        </div>
      </div>

      <form onSubmit={(e) => handleSubmit(e, false)}>
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Ana Form */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="bg-white/5 backdrop-blur-sm border-white/10 p-6">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="title" className="text-white">
                    Başlık *
                  </Label>
                  <Input
                    id="title"
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    placeholder="Güncelleme başlığı"
                    required
                    className="bg-white/5 border-white/10 text-white"
                  />
                </div>

                <div>
                  <Label htmlFor="excerpt" className="text-white">
                    Kısa Açıklama
                  </Label>
                  <Textarea
                    id="excerpt"
                    name="excerpt"
                    value={formData.excerpt}
                    onChange={handleChange}
                    placeholder="Güncelleme hakkında kısa bir açıklama (opsiyonel)"
                    rows={2}
                    className="bg-white/5 border-white/10 text-white resize-none"
                  />
                  <p className="text-xs text-white/40 mt-1">
                    Liste görünümünde ve önizlemede gösterilir
                  </p>
                </div>

                <div>
                  <Label htmlFor="content" className="text-white mb-2 block">
                    İçerik * (Markdown Destekli)
                  </Label>
                  <div data-color-mode="dark">
                    <MDEditor
                      value={formData.content}
                      onChange={(value) => setFormData({ ...formData, content: value || '' })}
                      height={500}
                      preview="live"
                      style={{
                        backgroundColor: 'rgba(255, 255, 255, 0.05)',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        borderRadius: '0.5rem',
                      }}
                    />
                  </div>
                  <p className="text-xs text-white/40 mt-2">
                    Canlı önizleme ile markdown editörü. Sol tarafta yaz, sağ tarafta önizle.
                  </p>
                </div>
              </div>
            </Card>

            {/* Markdown Yardım */}
            <Card className="bg-blue-500/10 border-blue-500/20 p-4">
              <h3 className="text-white font-semibold mb-2 flex items-center gap-2">
                <span>📝</span> Markdown Kılavuzu
              </h3>
              <div className="grid grid-cols-2 gap-2 text-sm text-white/80">
                <div>
                  <code className="text-blue-300">**kalın**</code> - <strong>Kalın</strong>
                </div>
                <div>
                  <code className="text-blue-300">*italik*</code> - <em>İtalik</em>
                </div>
                <div>
                  <code className="text-blue-300">`kod`</code> - <code>Kod</code>
                </div>
                <div>
                  <code className="text-blue-300">## Başlık</code> - Başlık
                </div>
                <div>
                  <code className="text-blue-300">- Liste</code> - Madde İmi
                </div>
                <div>
                  <code className="text-blue-300">[Link](url)</code> - Bağlantı
                </div>
                <div>
                  <code className="text-blue-300">```code```</code> - Kod Bloğu
                </div>
                <div>
                  <code className="text-blue-300">| tablo |</code> - Tablo
                </div>
              </div>
            </Card>
          </div>

          {/* Yan Panel - Ayarlar */}
          <div className="space-y-6">
            {/* Kategori ve Versiyon */}
            <Card className="bg-white/5 backdrop-blur-sm border-white/10 p-6">
              <h3 className="text-white font-semibold mb-4">Ayarlar</h3>
              
              <div className="space-y-4">
                <div>
                  <Label htmlFor="category" className="text-white">
                    Kategori *
                  </Label>
                  <select
                    id="category"
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    required
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-md text-white"
                  >
                    {categories.map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label htmlFor="version" className="text-white">
                    Versiyon
                  </Label>
                  <Input
                    id="version"
                    name="version"
                    value={formData.version}
                    onChange={handleChange}
                    placeholder="ör: v1.2.0"
                    className="bg-white/5 border-white/10 text-white"
                  />
                  <p className="text-xs text-white/40 mt-1">
                    Opsiyonel versiyon numarası
                  </p>
                </div>

                <div>
                  <Label htmlFor="tags" className="text-white">
                    Etiketler
                  </Label>
                  <Input
                    id="tags"
                    name="tags"
                    value={formData.tags}
                    onChange={handleChange}
                    placeholder="etiket1, etiket2, etiket3"
                    className="bg-white/5 border-white/10 text-white"
                  />
                  <p className="text-xs text-white/40 mt-1">
                    Virgülle ayırın
                  </p>
                </div>
              </div>
            </Card>

            {/* Yayın Ayarları */}
            <Card className="bg-white/5 backdrop-blur-sm border-white/10 p-6">
              <h3 className="text-white font-semibold mb-4">Yayın Ayarları</h3>
              
              <div className="space-y-3">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="isPinned"
                    checked={formData.isPinned}
                    onChange={handleChange}
                    className="w-4 h-4"
                  />
                  <div className="flex-1">
                    <div className="text-white flex items-center gap-2">
                      <Pin className="h-4 w-4" />
                      Öne Çıkar
                    </div>
                    <p className="text-xs text-white/60">
                      En üstte sabitlenir
                    </p>
                  </div>
                </label>
              </div>
            </Card>

            {/* İşlem Butonları */}
            <Card className="bg-white/5 backdrop-blur-sm border-white/10 p-6">
              <div className="space-y-3">
                <Button
                  type="button"
                  onClick={(e) => handleSubmit(e, true)}
                  disabled={saving}
                  className="w-full bg-green-600 hover:bg-green-700"
                >
                  {saving ? (
                    'Kaydediliyor...'
                  ) : (
                    <>
                      <Eye className="h-4 w-4 mr-2" />
                      Yayınla
                    </>
                  )}
                </Button>

                <Button
                  type="submit"
                  disabled={saving}
                  variant="outline"
                  className="w-full"
                >
                  {saving ? (
                    'Kaydediliyor...'
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Taslak Olarak Kaydet
                    </>
                  )}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  asChild
                  className="w-full"
                >
                  <Link href="/admin/manage/guncellemeler">İptal</Link>
                </Button>
              </div>
            </Card>
          </div>
        </div>
      </form>
    </div>
  );
}
