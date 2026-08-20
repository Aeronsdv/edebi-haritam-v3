"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import BackButton from "@/components/BackButton";
import toast from "react-hot-toast";
import AdminPagination from "@/components/admin/AdminPagination";
import { usePersistedState, useSkipFirstEffect } from "@/hooks/useAdminPersistedState";
import {
  Clock,
  CheckCircle,
  AlertCircle,
  Search,
  X,
  RefreshCw,
  Loader2,
  SlidersHorizontal,
  ChevronDown,
  MessageSquare,
  Mail,
  User,
  MessageCircle,
  Tag,
  Filter,
  Calendar,
  UserCheck,
  Users,
} from "lucide-react";

interface Contact {
  id: string;
  title: string;
  category: string;
  status: string;
  name: string;
  email: string;
  createdAt: string;
  user?: {
    id: string;
    name: string;
    email: string;
  };
  messages: Array<{
    id: string;
    content: string;
    isFromUser: boolean;
    authorName: string;
    createdAt: string;
  }>;
}

interface ContactStats {
  byStatus?: {
    OPEN?: number;
    IN_PROGRESS?: number;
    CLOSED?: number;
  };
  byCategory?: {
    [key: string]: number;
  };
  total?: number;
}

interface UserResult {
  id: string;
  name: string;
  email: string;
  image?: string;
}

const STATUS_LABELS = {
  OPEN: { label: "Açık", color: "bg-green-500/15 text-green-500", icon: CheckCircle },
  IN_PROGRESS: { label: "İşlemde", color: "bg-yellow-500/15 text-yellow-500", icon: Clock },
  CLOSED: { label: "Kapalı", color: "bg-red-500/15 text-red-500", icon: AlertCircle },
};

const CATEGORY_LABELS = {
  FEEDBACK: "Geri Bildirim",
  COMPLAINT: "Şikayet",
  REQUEST: "İstek",
  GENERAL: "Genel İletişim",
};

interface ContactFilterState {
  status: string;
  category: string;
  search: string;
  selectedUserId: string;
  selectedUserName: string;
  dateFrom: string;
  dateTo: string;
}

const DEFAULT_CONTACT_FILTERS: ContactFilterState = {
  status: "",
  category: "",
  search: "",
  selectedUserId: "",
  selectedUserName: "",
  dateFrom: "",
  dateTo: "",
};

