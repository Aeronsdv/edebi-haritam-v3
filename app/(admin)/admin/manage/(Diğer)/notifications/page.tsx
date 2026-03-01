'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Search,
  X,
  RefreshCw,
  Loader2,
  SlidersHorizontal,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Bell,
  Send,
  Trash2,
  AlertCircle,
  ArrowUpDown,
  History,
  Users,
  ExternalLink,
} from 'lucide-react';
import BackButton from '@/components/BackButton';
import { useToast } from '@/components/ui/use-toast';

interface NotificationGroup {
  id: string;
  title: string;
  message: string;
  url: string | null;
  createdAt: string;
  recipientCount: number;
  recipients: string[];
}

interface FilterState {
  search: string;
}

const ITEMS_PER_PAGE = 20;

export default function AdminNotificationsPage() {
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<NotificationGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Send Form State
  const [isSendOpen, setIsSendOpen] = useState(false);
  const [sendTitle, setSendTitle] = useState('');
  const [sendMessage, setSendMessage] = useState('');
  const [sendUrl, setSendUrl] = useState('');
  const [sending, setSending] = useState(false);

  // Delete State
  const [deleteTarget, setDeleteTarget] = useState<NotificationGroup | null>(null);
  const [isDeleteLoading, setIsDeleteLoading] = useState(false);

  const [filters, setFilters] = useState<FilterState>({
    search: '',
  });

  const [tempSearch, setTempSearch] = useState('');

  const fetchNotifications = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const params = new URLSearchParams();
      params.set('page', page.toString());
      params.set('limit', ITEMS_PER_PAGE.toString());
      if (filters.search) params.set('search', filters.search);

      const response = await fetch(`/api/admin/notifications?${params.toString()}`);
      if (response.ok) {
        const data = await response.json();
        setNotifications(data.notifications || []);
        setTotalCount(data.pagination?.total || 0);
      }
    } catch (error) {
      console.error('Bildirimler alınamadı:', error);
      toast({
        title: 'Hata',
        description: 'Bildirimler yüklenirken bir hata oluştu.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, filters, toast]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: tempSearch }));
      setPage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [tempSearch]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);

    try {
      const response = await fetch('/api/admin/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: sendTitle,
          message: sendMessage,
          url: sendUrl || undefined,
        }),
      });

      if (!response.ok) throw new Error('Failed to send');

      toast({
        title: 'Başarılı',
        description: 'Bildirim tüm kullanıcılara gönderildi.',
      });

      // Reset
      setSendTitle('');
      setSendMessage('');
      setSendUrl('');
      setIsSendOpen(false);
      fetchNotifications(true);
    } catch (error) {
      toast({
        title: 'Hata',
        description: 'Bildirim gönderilirken bir hata oluştu.',
        variant: 'destructive',
      });
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleteLoading(true);

    try {
      const response = await fetch('/api/admin/notifications', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: deleteTarget.id }),
      });

      if (!response.ok) throw new Error('Delete failed');

      toast({
        title: 'Silindi',
        description: 'Bildirim grubu başarıyla silindi.',
      });
      setDeleteTarget(null);
      fetchNotifications(true);
    } catch (error) {
      toast({
        title: 'Hata',
        description: 'Silme işlemi sırasında bir hata oluştu.',
        variant: 'destructive',
      });
    } finally {
      setIsDeleteLoading(false);
    }
  };

  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

  return (
    <div className="space-y-6 container mx-auto py-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BackButton />
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2 dark:text-white text-neutral-900">
              Bildirim Yönetimi
            </h1>
            <p className="dark:text-neutral-400 text-neutral-500 mt-1 text-sm">
              Toplu bildirimler gönderin ve geçmişi yönetin
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="default"
            size="sm"
            onClick={() => fetchNotifications(true)}
            disabled={refreshing}
            className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Yenile
          </Button>

          <Dialog open={isSendOpen} onOpenChange={setIsSendOpen}>
            <DialogTrigger asChild>
              <Button
                size="sm"
                className="bg-blue-600 hover:bg-blue-700 text-white hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl"
              >
                <Send className="w-4 h-4 mr-2" />
                Yeni Bildirim
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px] dark:bg-neutral-900 bg-white border-2 dark:border-white/10 border-black/10 rounded-3xl">
              <DialogHeader>
                <DialogTitle className="dark:text-white text-neutral-900">Toplu Bildirim Gönder</DialogTitle>
                <DialogDescription className="dark:text-neutral-400 text-neutral-500">
                  Bu bildirim kayıtlı tüm kullanıcılara anında iletilecektir.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSend} className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="title" className="dark:text-neutral-300 text-neutral-700">Başlık</Label>
                  <Input
                    id="title"
                    value={sendTitle}
                    onChange={(e) => setSendTitle(e.target.value)}
                    placeholder="Örn: Yeni yazarlar eklendi!"
                    required
                    className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/10 border-black/10 rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="message" className="dark:text-neutral-300 text-neutral-700">Mesaj</Label>
                  <Textarea
                    id="message"
                    value={sendMessage}
                    onChange={(e) => setSendMessage(e.target.value)}
                    placeholder="Bildirim içeriği..."
                    required
                    className="h-24 dark:bg-white/5 bg-black/5 border-2 dark:border-white/10 border-black/10 rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="url" className="dark:text-neutral-300 text-neutral-700">Link (İsteğe Bağlı)</Label>
                  <Input
                    id="url"
                    type="url"
                    value={sendUrl}
                    onChange={(e) => setSendUrl(e.target.value)}
                    placeholder="https://..."
                    className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/10 border-black/10 rounded-xl"
                  />
                </div>
                <DialogFooter className="pt-4">
                  <Button
                    type="submit"
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-6 text-lg font-semibold"
                    disabled={sending}
                  >
                    {sending ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                        Gönderiliyor...
                      </>
                    ) : (
                      <>
                        <Send className="w-5 h-5 mr-2" />
                        Şimdi Gönder
                      </>
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-blue-500/20 dark:via-indigo-500/10 dark:to-transparent from-blue-200 to-indigo-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <History className="w-6 h-6 dark:text-blue-200 text-blue-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Toplam Gönderim</div>
              <div className="text-2xl font-semibold dark:text-white">{totalCount} Grup</div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-violet-500/20 dark:via-purple-500/10 dark:to-transparent from-violet-200 to-purple-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-violet-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Users className="w-6 h-6 dark:text-violet-200 text-violet-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Ulaşılan Kullanıcı</div>
              <div className="text-2xl font-semibold dark:text-white">
                {notifications.reduce((sum, n) => sum + n.recipientCount, 0)}
              </div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-amber-500/20 dark:via-orange-500/10 dark:to-transparent from-amber-200 to-orange-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Bell className="w-6 h-6 dark:text-amber-200 text-amber-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Aktif Bildirimler</div>
              <div className="text-2xl font-semibold dark:text-white">{notifications.length}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500" />
          <Input
            placeholder="Başlık veya mesajlarda ara..."
            value={tempSearch}
            onChange={(e) => setTempSearch(e.target.value)}
            className="pl-10 dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400 rounded-xl"
          />
          {tempSearch && (
            <button
              className="absolute right-2 top-1/2 -translate-y-1/2 dark:text-neutral-400 text-neutral-500 dark:hover:text-white hover:text-neutral-900 transition-colors"
              onClick={() => setTempSearch('')}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* List */}
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin dark:text-blue-400 text-blue-600" />
            </div>
            <p className="dark:text-neutral-400 text-neutral-500 text-sm">Bildirimler yükleniyor...</p>
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
              <AlertCircle className="w-8 h-8 dark:text-neutral-500 text-neutral-400" />
            </div>
            <div className="text-center">
              <p className="dark:text-neutral-300 text-neutral-600 text-lg font-medium">
                Bildirim bulunamadı
              </p>
              <p className="dark:text-neutral-500 text-neutral-400 text-sm mt-1">
                Henüz hiç bildirim göndermemiş olabilirsiniz
              </p>
            </div>
          </div>
        ) : (
          <ScrollArea className="h-[600px]">
            <div className="p-2 space-y-1">
              {notifications.map((notif) => (
                <div
                  key={notif.id}
                  className="flex items-center gap-4 p-4 rounded-2xl transition-all dark:hover:bg-white/5 hover:bg-black/5 group"
                >
                  <div className="flex-shrink-0 w-12 h-12 rounded-2xl dark:bg-white/5 bg-black/5 flex items-center justify-center">
                    <Bell className="w-6 h-6 dark:text-neutral-400 text-neutral-500" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold dark:text-white text-neutral-900 text-lg">
                        {notif.title}
                      </span>
                      <Badge className="bg-blue-500/10 text-blue-500 border-0">
                        {notif.recipientCount} Alıcı
                      </Badge>
                    </div>
                    <p className="text-sm dark:text-neutral-400 text-neutral-600 line-clamp-2 mt-1">
                      {notif.message}
                    </p>
                    <div className="flex items-center gap-3 mt-2">
                      <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                        <History className="w-3 h-3" />
                        {new Date(notif.createdAt).toLocaleString('tr-TR')}
                      </span>
                      {notif.url && (
                        <a
                          href={notif.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-blue-500 hover:underline flex items-center gap-1"
                        >
                          <ExternalLink className="w-3 h-3" />
                          Linke Git
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 px-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleteTarget(notif)}
                      className="rounded-xl dark:bg-red-500/10 bg-red-50 dark:text-red-400 text-red-600 dark:hover:bg-red-500/20 hover:bg-red-100 opacity-0 group-hover:opacity-100 transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="border-t dark:border-white/5 border-black/5 p-4">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="dark:text-neutral-400 text-neutral-500 text-sm">
                <span className="dark:text-white font-medium">{((page - 1) * ITEMS_PER_PAGE) + 1}</span>
                {' - '}
                <span className="dark:text-white font-medium">{Math.min(page * ITEMS_PER_PAGE, totalCount)}</span>
                {' / '}
                <span className="dark:text-white">{totalCount}</span>
                {' grup'}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => setPage(1)}
                  disabled={page === 1}
                  className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 transition-all disabled:opacity-30 w-9 h-9 p-0 rounded-xl"
                >
                  <ChevronsLeft className="w-4 h-4" />
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 transition-all disabled:opacity-30 w-9 h-9 p-0 rounded-xl"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <div className="flex items-center gap-1">
                  <span className="px-3 py-1 bg-blue-600 text-white rounded-xl text-sm font-medium">
                    {page} / {totalPages}
                  </span>
                </div>
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 transition-all disabled:opacity-30 w-9 h-9 p-0 rounded-xl"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => setPage(totalPages)}
                  disabled={page === totalPages}
                  className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 transition-all disabled:opacity-30 w-9 h-9 p-0 rounded-xl"
                >
                  <ChevronsRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-[400px] dark:bg-neutral-900 bg-white border-2 dark:border-white/10 border-black/10 rounded-3xl">
          <DialogHeader>
            <DialogTitle className="dark:text-white text-neutral-900">Bildirimi Sil</DialogTitle>
            <DialogDescription className="dark:text-neutral-400 text-neutral-500">
              Bu işlemi geri alamazsınız. Bu bildirim tüm alıcılardan (<b>{deleteTarget?.recipientCount} kişi</b>) silinecektir.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex gap-2 pt-4">
            <Button
              variant="ghost"
              onClick={() => setDeleteTarget(null)}
              className="flex-1 rounded-xl dark:text-white"
            >
              Vazgeç
            </Button>
            <Button
              onClick={handleDelete}
              disabled={isDeleteLoading}
              className="flex-1 bg-red-600 hover:bg-red-700 text-white rounded-xl"
            >
              {isDeleteLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Evet, Sil'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
