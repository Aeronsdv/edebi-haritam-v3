'use client';

import { islandConfirm } from "@/lib/island";
import { useState, useEffect, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import AdminPagination from '@/components/admin/AdminPagination';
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
import { usePersistedState, useSkipFirstEffect } from '@/hooks/useAdminPersistedState';
import * as kit from '@/components/admin/list-kit';
import { Send as SendIcon, Bell as BellIcon, Trash2 as TrashIcon } from 'lucide-react';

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

const DEFAULT_NOTIFICATION_FILTERS: FilterState = {
  search: '',
};

const ITEMS_PER_PAGE = 20;

export default function AdminNotificationsPage() {
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<NotificationGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage, resetPage] = usePersistedState<number>('admin_manage_notifications_page', 1);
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

  const [filters, setFilters, resetPersistedFilters] = usePersistedState<FilterState>(
    'admin_manage_notifications_filters',
    DEFAULT_NOTIFICATION_FILTERS
  );

  const [tempSearch, setTempSearch] = useState(filters.search);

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
  useSkipFirstEffect(() => {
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

  const handleDeleteWithConfirm = async (n: NotificationGroup) => {
    if (!(await islandConfirm(`"${n.title}" bildirimi ${n.recipientCount} kullanıcının kutusundan geri çekilsin mi?`))) return;
    setDeleteTarget(n);
  };
  useEffect(() => {
    if (deleteTarget) handleDelete();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deleteTarget]);

  return (
    <div>
      <kit.ListHeader title="Bildirimler" description="Tüm kullanıcılara toplu bildirim gönderin; gönderilenleri geri çekin." count={totalCount} onRefresh={() => fetchNotifications(true)} refreshing={refreshing}>
        <button onClick={() => setIsSendOpen(true)} className={kit.btn.primary}>
          <SendIcon className="size-4" /> Yeni bildirim
        </button>
      </kit.ListHeader>

      <kit.Toolbar>
        <kit.SearchField value={tempSearch} onChange={setTempSearch} placeholder="Başlık veya mesaj ara…" />
      </kit.Toolbar>

      <kit.ListPanel footer={<AdminPagination page={page} setPage={setPage} totalCount={totalCount} itemsPerPage={ITEMS_PER_PAGE} unitName="bildirim" />}>
        {loading ? (
          <kit.LoadingState text="Bildirimler yükleniyor…" />
        ) : notifications.length === 0 ? (
          <kit.EmptyState
            icon={BellIcon}
            title="Gönderilmiş bildirim yok"
            text="Duyuru, bakım bilgisi veya yeni özellikleri tüm kullanıcılara bildirin."
            action={<button onClick={() => setIsSendOpen(true)} className={kit.btn.primary}><SendIcon className="size-4" /> Bildirim gönder</button>}
          />
        ) : (
          notifications.map((n) => (
            <kit.ListRow
              key={n.id}
              leading={
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-600/10 text-blue-600 dark:bg-blue-400/15 dark:text-blue-300">
                  <BellIcon className="size-[18px]" />
                </span>
              }
              title={n.title}
              meta={
                <>
                  <span className="max-w-[420px] truncate">{n.message}</span>
                  <span>{new Date(n.createdAt).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                  <span title={n.recipients.join(', ')}>{n.recipientCount.toLocaleString('tr-TR')} alıcı</span>
                  {n.url && <span className="font-mono text-[11.5px]">{n.url}</span>}
                </>
              }
              actions={
                <button onClick={() => handleDeleteWithConfirm(n)} disabled={isDeleteLoading} className={kit.btn.ghost}>
                  <TrashIcon className="size-3.5" /> Geri çek
                </button>
              }
            />
          ))
        )}
      </kit.ListPanel>

      <kit.SidePanel
        open={isSendOpen}
        onClose={() => setIsSendOpen(false)}
        title="Yeni bildirim"
        description="Tüm kullanıcıların bildirim kutusuna gönderilir."
        footer={
          <>
            <button onClick={() => setIsSendOpen(false)} className={kit.btn.secondary}>Vazgeç</button>
            <button
              onClick={async (e) => {
                e.preventDefault();
                if (!(await islandConfirm('Bu bildirim tüm kullanıcılara gönderilecek. Devam edilsin mi?'))) return;
                handleSend(e as unknown as React.FormEvent);
              }}
              disabled={sending || !sendTitle.trim() || !sendMessage.trim()}
              className={kit.btn.primary}
            >
              {sending ? 'Gönderiliyor…' : 'Herkese gönder'}
            </button>
          </>
        }
      >
        <kit.Field label="Başlık">
          <input className={kit.inputCls} value={sendTitle} onChange={(e) => setSendTitle(e.target.value)} maxLength={80} placeholder="Ör. Yeni özellik: Edebi Quiz" />
        </kit.Field>
        <kit.Field label="Mesaj" hint={`${sendMessage.length}/300`}>
          <textarea className={`${kit.inputCls} h-28 py-2.5`} value={sendMessage} onChange={(e) => setSendMessage(e.target.value.slice(0, 300))} placeholder="Kullanıcılara ne söylemek istiyorsunuz?" />
        </kit.Field>
        <kit.Field label="Bağlantı (isteğe bağlı)" hint="Bildirime tıklayınca açılacak sayfa, ör. /quiz">
          <input className={kit.inputCls} value={sendUrl} onChange={(e) => setSendUrl(e.target.value)} placeholder="/guncellemeler" />
        </kit.Field>

        <div>
          <p className="mb-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-neutral-400">Önizleme</p>
          <div className="flex gap-3 rounded-2xl border border-black/[0.06] bg-neutral-50 p-3 dark:border-white/[0.07] dark:bg-white/[0.03]">
            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-black/[0.05] text-blue-600 dark:bg-white/[0.08] dark:text-blue-400">
              <BellIcon className="size-[17px]" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className="truncate text-[13.5px] font-semibold">{sendTitle || 'Bildirim başlığı'}</p>
                <span className="shrink-0 text-[11.5px] text-neutral-400">şimdi</span>
              </div>
              <p className="mt-0.5 line-clamp-2 text-[13px] text-neutral-500">{sendMessage || 'Mesaj metni burada görünecek.'}</p>
            </div>
            <span className="mt-1 size-1.5 shrink-0 rounded-full bg-blue-600 dark:bg-blue-400" />
          </div>
        </div>
      </kit.SidePanel>
    </div>
  );
}
