'use client';

import Link from "next/link";
import Image from "next/image";
import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import BackButton from "@/components/BackButton";
import AdminPagination from "@/components/admin/AdminPagination";
import {
  Search,
  X,
  Clock,
  CheckCircle,
  XCircle,
  Eye,
  AlertCircle,
  Calendar,
  User,
  Users,
  BookOpen,
  ListFilter,
  Shield,
  Lock,
  Globe,
  Mail,
} from "lucide-react";
import { ClubRequestItem } from "./page";
import { usePersistedState, useSkipFirstEffect } from "@/hooks/useAdminPersistedState";

const STATUS_CONFIG = {
  PENDING: { label: "Beklemede", icon: Clock, color: "dark:bg-yellow-500/15 bg-yellow-100 dark:text-yellow-400 text-yellow-700" },
  APPROVED: { label: "Onaylandı", icon: CheckCircle, color: "dark:bg-green-500/15 bg-green-100 dark:text-green-400 text-green-700" },
  REJECTED: { label: "Reddedildi", icon: XCircle, color: "dark:bg-red-500/15 bg-red-100 dark:text-red-400 text-red-700" },
};

const PRIVACY_CONFIG: Record<string, { label: string; icon: typeof Globe }> = {
  acik: { label: "Açık", icon: Globe },
  kapali: { label: "Kapalı", icon: Lock },
  davetli: { label: "Davetli", icon: Mail },
};

const CATEGORY_LABELS: Record<string, string> = {
  siir: "Şiir",
  roman: "Roman",
  hikaye: "Hikaye",
  deneme: "Deneme",
  elestiri: "Eleştiri",
  genel: "Genel Edebiyat",
  ceviri: "Çeviri",
  diger: "Diğer",
};

