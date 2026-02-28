'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  Sparkles,
  Bug,
  Zap,
  Palette,
  Gauge,
  Shield,
  FileText,
  MoreHorizontal,
  Tag,
  Pin,
  Calendar,
  Loader2,
  AlertCircle,
  X,
  Eye,
  Save,
  Trash2,
  ChevronDown,
  ExternalLink,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import BackButton from '@/components/BackButton';
import { useToast } from '@/components/ui/use-toast';
import '@uiw/react-md-editor/markdown-editor.css';
import '@uiw/react-markdown-preview/markdown.css';

const MDEditor = dynamic(
  () => import('@uiw/react-md-editor').then((mod) => mod.default),
  { ssr: false }
);

interface CategoryOption {
  value: string;
  label: string;
  icon: React.ReactNode;
  color: string;
  darkColor: string;
}

const categories: CategoryOption[] = [
  { value: 'FEATURE', label: 'Yeni Özellik', icon: <Sparkles className="w-3.5 h-3.5" />, color: 'bg-emerald-100 text-emerald-700', darkColor: 'dark:bg-emerald-500/15 dark:text-emerald-400' },
  { value: 'BUGFIX', label: 'Hata Düzeltme', icon: <Bug className="w-3.5 h-3.5" />, color: 'bg-red-100 text-red-700', darkColor: 'dark:bg-red-500/15 dark:text-red-400' },
  { value: 'IMPROVEMENT', label: 'İyileştirme', icon: <Zap className="w-3.5 h-3.5" />, color: 'bg-blue-100 text-blue-700', darkColor: 'dark:bg-blue-500/15 dark:text-blue-400' },
  { value: 'DESIGN', label: 'Tasarım', icon: <Palette className="w-3.5 h-3.5" />, color: 'bg-purple-100 text-purple-700', darkColor: 'dark:bg-purple-500/15 dark:text-purple-400' },
  { value: 'PERFORMANCE', label: 'Performans', icon: <Gauge className="w-3.5 h-3.5" />, color: 'bg-amber-100 text-amber-700', darkColor: 'dark:bg-amber-500/15 dark:text-amber-400' },
  { value: 'SECURITY', label: 'Güvenlik', icon: <Shield className="w-3.5 h-3.5" />, color: 'bg-orange-100 text-orange-700', darkColor: 'dark:bg-orange-500/15 dark:text-orange-400' },
  { value: 'CONTENT', label: 'İçerik', icon: <FileText className="w-3.5 h-3.5" />, color: 'bg-pink-100 text-pink-700', darkColor: 'dark:bg-pink-500/15 dark:text-pink-400' },
  { value: 'OTHER', label: 'Diğer', icon: <MoreHorizontal className="w-3.5 h-3.5" />, color: 'bg-neutral-100 text-neutral-700', darkColor: 'dark:bg-neutral-500/15 dark:text-neutral-400' },
];

interface Update {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  category: string;
  version?: string;
  tags?: string;
  isPublished: boolean;
  isPinned: boolean;
  views: number;
  createdAt: string;
  publishedAt: string | null;
}

