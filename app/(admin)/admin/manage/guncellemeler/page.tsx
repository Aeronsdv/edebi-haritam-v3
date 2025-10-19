'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Eye, 
  Pin, 
  Calendar,
  Tag,
  Search,
  Filter,
  CheckCircle2,
  XCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface Update {
  id: string;
  title: string;
  slug: string;
  excerpt?: string;
  category: string;
  version?: string;
  tags?: string;
  isPinned: boolean;
  isPublished: boolean;
  views: number;
  publishedAt: string | null;
  createdAt: string;
  author: {
    id: string;
    name: string;
    image?: string;
  };
}

const categoryColors: Record<string, string> = {
  FEATURE: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  BUGFIX: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
  IMPROVEMENT: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  DESIGN: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
  PERFORMANCE: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
  SECURITY: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
  CONTENT: 'bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200',
  OTHER: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200',
};

const categoryLabels: Record<string, string> = {
  FEATURE: 'Yeni Özellik',
  BUGFIX: 'Hata Düzeltme',
  IMPROVEMENT: 'İyileştirme',
  DESIGN: 'Tasarım',
  PERFORMANCE: 'Performans',
  SECURITY: 'Güvenlik',
  CONTENT: 'İçerik',
  OTHER: 'Diğer',
};

export default function GuncellemeleriYonetPage() {
  const [updates, setUpdates] = useState<Update[]>([]);
  const [filteredUpdates, setFilteredUpdates] = useState<Update[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  useEffect(() => {
    fetchUpdates();
  }, []);

  useEffect(() => {
    filterUpdates();
  }, [searchTerm, filterCategory, filterStatus, updates]);

  const fetchUpdates = async () => {
    setLoading(true);
    try {
      // Admin için tüm güncellemeleri getir (yayınlanmamış olanlar dahil)
      const response = await fetch('/api/updates?limit=1000&includeUnpublished=true');
      const data = await response.json();
      setUpdates(data.updates || []);
    } catch (error) {
      console.error('Güncellemeler yüklenemedi:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterUpdates = () => {
    let filtered = [...updates];

    // Arama filtresi
    if (searchTerm) {
      filtered = filtered.filter(update =>
        update.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        update.excerpt?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Kategori filtresi
    if (filterCategory !== 'all') {
      filtered = filtered.filter(update => update.category === filterCategory);
    }

    // Durum filtresi
    if (filterStatus === 'published') {
      filtered = filtered.filter(update => update.isPublished);
    } else if (filterStatus === 'draft') {
      filtered = filtered.filter(update => !update.isPublished);
    } else if (filterStatus === 'pinned') {
      filtered = filtered.filter(update => update.isPinned);
    }

    setFilteredUpdates(filtered);
  };

  const handleDelete = async (slug: string) => {
    if (!confirm('Bu güncellemeyi silmek istediğinizden emin misiniz?')) {
      return;
    }

    try {
      const response = await fetch(`/api/updates/${slug}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        setUpdates(updates.filter(u => u.slug !== slug));
        alert('Güncelleme başarıyla silindi');
      } else {
        alert('Güncelleme silinemedi');
      }
    } catch (error) {
      console.error('Silme hatası:', error);
      alert('Bir hata oluştu');
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Yayınlanmamış';
    return new Date(dateString).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">
            Güncellemeleri Yönet
          </h1>
          <p className="text-white/60">
            Site güncellemelerini oluşturun, düzenleyin ve yönetin
          </p>
        </div>
        <Button asChild className="bg-green-600 hover:bg-green-700">
          <Link href="/admin/add/guncellemeler">
            <Plus className="h-4 w-4 mr-2" />
            Yeni Güncelleme
          </Link>
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-white/5 backdrop-blur-sm border-white/10 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/60 text-sm">Toplam</p>
              <p className="text-2xl font-bold text-white">{updates.length}</p>
            </div>
            <Calendar className="h-8 w-8 text-blue-400" />
          </div>
        </Card>

        <Card className="bg-white/5 backdrop-blur-sm border-white/10 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/60 text-sm">Yayınlanan</p>
              <p className="text-2xl font-bold text-white">
                {updates.filter(u => u.isPublished).length}
              </p>
            </div>
            <CheckCircle2 className="h-8 w-8 text-green-400" />
          </div>
        </Card>

        <Card className="bg-white/5 backdrop-blur-sm border-white/10 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/60 text-sm">Taslak</p>
              <p className="text-2xl font-bold text-white">
                {updates.filter(u => !u.isPublished).length}
              </p>
            </div>
            <XCircle className="h-8 w-8 text-orange-400" />
          </div>
        </Card>

        <Card className="bg-white/5 backdrop-blur-sm border-white/10 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/60 text-sm">Öne Çıkan</p>
              <p className="text-2xl font-bold text-white">
                {updates.filter(u => u.isPinned).length}
              </p>
            </div>
            <Pin className="h-8 w-8 text-purple-400" />
          </div>
        </Card>
      </div>

      {/* Filters */}
      <Card className="bg-white/5 backdrop-blur-sm border-white/10 p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-white/40" />
            <Input
              type="text"
              placeholder="Güncelleme ara..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-white/5 border-white/10 text-white"
            />
          </div>

          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="px-3 py-2 bg-white/5 border border-white/10 rounded-md text-white"
          >
            <option value="all">Tüm Kategoriler</option>
            {Object.entries(categoryLabels).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 bg-white/5 border border-white/10 rounded-md text-white"
          >
            <option value="all">Tüm Durumlar</option>
            <option value="published">Yayınlanan</option>
            <option value="draft">Taslak</option>
            <option value="pinned">Öne Çıkan</option>
          </select>
        </div>
      </Card>

      {/* Updates Table */}
      <Card className="bg-white/5 backdrop-blur-sm border-white/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/10">
                <th className="text-left p-4 text-white/60 font-medium">Başlık</th>
                <th className="text-left p-4 text-white/60 font-medium">Kategori</th>
                <th className="text-left p-4 text-white/60 font-medium">Durum</th>
                <th className="text-left p-4 text-white/60 font-medium">Görüntülenme</th>
                <th className="text-left p-4 text-white/60 font-medium">Tarih</th>
                <th className="text-right p-4 text-white/60 font-medium">İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {filteredUpdates.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center p-8 text-white/40">
                    {searchTerm || filterCategory !== 'all' || filterStatus !== 'all'
                      ? 'Filtreye uygun güncelleme bulunamadı'
                      : 'Henüz güncelleme eklenmemiş'}
                  </td>
                </tr>
              ) : (
                filteredUpdates.map((update) => (
                  <tr key={update.id} className="border-b border-white/5 hover:bg-white/5">
                    <td className="p-4">
                      <div className="flex items-start gap-3">
                        {update.isPinned && (
                          <Pin className="h-4 w-4 text-orange-400 flex-shrink-0 mt-1" />
                        )}
                        <div>
                          <div className="text-white font-medium">{update.title}</div>
                          {update.version && (
                            <span className="text-xs text-white/40 font-mono">
                              {update.version}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <Badge className={cn('text-xs', categoryColors[update.category])}>
                        {categoryLabels[update.category]}
                      </Badge>
                    </td>
                    <td className="p-4">
                      {update.isPublished ? (
                        <span className="inline-flex items-center gap-1 text-green-400 text-sm">
                          <CheckCircle2 className="h-4 w-4" />
                          Yayında
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-orange-400 text-sm">
                          <XCircle className="h-4 w-4" />
                          Taslak
                        </span>
                      )}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-1 text-white/60">
                        <Eye className="h-4 w-4" />
                        {update.views}
                      </div>
                    </td>
                    <td className="p-4 text-white/60 text-sm">
                      {formatDate(update.publishedAt)}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          asChild
                          className="text-blue-400 hover:text-blue-300"
                        >
                          <Link href={`/admin/edit/guncellemeler/${update.slug}`}>
                            <Edit className="h-4 w-4" />
                          </Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(update.slug)}
                          className="text-red-400 hover:text-red-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