export default function ClubRequestsClient({ initialRequests }: { initialRequests: ClubRequestItem[] }) {
  const [filter, setFilter, resetFilter] = usePersistedState<'all' | 'PENDING' | 'APPROVED' | 'REJECTED'>('admin_manage_edits_clubs_filter', 'all');
  const [search, setSearch, resetSearch] = usePersistedState<string>('admin_manage_edits_clubs_search', '');
  const [page, setPage, resetPage] = usePersistedState<number>('admin_manage_edits_clubs_page', 1);

  useSkipFirstEffect(() => {
    setPage(1);
  }, [filter, search]);

  const filteredRequests = initialRequests.filter(request => {
    const matchesFilter = filter === 'all' || request.status === filter;
    const matchesSearch = search === '' ||
      request.name.toLowerCase().includes(search.toLowerCase()) ||
      (request.user.name?.toLowerCase().includes(search.toLowerCase())) ||
      (request.category?.toLowerCase().includes(search.toLowerCase()));
    return matchesFilter && matchesSearch;
  });

  const ITEMS_PER_PAGE = 20;
  const paginatedRequests = filteredRequests.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  const pendingCount = initialRequests.filter(r => r.status === 'PENDING').length;
  const approvedCount = initialRequests.filter(r => r.status === 'APPROVED').length;
  const rejectedCount = initialRequests.filter(r => r.status === 'REJECTED').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BackButton />
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2 dark:text-white text-neutral-900">
              Kulüp Talepleri
            </h1>
            <p className="dark:text-neutral-400 text-neutral-500 mt-1 text-sm">
              Kullanıcıların kulüp oluşturma taleplerini inceleyin ve yönetin
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/admin/manage/edits/artist">
            <Button
              size="sm"
              className="bg-blue-600 hover:bg-blue-700 text-white hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl"
            >
              <User className="w-4 h-4 mr-2" />
              Sanatçı Düzenlemeleri
            </Button>
          </Link>
          <Link href="/admin/manage/edits/book">
            <Button
              size="sm"
              className="bg-indigo-600 hover:bg-indigo-700 text-white hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl"
            >
              <BookOpen className="w-4 h-4 mr-2" />
              Eser Düzenlemeleri
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-blue-500/20 dark:via-indigo-500/10 dark:to-transparent from-blue-200 to-indigo-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <ListFilter className="w-6 h-6 dark:text-blue-200 text-blue-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Toplam</div>
              <div className="text-2xl font-semibold dark:text-white">{initialRequests.length}</div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-yellow-500/20 dark:via-amber-500/10 dark:to-transparent from-yellow-200 to-amber-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-yellow-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Clock className="w-6 h-6 dark:text-yellow-200 text-yellow-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Bekleyen</div>
              <div className="text-2xl font-semibold dark:text-white">{pendingCount}</div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-green-500/20 dark:via-emerald-500/10 dark:to-transparent from-green-200 to-emerald-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-green-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <CheckCircle className="w-6 h-6 dark:text-green-200 text-green-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Onaylanan</div>
              <div className="text-2xl font-semibold dark:text-white">{approvedCount}</div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-red-500/20 dark:via-rose-500/10 dark:to-transparent from-red-200 to-rose-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-red-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <XCircle className="w-6 h-6 dark:text-red-200 text-red-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Reddedilen</div>
              <div className="text-2xl font-semibold dark:text-white">{rejectedCount}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500" />
            <Input
              placeholder="Kulüp adı, kullanıcı veya kategori ara..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400 rounded-xl"
            />
            {search && (
              <button
                className="absolute right-2 top-1/2 -translate-y-1/2 dark:text-neutral-400 text-neutral-500 dark:hover:text-white hover:text-neutral-900 transition-colors"
                onClick={() => setSearch('')}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {(['all', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((status) => {
              const isActive = filter === status;
              const config = status === 'all'
                ? { label: 'Hepsi', className: isActive
                    ? 'dark:!border-blue-500/20 dark:!bg-blue-500/20 !bg-blue-200 border-blue-300'
                    : '' }
                : {
                    label: STATUS_CONFIG[status].label,
                    className: isActive
                      ? status === 'PENDING' ? 'dark:!border-yellow-500/30 dark:!bg-yellow-500/15 !bg-yellow-100 border-yellow-300'
                      : status === 'APPROVED' ? 'dark:!border-green-500/30 dark:!bg-green-500/15 !bg-green-100 border-green-300'
                      : 'dark:!border-red-500/30 dark:!bg-red-500/15 !bg-red-100 border-red-300'
                      : ''
                  };
              return (
                <Button
                  key={status}
                  variant="default"
                  size="sm"
                  onClick={() => setFilter(status)}
                  className={`dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl ${config.className}`}
                >
                  {config.label}
                  {status !== 'all' && (
                    <span className="ml-1.5 text-xs dark:text-neutral-500 text-neutral-400">
                      {status === 'PENDING' ? pendingCount : status === 'APPROVED' ? approvedCount : rejectedCount}
                    </span>
                  )}
                </Button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Club Requests List */}
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl overflow-hidden">
        {filteredRequests.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
              <AlertCircle className="w-8 h-8 dark:text-neutral-500 text-neutral-400" />
            </div>
            <div className="text-center">
              <p className="dark:text-neutral-300 text-neutral-600 text-lg font-medium">
                Kulüp talebi bulunamadı
              </p>
              <p className="dark:text-neutral-500 text-neutral-400 text-sm mt-1">
                {search || filter !== 'all' ? 'Filtrelerinizi değiştirerek tekrar deneyin' : 'Henüz kulüp talebi yok'}
              </p>
            </div>
          </div>
        ) : (
          <>
            <ScrollArea className="h-[600px] w-full">
              <div className="p-2 space-y-1 min-w-[600px]">
              {paginatedRequests.map((request) => {
                const statusConfig = STATUS_CONFIG[request.status];
                const StatusIcon = statusConfig.icon;
                const privacyConfig = PRIVACY_CONFIG[request.privacy] || PRIVACY_CONFIG.acik;
                const PrivacyIcon = privacyConfig.icon;

                return (
                  <div
                    key={request.id}
                    className="flex items-center gap-4 p-3 rounded-2xl transition-all dark:hover:bg-white/5 hover:bg-black/5"
                  >
                    {/* Club Logo */}
                    <div className="flex-shrink-0 w-10 h-10 rounded-xl dark:bg-white/5 bg-black/5 flex items-center justify-center overflow-hidden">
                      {request.logo ? (
                        <Image
                          src={request.logo}
                          alt={request.name}
                          width={40}
                          height={40}
                          className="w-full h-full object-cover rounded-xl"
                        />
                      ) : (
                        <Shield className="w-5 h-5 dark:text-neutral-400 text-neutral-500" />
                      )}
                    </div>

                    {/* Request Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium dark:text-white text-neutral-900 truncate">
                          {request.name}
                        </span>
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${statusConfig.color}`}>
                          <StatusIcon className="w-3 h-3" />
                          {statusConfig.label}
                        </span>
                        {request.category && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-400 text-neutral-500">
                            {CATEGORY_LABELS[request.category] || request.category}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-400 text-neutral-500">
                          <PrivacyIcon className="w-3 h-3" />
                          {privacyConfig.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                          <User className="w-3 h-3" />
                          {request.user.name || 'Bilinmeyen'}
                        </span>
                        <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(request.createdAt).toLocaleDateString("tr-TR")}
                        </span>
                        {request.capacity && (
                          <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                            <Users className="w-3 h-3" />
                            {request.capacity} kişi
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Action */}
                    <Link
                      href={`/admin/manage/edits/clubs/${request.id}`}
                      className="flex-shrink-0"
                    >
                      <Button
                        variant="default"
                        size="sm"
                        className="rounded-xl dark:bg-white bg-black dark:text-black text-white hover:scale-105 active:scale-95 transition-all active:rounded-3xl dark:hover:bg-white/90 hover:bg-black/90 gap-1.5"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        İncele
                      </Button>
                    </Link>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
          <AdminPagination
            page={page}
            setPage={setPage}
            totalCount={filteredRequests.length}
            itemsPerPage={ITEMS_PER_PAGE}
            unitName="talep"
          />
        </>
      )}
      </div>
    </div>
  );
}