export default function GuncellemeEditPage() {
  const router = useRouter();
  const params = useParams();
  const slug = params?.slug as string;
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [originalData, setOriginalData] = useState<Update | null>(null);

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

  useEffect(() => {
    if (error && errorRef.current) {
      errorRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [error]);

  useEffect(() => {
    if (slug) {
      fetchUpdate();
    }
  }, [slug]);

  const fetchUpdate = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/updates/${slug}`);
      if (!response.ok) throw new Error('Güncelleme bulunamadı');

      const data = await response.json();
      const update: Update = data.update;
      setOriginalData(update);

      setFormData({
        title: update.title,
        content: update.content,
        excerpt: update.excerpt || '',
        category: update.category,
        version: update.version || '',
        tags: update.tags || '',
        isPublished: update.isPublished,
        isPinned: update.isPinned,
      });
    } catch (err) {
      console.error('Güncelleme yüklenemedi:', err);
      toast({
        title: 'Hata',
        description: 'Güncelleme yüklenirken bir hata oluştu.',
        variant: 'destructive',
      });
      router.push('/admin/manage/updates');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const response = await fetch(`/api/updates/${slug}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Güncelleme kaydedilemedi');
      }

      toast({
        title: 'Güncelleme kaydedildi!',
        description: `"${formData.title}" başarıyla güncellendi.`,
      });
      router.push('/admin/manage/updates');
      router.refresh();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Bir hata oluştu. Lütfen tekrar deneyin.';
      setError(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Bu güncellemeyi silmek istediğinizden emin misiniz?')) return;

    setDeleting(true);
    try {
      const response = await fetch(`/api/updates/${slug}`, {
        method: 'DELETE',
      });

      if (!response.ok) throw new Error('Güncelleme silinemedi');

      toast({
        title: 'Güncelleme silindi',
        description: `"${formData.title}" başarıyla silindi.`,
      });
      router.push('/admin/manage/updates');
      router.refresh();
    } catch (err) {
      console.error('Silme hatası:', err);
      toast({
        title: 'Silme hatası',
        description: 'Güncelleme silinirken bir hata oluştu.',
        variant: 'destructive',
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const selectedCategory = categories.find(c => c.value === formData.category) || categories[0];
  const tagCount = formData.tags ? formData.tags.split(',').filter(t => t.trim()).length : 0;
  const filledFields = [formData.title, formData.content, formData.category, formData.excerpt].filter(Boolean).length;

  const formatDate = (dateString: string | null) => {
    if (!dateString) return '—';
    return new Date(dateString).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-3">
        <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin dark:text-blue-400 text-blue-600" />
        </div>
        <p className="dark:text-neutral-400 text-neutral-500 text-sm">Güncelleme yükleniyor...</p>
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
              Güncelleme Düzenle
            </h1>
            <p className="dark:text-neutral-400 text-neutral-500 mt-1 text-sm">
              Mevcut güncellemeyi düzenleyin
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="default"
            size="sm"
            asChild
            className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl"
          >
            <Link href={`/guncellemeler/${slug}`} target="_blank">
              <ExternalLink className="w-4 h-4 mr-2" />
              Önizle
            </Link>
          </Button>
          <Button
            variant="default"
            size="sm"
            onClick={handleDelete}
            disabled={deleting}
            className="dark:bg-red-500/20 border-2 dark:hover:bg-red-500/20 bg-red-200 dark:border-red-500/20 border-red-300 dark:text-red-400 text-red-700 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            {deleting ? 'Siliniyor...' : 'Sil'}
          </Button>
        </div>
      </div>

      {/* Progress Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-blue-500/20 dark:via-indigo-500/10 dark:to-transparent from-blue-200 to-indigo-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Sparkles className="w-6 h-6 dark:text-blue-200 text-blue-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Tamamlanan</div>
              <div className="text-2xl font-semibold dark:text-white">{filledFields}/4</div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-green-500/20 dark:via-emerald-500/10 dark:to-transparent from-green-200 to-emerald-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-green-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Eye className="w-6 h-6 dark:text-green-200 text-green-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Görüntülenme</div>
              <div className="text-2xl font-semibold dark:text-white">{originalData?.views ?? 0}</div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-amber-500/20 dark:via-orange-500/10 dark:to-transparent from-amber-200 to-orange-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Calendar className="w-6 h-6 dark:text-amber-200 text-amber-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Oluşturulma</div>
              <div className="text-sm font-semibold dark:text-white">{formatDate(originalData?.createdAt ?? null)}</div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-violet-500/20 dark:via-purple-500/10 dark:to-transparent from-violet-200 to-purple-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-violet-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              {selectedCategory.icon}
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Kategori</div>
              <div className="text-lg font-semibold dark:text-white">{selectedCategory.label}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div ref={errorRef} className="flex items-center gap-3 p-4 rounded-2xl border-2 dark:bg-red-500/10 bg-red-50 dark:border-red-500/20 border-red-200">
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
              <Calendar className="w-4 h-4 dark:text-blue-300 text-blue-600" />
            </div>
            <h2 className="text-lg font-semibold dark:text-white text-neutral-900">Temel Bilgiler</h2>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                <FileText className="w-3.5 h-3.5" />
                Başlık *
              </Label>
              <Input
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="Güncelleme başlığı"
                required
                className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400 rounded-xl"
              />
            </div>

            <div className="space-y-2">
              <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                <FileText className="w-3.5 h-3.5" />
                Kısa Açıklama
              </Label>
              <Textarea
                name="excerpt"
                value={formData.excerpt}
                onChange={handleChange}
                placeholder="Güncelleme hakkında kısa bir açıklama (opsiyonel)"
                rows={2}
                className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400 rounded-xl resize-none"
              />
              <p className="text-xs dark:text-neutral-500 text-neutral-400">
                Liste görünümünde ve önizlemede gösterilir
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                  <Tag className="w-3.5 h-3.5" />
                  Versiyon
                </Label>
                <Input
                  name="version"
                  value={formData.version}
                  onChange={handleChange}
                  placeholder="ör: v1.2.0"
                  className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400 rounded-xl"
                />
              </div>

              <div className="space-y-2">
                <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                  <Tag className="w-3.5 h-3.5" />
                  Etiketler
                </Label>
                <Input
                  name="tags"
                  value={formData.tags}
                  onChange={handleChange}
                  placeholder="etiket1, etiket2, etiket3"
                  className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400 rounded-xl"
                />
              </div>
            </div>

            {tagCount > 0 && (
              <div className="flex flex-wrap gap-2">
                {formData.tags.split(',').filter(t => t.trim()).map((tag, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium dark:bg-green-500/15 bg-green-100 dark:text-green-400 text-green-700"
                  >
                    <Tag className="w-3 h-3" />
                    {tag.trim()}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Section 2: Kategori */}
        <div className="relative z-10 dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-8 h-8 rounded-lg bg-green-500/20 flex items-center justify-center">
              {selectedCategory.icon}
            </div>
            <h2 className="text-lg font-semibold dark:text-white text-neutral-900">Kategori</h2>
          </div>

          <div className="space-y-2">
            <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
              Kategori Seçin *
            </Label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowCategoryDropdown(!showCategoryDropdown)}
                className="w-full h-11 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 px-4 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none flex items-center gap-3"
              >
                <div className={`w-7 h-7 rounded-full ${selectedCategory.color} ${selectedCategory.darkColor} flex items-center justify-center flex-shrink-0`}>
                  {selectedCategory.icon}
                </div>
                <span>{selectedCategory.label}</span>
                <ChevronDown className="w-4 h-4 ml-auto dark:text-neutral-400 text-neutral-500" />
              </button>
              {showCategoryDropdown && (
                <>
                  <div className="fixed inset-0 z-[9998]" onClick={() => setShowCategoryDropdown(false)} />
                  <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto max-h-72">
                    {categories.map((cat) => (
                      <button
                        key={cat.value}
                        type="button"
                        onClick={() => {
                          setFormData(prev => ({ ...prev, category: cat.value }));
                          setShowCategoryDropdown(false);
                        }}
                        className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${formData.category === cat.value ? 'dark:bg-white/10 bg-black/10' : ''
                          }`}
                      >
                        <div className={`w-7 h-7 rounded-full ${cat.color} ${cat.darkColor} flex items-center justify-center flex-shrink-0`}>
                          {cat.icon}
                        </div>
                        <span className="dark:text-white text-neutral-900">{cat.label}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Section 3: İçerik */}
        <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center">
              <FileText className="w-4 h-4 dark:text-amber-300 text-amber-600" />
            </div>
            <h2 className="text-lg font-semibold dark:text-white text-neutral-900">İçerik</h2>
            {formData.content.length > 0 && (
              <span className="ml-2 h-5 px-2 text-xs rounded-full dark:bg-amber-500/20 bg-amber-100 dark:text-amber-400 text-amber-600 flex items-center justify-center">
                {formData.content.length} karakter
              </span>
            )}
          </div>

          <div data-color-mode="auto">
            <MDEditor
              value={formData.content}
              onChange={(value) => setFormData(prev => ({ ...prev, content: value || '' }))}
              height={500}
              preview="live"
              hideToolbar={false}
              enableScroll={true}
              textareaProps={{
                placeholder: 'Güncelleme içeriğini markdown formatında yazın...',
              }}
            />
          </div>
        </div>

        {/* Section 4: Yayın Ayarları & Kaydet */}
        <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-8 h-8 rounded-lg bg-violet-500/20 flex items-center justify-center">
              <Eye className="w-4 h-4 dark:text-violet-300 text-violet-600" />
            </div>
            <h2 className="text-lg font-semibold dark:text-white text-neutral-900">Yayın Ayarları</h2>
          </div>

          <div className="space-y-5">
            {/* Publish Toggle */}
            <div className="flex items-center gap-4 p-4 rounded-2xl dark:bg-white/5 bg-black/5">
              <button
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, isPublished: !prev.isPublished }))}
                className={`relative w-12 h-7 rounded-full transition-all duration-200 ${formData.isPublished
                    ? 'bg-green-500'
                    : 'dark:bg-white/10 bg-black/10'
                  }`}
              >
                <div
                  className={`absolute top-1 w-5 h-5 bg-white rounded-full shadow-sm transition-all duration-200 ${formData.isPublished ? 'left-6' : 'left-1'
                    }`}
                />
              </button>
              <div>
                <p className="text-sm font-medium dark:text-white text-neutral-900">
                  {formData.isPublished ? 'Yayında' : 'Taslak'}
                </p>
                <p className="text-xs dark:text-neutral-400 text-neutral-500">
                  {formData.isPublished
                    ? 'Güncelleme herkese açık'
                    : 'Güncelleme taslak olarak kaydedilecek'}
                </p>
              </div>
            </div>

            {/* Pin Toggle */}
            <div className="flex items-center gap-4 p-4 rounded-2xl dark:bg-white/5 bg-black/5">
              <button
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, isPinned: !prev.isPinned }))}
                className={`relative w-12 h-7 rounded-full transition-all duration-200 ${formData.isPinned
                    ? 'bg-violet-500'
                    : 'dark:bg-white/10 bg-black/10'
                  }`}
              >
                <div
                  className={`absolute top-1 w-5 h-5 bg-white rounded-full shadow-sm transition-all duration-200 ${formData.isPinned ? 'left-6' : 'left-1'
                    }`}
                />
              </button>
              <div>
                <p className="text-sm font-medium dark:text-white text-neutral-900 flex items-center gap-2">
                  <Pin className="w-3.5 h-3.5" />
                  {formData.isPinned ? 'Öne Çıkarılmış' : 'Öne Çıkar'}
                </p>
                <p className="text-xs dark:text-neutral-400 text-neutral-500">
                  {formData.isPinned
                    ? 'Güncelleme listesinin en üstünde sabitlenecek'
                    : 'Güncelleme normal sırada gösterilecek'}
                </p>
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button
                type="submit"
                disabled={saving}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold hover:scale-[1.02] active:scale-[0.98] active:rounded-3xl transition-all rounded-xl px-8 py-3 text-base"
              >
                {saving ? (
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
