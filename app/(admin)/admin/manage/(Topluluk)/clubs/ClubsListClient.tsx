'use client';

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import BackButton from "@/components/BackButton";
import AdminPagination from "@/components/admin/AdminPagination";
import {
  Search,
  X,
  Users,
  Shield,
  Globe,
  Lock,
  Mail,
  Crown,
  Star,
  AlertCircle,
  Calendar,
  User,
  ListFilter,
  Eye,
  EyeOff,
  Trophy,
} from "lucide-react";
import { ClubItem } from "./page";
import { usePersistedState, useSkipFirstEffect } from "@/hooks/useAdminPersistedState";

const PRIVACY_CONFIG: Record<string, { label: string; icon: typeof Globe; color: string }> = {
  acik: { label: "Açık", icon: Globe, color: "dark:bg-green-500/15 bg-green-100 dark:text-green-400 text-green-700" },
  kapali: { label: "Kapalı", icon: Lock, color: "dark:bg-red-500/15 bg-red-100 dark:text-red-400 text-red-700" },
  davetli: { label: "Davetli", icon: Mail, color: "dark:bg-amber-500/15 bg-amber-100 dark:text-amber-400 text-amber-700" },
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

export default function ClubsListClient({ initialClubs }: { initialClubs: ClubItem[] }) {
  const [filter, setFilter, resetFilter] = usePersistedState<'all' | 'active' | 'inactive'>('admin_manage_clubs_filter', 'all');
  const [search, setSearch, resetSearch] = usePersistedState<string>('admin_manage_clubs_search', '');
  const [page, setPage, resetPage] = usePersistedState<number>('admin_manage_clubs_page', 1);

  useSkipFirstEffect(() => {
    setPage(1);
  }, [filter, search]);

  const filteredClubs = initialClubs.filter(club => {
    const matchesFilter =
      filter === 'all' ||
      (filter === 'active' && club.isActive) ||
      (filter === 'inactive' && !club.isActive);
    const matchesSearch = search === '' ||
      club.name.toLowerCase().includes(search.toLowerCase()) ||
      (club.owner.name?.toLowerCase().includes(search.toLowerCase())) ||
      (club.category?.toLowerCase().includes(search.toLowerCase()));
    return matchesFilter && matchesSearch;
  });

  const ITEMS_PER_PAGE = 20;
  const paginatedClubs = filteredClubs.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  const activeCount = initialClubs.filter(c => c.isActive).length;
  const inactiveCount = initialClubs.filter(c => !c.isActive).length;
  const totalMembers = initialClubs.reduce((sum, c) => sum + c._count.members, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BackButton />
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2 dark:text-white text-neutral-900">
              Kulüp Yönetimi
            </h1>
            <p className="dark:text-neutral-400 text-neutral-500 mt-1 text-sm">
              Onaylanmış kulüpleri yönetin ve takip edin
            </p>
          </div>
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
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Toplam Kulüp</div>
              <div className="text-2xl font-semibold dark:text-white">{initialClubs.length}</div>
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
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Aktif</div>
              <div className="text-2xl font-semibold dark:text-white">{activeCount}</div>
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
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Toplam Üye</div>
              <div className="text-2xl font-semibold dark:text-white">{totalMembers}</div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-amber-500/20 dark:via-orange-500/10 dark:to-transparent from-amber-200 to-orange-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <EyeOff className="w-6 h-6 dark:text-amber-200 text-amber-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Pasif</div>
              <div className="text-2xl font-semibold dark:text-white">{inactiveCount}</div>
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
              placeholder="Kulüp adı, başkan veya kategori ara..."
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
            {(['all', 'active', 'inactive'] as const).map((status) => {
              const isActive = filter === status;
              const config = {
                all: { label: 'Hepsi', className: isActive ? 'dark:!border-blue-500/20 dark:!bg-blue-500/20 !bg-blue-200 border-blue-300' : '' },
                active: { label: 'Aktif', className: isActive ? 'dark:!border-green-500/30 dark:!bg-green-500/15 !bg-green-100 border-green-300' : '' },
                inactive: { label: 'Pasif', className: isActive ? 'dark:!border-amber-500/30 dark:!bg-amber-500/15 !bg-amber-100 border-amber-300' : '' },
              }[status];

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
                      {status === 'active' ? activeCount : inactiveCount}
                    </span>
                  )}
                </Button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Clubs List */}
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl overflow-hidden">
        {filteredClubs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
              <AlertCircle className="w-8 h-8 dark:text-neutral-500 text-neutral-400" />
            </div>
            <div className="text-center">
              <p className="dark:text-neutral-300 text-neutral-600 text-lg font-medium">
                Kulüp bulunamadı
              </p>
              <p className="dark:text-neutral-500 text-neutral-400 text-sm mt-1">
                {search || filter !== 'all' ? 'Filtrelerinizi değiştirerek tekrar deneyin' : 'Henüz onaylanmış kulüp yok'}
              </p>
            </div>
          </div>
        ) : (
          <>
            <ScrollArea className="h-[600px] w-full">
              <div className="p-2 space-y-1 min-w-[600px]">
              {paginatedClubs.map((club) => {
                const privacyConfig = PRIVACY_CONFIG[club.privacy] || PRIVACY_CONFIG.acik;
                const PrivacyIcon = privacyConfig.icon;

                return (
                  <div
                    key={club.id}
                    className="flex items-center gap-4 p-4 rounded-2xl transition-all dark:hover:bg-white/5 hover:bg-black/5"
                  >
                    {/* Club Logo */}
                    <div className="flex-shrink-0 w-10 h-10 rounded-xl dark:bg-white/5 bg-black/5 flex items-center justify-center overflow-hidden">
                      {club.logo ? (
                        <Image
                          src={club.logo}
                          alt={club.name}
                          width={40}
                          height={40}
                          className="w-full h-full object-cover rounded-xl"
                        />
                      ) : (
                        <Shield className="w-5 h-5 dark:text-neutral-400 text-neutral-500" />
                      )}
                    </div>

                    {/* Club Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold dark:text-white text-neutral-900 truncate">
                          {club.name}
                        </span>

                        {/* Active/Inactive badge */}
                        {club.isActive ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium dark:bg-green-500/15 bg-green-100 dark:text-green-400 text-green-700">
                            <Eye className="w-3 h-3" />
                            Aktif
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium dark:bg-red-500/15 bg-red-100 dark:text-red-400 text-red-700">
                            <EyeOff className="w-3 h-3" />
                            Pasif
                          </span>
                        )}

                        {/* Category */}
                        {club.category && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium dark:bg-violet-500/15 bg-violet-100 dark:text-violet-400 text-violet-700">
                            {CATEGORY_LABELS[club.category] || club.category}
                          </span>
                        )}

                        {/* Privacy */}
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${privacyConfig.color}`}>
                          <PrivacyIcon className="w-3 h-3" />
                          {privacyConfig.label}
                        </span>
                      </div>

                      {/* Meta info row */}
                      <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                        {/* Owner */}
                        <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                          <Crown className="w-3 h-3 dark:text-amber-400 text-amber-600" />
                          {club.owner.name || 'Bilinmeyen'}
                        </span>

                        {/* Vice President */}
                        {club.vicePresident && (
                          <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                            <Star className="w-3 h-3 dark:text-blue-400 text-blue-600" />
                            {club.vicePresident.name || 'Bilinmeyen'}
                          </span>
                        )}

                        {/* Members */}
                        <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          {club._count.members}/{club.capacity}
                        </span>

                        {/* Points */}
                        <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                          <Trophy className="w-3 h-3 dark:text-yellow-400 text-yellow-600" />
                          {club.points} puan
                        </span>

                        {/* Date */}
                        <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(club.createdAt).toLocaleDateString("tr-TR")}
                        </span>
                      </div>

                      {/* Description preview */}
                      <p className="text-xs dark:text-neutral-500 text-neutral-400 mt-1 truncate max-w-lg">
                        {club.description}
                      </p>
                    </div>

                    {/* Action */}
                    <Link href={`/admin/edit/clubs/${club.id}`} className="flex-shrink-0">
                      <Button
                        variant="default"
                        size="sm"
                        className="rounded-xl dark:bg-white bg-black dark:text-black text-white hover:scale-105 active:scale-95 transition-all active:rounded-3xl dark:hover:bg-white/90 hover:bg-black/90 gap-1.5"
                      >
                        <User className="w-3.5 h-3.5" />
                        Yönet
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
            totalCount={filteredClubs.length}
            itemsPerPage={ITEMS_PER_PAGE}
            unitName="kulüp"
          />
        </>
      )}
      </div>
    </div>
  );
}