export default function AdminContactsPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState<ContactStats>({});
  const [showFilters, setShowFilters] = useState(false);
  const [openStatusId, setOpenStatusId] = useState<string | null>(null);
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [userQuery, setUserQuery] = useState("");
  const [allUsers, setAllUsers] = useState<UserResult[]>([]);
  const [userSearchLoading, setUserSearchLoading] = useState(false);
  const hasFetchedUsers = useRef(false);
  const [page, setPage, resetPage] = usePersistedState<number>("admin_manage_contacts_page", 1);
  const [filters, setFilters, resetPersistedFilters] = usePersistedState<ContactFilterState>(
    "admin_manage_contacts_filters",
    DEFAULT_CONTACT_FILTERS
  );
  const [tempFilters, setTempFilters] = useState<ContactFilterState>(filters);

  useSkipFirstEffect(() => {
    setPage(1);
  }, [filters]);

  const activeFilterCount = [filters.status, filters.category, filters.selectedUserId, filters.dateFrom || filters.dateTo].filter(Boolean).length;

  const fetchContacts = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      const params = new URLSearchParams();
      if (filters.status) params.append("status", filters.status);
      if (filters.category) params.append("category", filters.category);

      const response = await fetch(`/api/admin/contacts?${params.toString()}`);
      if (response.ok) {
        const data = await response.json();
        setContacts(data.contacts);
        setStats(data.stats);
      } else {
        throw new Error("Veriler yüklenemedi");
      }
    } catch (error) {
      console.error("Error fetching contacts:", error);
      toast.error("İletişim mesajları yüklenirken hata oluştu");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filters.status, filters.category]);

  useEffect(() => {
    if (session) {
      fetchContacts();
    }
  }, [session, fetchContacts]);

  const fetchAllUsers = useCallback(async () => {
    if (hasFetchedUsers.current) return;
    hasFetchedUsers.current = true;
    setUserSearchLoading(true);
    try {
      const res = await fetch(`/api/users?limit=10000`);
      if (res.ok) {
        const data = await res.json();
        setAllUsers(data.data?.users ?? data.users ?? []);
      }
    } catch {
      hasFetchedUsers.current = false;
    } finally {
      setUserSearchLoading(false);
    }
  }, []);

  const applyFilters = () => {
    setFilters(prev => ({
      ...prev,
      status: tempFilters.status,
      category: tempFilters.category,
      selectedUserId: tempFilters.selectedUserId,
      selectedUserName: tempFilters.selectedUserName,
      dateFrom: tempFilters.dateFrom,
      dateTo: tempFilters.dateTo,
    }));
    setShowFilters(false);
  };

  const resetFilters = () => {
    setTempFilters(DEFAULT_CONTACT_FILTERS);
    resetPersistedFilters();
    resetPage();
    setUserQuery("");
  };

  const updateContactStatus = async (contactId: string, newStatus: string) => {
    try {
      const response = await fetch(`/api/contact/${contactId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (response.ok) {
        toast.success("Durum güncellendi");
        fetchContacts(true);
      } else {
        throw new Error("Durum güncellenemedi");
      }
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error("Durum güncellenirken hata oluştu");
    }
  };

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString("tr-TR", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const filteredContacts = contacts.filter((contact) => {
    if (filters.search) {
      const q = filters.search.toLowerCase();
      if (
        !contact.title.toLowerCase().includes(q) &&
        !contact.name.toLowerCase().includes(q) &&
        !contact.email.toLowerCase().includes(q)
      ) return false;
    }
    if (filters.selectedUserId && contact.user?.id !== filters.selectedUserId) return false;
    if (filters.dateFrom) {
      const from = new Date(filters.dateFrom);
      from.setHours(0, 0, 0, 0);
      if (new Date(contact.createdAt) < from) return false;
    }
    if (filters.dateTo) {
      const to = new Date(filters.dateTo);
      to.setHours(23, 59, 59, 999);
      if (new Date(contact.createdAt) > to) return false;
    }
    return true;
  });

  const ITEMS_PER_PAGE = 20;
  const paginatedContacts = filteredContacts.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BackButton />
          <div>
            <h1 className="text-2xl font-bold dark:text-white text-neutral-900">
              İletişim Yönetimi
            </h1>
            <p className="dark:text-neutral-400 text-neutral-500 mt-1 text-sm">
              Gelen mesajları yönetin ve yanıtlayın
            </p>
          </div>
        </div>
        <Button
          variant="default"
          size="sm"
          onClick={() => fetchContacts(true)}
          disabled={refreshing}
          className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-white hover:bg-black/10 dark:hover:bg-white/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? "animate-spin" : ""}`} />
          Yenile
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-blue-500/20 dark:via-indigo-500/10 dark:to-transparent from-blue-200 to-indigo-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <MessageSquare className="w-6 h-6 dark:text-blue-200 text-blue-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Toplam</div>
              <div className="text-2xl font-semibold dark:text-white">{stats.total ?? contacts.length}</div>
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
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Açık</div>
              <div className="text-2xl font-semibold dark:text-white">{stats.byStatus?.OPEN ?? 0}</div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-amber-500/20 dark:via-orange-500/10 dark:to-transparent from-amber-200 to-orange-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <Clock className="w-6 h-6 dark:text-amber-200 text-amber-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">İşlemde</div>
              <div className="text-2xl font-semibold dark:text-white">{stats.byStatus?.IN_PROGRESS ?? 0}</div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-red-500/20 dark:via-rose-500/10 dark:to-transparent from-red-200 to-rose-100" aria-hidden />
          <div className="relative flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-red-500/20 backdrop-blur flex items-center justify-center shadow-inner">
              <AlertCircle className="w-6 h-6 dark:text-red-200 text-red-700" />
            </div>
            <div>
              <div className="text-sm dark:text-neutral-400 text-neutral-500">Kapalı</div>
              <div className="text-2xl font-semibold dark:text-white">{stats.byStatus?.CLOSED ?? 0}</div>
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
              placeholder="Başlık, isim veya email ara..."
              value={filters.search}
              onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
              className="pl-10 dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400 rounded-xl"
            />
            {filters.search && (
              <button
                className="absolute right-2 top-1/2 -translate-y-1/2 dark:text-neutral-400 text-neutral-500 dark:hover:text-white hover:text-neutral-900 transition-colors"
                onClick={() => setFilters(prev => ({ ...prev, search: "" }))}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <Popover open={showFilters} onOpenChange={setShowFilters}>
            <PopoverTrigger asChild>
              <Button
                variant="default"
                className={`gap-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all rounded-xl ${
                  activeFilterCount > 0 ? "!border-blue-500/50 dark:!bg-blue-500/10 !bg-blue-500/10" : ""
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                Filtreler
                {activeFilterCount > 0 && (
                  <span className="ml-1 h-5 px-1.5 text-xs rounded-full dark:bg-blue-500/20 bg-blue-100 dark:text-blue-400 text-blue-600 flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                )}
                <ChevronDown className="w-4 h-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              className="w-80 dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-2xl p-4 backdrop-blur-xl"
              align="end"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold dark:text-white text-neutral-900">Gelişmiş Filtreler</h3>
                  <button
                    onClick={resetFilters}
                    className="text-sm dark:text-neutral-400 text-neutral-500 hover:dark:text-white hover:text-neutral-900 flex items-center gap-1 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                    Sıfırla
                  </button>
                </div>

                {/* Durum */}
                <div className="space-y-2">
                  <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                    <Filter className="w-4 h-4" />
                    Durum
                  </Label>
                  <div className="relative">
                    <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none z-10" />
                    <button
                      type="button"
                      onClick={() => setShowStatusDropdown(!showStatusDropdown)}
                      className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 pl-10 pr-8 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none"
                    >
                      {tempFilters.status === "" && "Hepsi"}
                      {tempFilters.status === "OPEN" && "Açık"}
                      {tempFilters.status === "IN_PROGRESS" && "İşlemde"}
                      {tempFilters.status === "CLOSED" && "Kapalı"}
                    </button>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none" />
                    {showStatusDropdown && (
                      <>
                        <div className="fixed inset-0 z-[9998]" onClick={() => setShowStatusDropdown(false)} />
                        <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto">
                          {[
                            { value: "", label: "Hepsi", icon: <Filter className="w-3.5 h-3.5 dark:text-neutral-400 text-neutral-500" /> },
                            { value: "OPEN", label: "Açık", icon: <CheckCircle className="w-3.5 h-3.5 dark:text-green-400 text-green-600" /> },
                            { value: "IN_PROGRESS", label: "İşlemde", icon: <Clock className="w-3.5 h-3.5 dark:text-yellow-400 text-yellow-600" /> },
                            { value: "CLOSED", label: "Kapalı", icon: <AlertCircle className="w-3.5 h-3.5 dark:text-red-400 text-red-600" /> },
                          ].map((option) => (
                            <button
                              key={option.value}
                              onClick={() => {
                                setTempFilters(prev => ({ ...prev, status: option.value }));
                                setShowStatusDropdown(false);
                              }}
                              className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${
                                tempFilters.status === option.value ? "dark:bg-white/10 bg-black/10" : ""
                              }`}
                            >
                              <div className="w-7 h-7 rounded-full dark:bg-white/5 bg-black/5 flex items-center justify-center flex-shrink-0">
                                {option.icon}
                              </div>
                              <span className="dark:text-white text-neutral-900">{option.label}</span>
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Kategori */}
                <div className="space-y-2">
                  <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                    <Tag className="w-4 h-4" />
                    Kategori
                  </Label>
                  <div className="relative">
                    <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none z-10" />
                    <button
                      type="button"
                      onClick={() => setShowCategoryDropdown(!showCategoryDropdown)}
                      className="w-full h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-white text-neutral-900 pl-10 pr-8 text-sm text-left transition-all focus:ring-2 focus:ring-blue-500/40 outline-none"
                    >
                      {tempFilters.category === "" ? "Hepsi" : CATEGORY_LABELS[tempFilters.category as keyof typeof CATEGORY_LABELS]}
                    </button>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none" />
                    {showCategoryDropdown && (
                      <>
                        <div className="fixed inset-0 z-[9998]" onClick={() => setShowCategoryDropdown(false)} />
                        <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl overflow-y-auto">
                          {[
                            { value: "", label: "Hepsi", icon: <Tag className="w-3.5 h-3.5 dark:text-neutral-400 text-neutral-500" /> },
                            { value: "FEEDBACK", label: "Geri Bildirim", icon: <MessageCircle className="w-3.5 h-3.5 dark:text-blue-400 text-blue-600" /> },
                            { value: "COMPLAINT", label: "Şikayet", icon: <AlertCircle className="w-3.5 h-3.5 dark:text-red-400 text-red-600" /> },
                            { value: "REQUEST", label: "İstek", icon: <Mail className="w-3.5 h-3.5 dark:text-purple-400 text-purple-600" /> },
                            { value: "GENERAL", label: "Genel İletişim", icon: <MessageSquare className="w-3.5 h-3.5 dark:text-green-400 text-green-600" /> },
                          ].map((option) => (
                            <button
                              key={option.value}
                              onClick={() => {
                                setTempFilters(prev => ({ ...prev, category: option.value }));
                                setShowCategoryDropdown(false);
                              }}
                              className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${
                                tempFilters.category === option.value ? "dark:bg-white/10 bg-black/10" : ""
                              }`}
                            >
                              <div className="w-7 h-7 rounded-full dark:bg-white/5 bg-black/5 flex items-center justify-center flex-shrink-0">
                                {option.icon}
                              </div>
                              <span className="dark:text-white text-neutral-900">{option.label}</span>
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Kullanıcı Ara */}
                <div className="space-y-2">
                  <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    Kullanıcı
                  </Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none z-10" />
                    <input
                      type="text"
                      placeholder={tempFilters.selectedUserId ? tempFilters.selectedUserName : "İsim veya email ara..."}
                      value={tempFilters.selectedUserId ? "" : userQuery}
                      onChange={(e) => {
                        setUserQuery(e.target.value);
                        setTempFilters(prev => ({ ...prev, selectedUserId: "", selectedUserName: "" }));
                        setShowUserDropdown(true);
                      }}
                      onFocus={() => { setShowUserDropdown(true); fetchAllUsers(); }}
                      className={`w-full pl-10 pr-8 h-10 rounded-xl dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border text-sm dark:placeholder:text-neutral-500 placeholder:text-neutral-400 outline-none focus:ring-2 focus:ring-blue-500/40 transition-all ${
                        tempFilters.selectedUserId
                          ? "dark:text-blue-300 text-blue-700 font-medium"
                          : "dark:text-white text-neutral-900"
                      }`}
                    />
                    {(tempFilters.selectedUserId || userQuery) ? (
                      <button
                        onClick={() => {
                          setTempFilters(prev => ({ ...prev, selectedUserId: "", selectedUserName: "" }));
                          setUserQuery("");
                          setShowUserDropdown(false);
                        }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 dark:text-neutral-400 text-neutral-500 dark:hover:text-white hover:text-neutral-900 z-10"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    ) : (
                      <ChevronDown
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 cursor-pointer"
                        onClick={() => { setShowUserDropdown(!showUserDropdown); fetchAllUsers(); }}
                      />
                    )}
                    {showUserDropdown && (
                      <>
                        <div className="fixed inset-0 z-[9998]" onClick={() => setShowUserDropdown(false)} />
                        <div className="absolute left-0 right-0 top-full mt-1 z-[9999] dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-xl shadow-2xl max-h-48 overflow-y-auto">
                          <button
                            onClick={() => {
                              setTempFilters(prev => ({ ...prev, selectedUserId: "", selectedUserName: "" }));
                              setUserQuery("");
                              setShowUserDropdown(false);
                            }}
                            className={`w-full px-4 py-2.5 text-left dark:text-white text-neutral-900 dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-2 border-b dark:border-white/5 border-black/5 transition-all text-sm ${
                              !tempFilters.selectedUserId ? "dark:bg-white/10 bg-black/10" : ""
                            }`}
                          >
                            <Users className="w-4 h-4" />
                            Tüm Kullanıcılar
                          </button>

                          {userSearchLoading && (
                            <div className="flex items-center justify-center py-4 gap-2">
                              <Loader2 className="w-4 h-4 animate-spin dark:text-neutral-400 text-neutral-500" />
                              <span className="text-xs dark:text-neutral-400 text-neutral-500">Yükleniyor...</span>
                            </div>
                          )}

                          {!userSearchLoading && allUsers.filter(u =>
                            !userQuery.trim() ||
                            (u.name ?? "").toLowerCase().includes(userQuery.toLowerCase()) ||
                            u.email.toLowerCase().includes(userQuery.toLowerCase())
                          ).length === 0 && !userSearchLoading && (
                            <div className="px-4 py-3 text-center dark:text-neutral-400 text-neutral-500 text-sm">
                              Kullanıcı bulunamadı
                            </div>
                          )}

                          {!userSearchLoading && allUsers
                            .filter(u =>
                              !userQuery.trim() ||
                              (u.name ?? "").toLowerCase().includes(userQuery.toLowerCase()) ||
                              u.email.toLowerCase().includes(userQuery.toLowerCase())
                            )
                            .map((u) => (
                              <button
                                key={u.id}
                                onClick={() => {
                                  setTempFilters(prev => ({ ...prev, selectedUserId: u.id, selectedUserName: u.name ?? u.email }));
                                  setUserQuery("");
                                  setShowUserDropdown(false);
                                }}
                                className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all text-sm ${
                                  tempFilters.selectedUserId === u.id ? "dark:bg-white/10 bg-black/10" : ""
                                }`}
                              >
                                <div className="w-7 h-7 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0 text-xs font-semibold dark:text-blue-300 text-blue-700">
                                  {(u.name ?? u.email).charAt(0).toUpperCase()}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="truncate dark:text-white text-neutral-900">{u.name ?? "—"}</p>
                                  <p className="truncate text-xs dark:text-neutral-500 text-neutral-400">{u.email}</p>
                                </div>
                              </button>
                            ))
                          }
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Tarih Aralığı */}
                <div className="space-y-2">
                  <Label className="dark:text-neutral-300 text-neutral-700 text-sm flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    Tarih Aralığı
                  </Label>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <p className="text-xs dark:text-neutral-500 text-neutral-400 mb-1">Başlangıç</p>
                      <input
                        type="date"
                        value={tempFilters.dateFrom}
                        onChange={(e) => setTempFilters(prev => ({ ...prev, dateFrom: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl text-sm dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-neutral-200 text-neutral-800 outline-none focus:ring-2 focus:ring-blue-500/40 transition-all [color-scheme:dark]"
                      />
                    </div>
                    <div>
                      <p className="text-xs dark:text-neutral-500 text-neutral-400 mb-1">Bitiş</p>
                      <input
                        type="date"
                        value={tempFilters.dateTo}
                        onChange={(e) => setTempFilters(prev => ({ ...prev, dateTo: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl text-sm dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 border dark:text-neutral-200 text-neutral-800 outline-none focus:ring-2 focus:ring-blue-500/40 transition-all [color-scheme:dark]"
                      />
                    </div>
                  </div>
                  {(tempFilters.dateFrom || tempFilters.dateTo) && (
                    <button
                      type="button"
                      onClick={() => setTempFilters(prev => ({ ...prev, dateFrom: "", dateTo: "" }))}
                      className="text-xs dark:text-neutral-500 text-neutral-400 dark:hover:text-white hover:text-neutral-900 flex items-center gap-1 transition-colors"
                    >
                      <X className="w-3 h-3" />
                      Tarihi temizle
                    </button>
                  )}
                </div>

                <Button
                  onClick={applyFilters}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-xl hover:scale-[1.02] active:scale-[0.98] transition-all"
                >
                  Filtreleri Uygula
                </Button>
              </div>
            </PopoverContent>
          </Popover>
        </div>

        {/* Active filter chips */}
        {activeFilterCount > 0 && (
          <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t dark:border-white/5 border-black/5">
            {filters.status && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                <Filter className="w-3 h-3" />
                {STATUS_LABELS[filters.status as keyof typeof STATUS_LABELS]?.label}
                <button
                  onClick={() => setFilters(prev => ({ ...prev, status: "" }))}
                  className="ml-0.5 dark:hover:text-white hover:text-neutral-900 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {filters.category && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                <Tag className="w-3 h-3" />
                {CATEGORY_LABELS[filters.category as keyof typeof CATEGORY_LABELS]}
                <button
                  onClick={() => setFilters(prev => ({ ...prev, category: "" }))}
                  className="ml-0.5 dark:hover:text-white hover:text-neutral-900 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {filters.selectedUserId && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                <UserCheck className="w-3 h-3" />
                {filters.selectedUserName}
                <button
                  onClick={() => setFilters(prev => ({ ...prev, selectedUserId: "", selectedUserName: "" }))}
                  className="ml-0.5 dark:hover:text-white hover:text-neutral-900 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {(filters.dateFrom || filters.dateTo) && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-700">
                <Calendar className="w-3 h-3" />
                {filters.dateFrom && filters.dateTo
                  ? `${filters.dateFrom} – ${filters.dateTo}`
                  : filters.dateFrom
                  ? `${filters.dateFrom} sonrası`
                  : `${filters.dateTo} öncesi`}
                <button
                  onClick={() => setFilters(prev => ({ ...prev, dateFrom: "", dateTo: "" }))}
                  className="ml-0.5 dark:hover:text-white hover:text-neutral-900 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Contact List */}
      <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin dark:text-blue-400 text-blue-600" />
            </div>
            <p className="dark:text-neutral-400 text-neutral-500 text-sm">Mesajlar yükleniyor...</p>
          </div>
        ) : filteredContacts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-16 h-16 dark:bg-white/5 bg-black/5 rounded-full flex items-center justify-center">
              <MessageSquare className="w-8 h-8 dark:text-neutral-500 text-neutral-400" />
            </div>
            <div className="text-center">
              <p className="dark:text-neutral-300 text-neutral-600 text-lg font-medium">
                Mesaj bulunamadı
              </p>
              <p className="dark:text-neutral-500 text-neutral-400 text-sm mt-1">
                Filtrelerinizi değiştirerek tekrar deneyin
              </p>
            </div>
          </div>
        ) : (
          <ScrollArea className="h-[600px] w-full">
            <div className="p-2 space-y-1 min-w-[600px]">
              {paginatedContacts.map((contact) => {
                const statusInfo = STATUS_LABELS[contact.status as keyof typeof STATUS_LABELS];
                const StatusIcon = statusInfo?.icon ?? AlertCircle;
                return (
                  <div
                    key={contact.id}
                    className="flex items-center gap-4 p-3 rounded-2xl transition-all dark:hover:bg-white/5 hover:bg-black/5"
                  >
                    {/* Status avatar */}
                    <div
                      className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center ${
                        statusInfo?.color ?? "bg-neutral-500/15 text-neutral-500"
                      }`}
                    >
                      <StatusIcon className="w-5 h-5" />
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium dark:text-white text-neutral-900">
                          {contact.title}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                            statusInfo?.color ?? ""
                          }`}
                        >
                          <StatusIcon className="w-3 h-3" />
                          {statusInfo?.label}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium dark:bg-white/5 bg-black/5 dark:text-neutral-300 text-neutral-600">
                          {CATEGORY_LABELS[contact.category as keyof typeof CATEGORY_LABELS]}
                        </span>
                        {contact.user && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium dark:bg-blue-500/15 bg-blue-100 dark:text-blue-300 text-blue-700">
                            <User className="w-3 h-3" />
                            Kayıtlı
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 mt-1 flex-wrap">
                        <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                          <User className="w-3 h-3" />
                          {contact.name}
                        </span>
                        <span className="text-xs dark:text-neutral-500 text-neutral-400 flex items-center gap-1">
                          <Mail className="w-3 h-3" />
                          {contact.email}
                        </span>
                        {contact.messages.length > 0 && (
                          <span className="text-xs dark:text-green-400 text-green-600 flex items-center gap-1">
                            <MessageCircle className="w-3 h-3" />
                            {contact.messages.length} yanıt
                          </span>
                        )}
                        <span className="text-xs dark:text-neutral-500 text-neutral-400">
                          {formatDate(contact.createdAt)}
                        </span>
                        <span className="text-xs dark:text-neutral-600 text-neutral-400 font-mono">
                          #{contact.id.slice(-8)}
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex-shrink-0 flex items-center gap-2">
                      {contact.status !== "CLOSED" && (
                        <Popover
                          open={openStatusId === contact.id}
                          onOpenChange={(open) => setOpenStatusId(open ? contact.id : null)}
                        >
                          <PopoverTrigger asChild>
                            <button
                              type="button"
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-all hover:scale-105 active:scale-95 outline-none ${
                                contact.status === "OPEN"
                                  ? "dark:bg-green-500/15 bg-green-100 dark:border-green-500/30 border-green-300 dark:text-green-300 text-green-700"
                                  : "dark:bg-yellow-500/15 bg-yellow-100 dark:border-yellow-500/30 border-yellow-300 dark:text-yellow-300 text-yellow-700"
                              }`}
                            >
                              <StatusIcon className="w-3.5 h-3.5" />
                              {statusInfo?.label}
                              <ChevronDown className={`w-3 h-3 transition-transform ${openStatusId === contact.id ? "rotate-180" : ""}`} />
                            </button>
                          </PopoverTrigger>
                          <PopoverContent
                            className="w-40 p-1.5 dark:bg-neutral-900 bg-white dark:border-white/10 border-black/10 border-2 rounded-2xl backdrop-blur-xl"
                            align="end"
                          >
                            {([
                              { value: "OPEN", label: "Açık", Icon: CheckCircle, cls: "dark:hover:bg-green-500/15 hover:bg-green-50 dark:text-green-300 text-green-700" },
                              { value: "IN_PROGRESS", label: "İşlemde", Icon: Clock, cls: "dark:hover:bg-yellow-500/15 hover:bg-yellow-50 dark:text-yellow-300 text-yellow-700" },
                              { value: "CLOSED", label: "Kapalı", Icon: AlertCircle, cls: "dark:hover:bg-red-500/15 hover:bg-red-50 dark:text-red-300 text-red-700" },
                            ] as const).map(({ value, label, Icon, cls }) => (
                              <button
                                key={value}
                                type="button"
                                onClick={() => { updateContactStatus(contact.id, value); setOpenStatusId(null); }}
                                className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                                  contact.status === value ? "dark:bg-white/10 bg-black/5" : "dark:text-neutral-300 text-neutral-700"
                                } ${cls}`}
                              >
                                <Icon className="w-3.5 h-3.5" />
                                {label}
                                {contact.status === value && (
                                  <span className="ml-auto w-1.5 h-1.5 rounded-full bg-current" />
                                )}
                              </button>
                            ))}
                          </PopoverContent>
                        </Popover>
                      )}
                      <Button
                        onClick={() => router.push(`/admin/manage/contacts/${contact.id}`)}
                        variant="default"
                        size="sm"
                        className="rounded-xl dark:bg-white bg-black dark:text-black text-white hover:scale-105 active:scale-95 transition-all active:rounded-3xl dark:hover:bg-white/90 hover:bg-black/90 gap-1.5"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        Yanıtla
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        )}
        {!loading && filteredContacts.length > 0 && (
          <AdminPagination
            page={page}
            setPage={setPage}
            totalCount={filteredContacts.length}
            itemsPerPage={ITEMS_PER_PAGE}
            unitName="mesaj"
          />
        )}
      </div>
    </div>
  );
}
