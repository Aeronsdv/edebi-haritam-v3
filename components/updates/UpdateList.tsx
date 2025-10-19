'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Clock, Eye, Tag, Pin } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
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
  views: number;
  publishedAt: string;
  author: {
    id: string;
    name: string;
    image?: string;
  };
}

interface UpdateListProps {
  selectedDate: string | null;
  limit?: number;
  filterByCurrentMonth?: boolean;
}

const categoryColors: Record<string, string> = {
  FEATURE: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  BUGFIX: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  IMPROVEMENT: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  DESIGN: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  PERFORMANCE: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300',
  SECURITY: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300',
  CONTENT: 'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300',
  OTHER: 'bg-gray-100 text-gray-700 dark:bg-gray-700/30 dark:text-gray-300',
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

export function UpdateList({ selectedDate, limit = 50, filterByCurrentMonth = true }: UpdateListProps) {
  const [updates, setUpdates] = useState<Update[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchUpdates();
  }, [selectedDate, filterByCurrentMonth]);

  const fetchUpdates = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      
      if (selectedDate) {
        params.append('date', selectedDate);
      } else if (filterByCurrentMonth) {
        // Cari ayı filtrele
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        params.append('month', `${year}-${month}`);
      }
      
      params.append('limit', limit.toString());

      const response = await fetch(`/api/updates?${params}`);
      if (!response.ok) throw new Error('Güncellemeler yüklenemedi');
      
      const data = await response.json();
      setUpdates(data.updates || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bir hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: 'short',
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600 dark:text-red-400">{error}</p>
      </div>
    );
  }

  if (updates.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-neutral-500 dark:text-neutral-400">
          {selectedDate
            ? 'Bu tarihte güncelleme bulunmuyor.'
            : 'Henüz güncelleme yayınlanmadı.'}
        </p>
      </div>
    );
  }

  return (
    <ScrollArea >
      <div className="space-y-4">
        {updates.map((update) => (
          <Link
            key={update.id}
            href={`/guncellemeler/${update.slug}`}
            className="block group"
          >
            <Card className="bg-transparent border-transparent rounded-none transition-shadow duration-200 flex items-start justify-start">
              <div className='mr-4 flex-1/12 font-semibold dark:text-neutral-400 text-neutral-500'>
                {formatDate(update.publishedAt)}
              </div>
              <div className="flex items-start gap-3 flex-10/12">
                {/* Öne çıkan işareti */}
                {update.isPinned && (
                  <Pin className="h-5 w-5 text-orange-500 flex-shrink-0 mt-0.5" />
                )}

                <div className="flex-1 min-w-0">

                  {/* Meta bilgiler */}
                  <div className="flex flex-wrap items-center gap-3 mb-3">
                    {/* Kategori */}
                    <Badge className={cn('text-xs rounded-md py-1 px-2', categoryColors[update.category] || categoryColors.OTHER)}>
                      {categoryLabels[update.category] || update.category}
                    </Badge>

                    {/* Versiyon */}
                    {update.version && (
                    <div className="flex py-1 px-2 border-2 rounded-md dark:border-white/5 border-black/5 items-center gap-1 text-xs text-neutral-500 dark:text-neutral-400">
                        {update.version}
                      </div>
                    )}

                    {/* Görüntülenme */}
                    <div className="flex items-center gap-1 text-xs text-neutral-500 dark:text-neutral-400">
                      <Eye className="h-3 w-3" />
                      {update.views}
                    </div>

                    {/* Etiketler */}
                    {update.tags && (
                      <div className="flex items-center gap-1 text-xs text-neutral-500 dark:text-neutral-400">
                        <Tag className="h-3 w-3" />
                        {update.tags.split(',').slice(0, 2).join(', ')}
                      </div>
                    )}
                  </div>

                  {/* Başlık */}
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white 0 transition-colors line-clamp-2">
                    {update.title}
                  </h3>
                  
                  {/* Özet */}
                  {update.excerpt && (
                    <p className="text-sm text-gray-600 dark:text-neutral-400 mt-1 line-clamp-2">
                      {update.excerpt}
                    </p>
                  )}
                </div>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </ScrollArea>
  );
}
