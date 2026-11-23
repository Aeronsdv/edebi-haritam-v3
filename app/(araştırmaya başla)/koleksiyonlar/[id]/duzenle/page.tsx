"use client";

import { islandConfirm } from "@/lib/island";
import * as React from "react";
import { useSession } from "next-auth/react";
import { useEffect, useState, useMemo } from "react";
import { useRouter, useParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useToast } from "@/components/ui/use-toast";
import {
  CircleAlert,
  Search,
  Plus,
  Trash2,
  Check,
  X,
  Users,
  BookOpen,
  MapPin,
  FileText,
  Save,
  Loader2,
  UserPlus,
  UserMinus,
  ExternalLink,
  Crown,
  Sparkles,
  Layers,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { ScrollArea } from "@/components/ui/scroll-area";
import { BannerUploadSection } from "@/components/BannerUploadSection";

interface Collection {
  id: string;
  title: string;
  description: string | null;
  userId: string;
  banner?: string | null;
  bannerPosition?: string | null;
  collaborators?: Array<{
    id: string;
    name: string | null;
    email: string | null;
    image: string | null;
  }>;
  user?: {
    id: string;
    name: string | null;
  };
  routes: Array<{
    id: string;
    title: string;
    description: string | null;
    _count?: {
      markers: number;
    };
  }>;
  artists: Array<{
    id: string;
    name: string;
    image?: string | null;
    _count?: {
      books: number;
    };
  }>;
  books: Array<{
    id: string;
    name: string;
    image?: string | null;
    book_type?: string | null;
    artist?: {
      name: string;
    };
  }>;
}

interface AvailableItem {
  id: string;
  title?: string;
  name?: string;
  description?: string | null;
  image?: string | null;
  book_type?: string | null;
  artist?: {
    name: string;
  };
}

type ModalType = "routes" | "artists" | "books" | "collaborators" | null;

export default function CollectionEditPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();

  const [collection, setCollection] = useState<Collection | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"details" | "routes" | "artists" | "books" | "collaborators">("details");

  // In-collection search filters
  const [searchInCollection, setSearchInCollection] = useState("");

  // Add Item Modal states
  const [addModalType, setAddModalType] = useState<ModalType>(null);
  const [modalSearch, setModalSearch] = useState("");
  const [availableItems, setAvailableItems] = useState<AvailableItem[]>([]);
  const [loadingAvailable, setLoadingAvailable] = useState(false);
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set());
  const [addingItemId, setAddingItemId] = useState<string | null>(null);

  // Collaborator search in modal
  const [collabSearchResults, setCollabSearchResults] = useState<any[]>([]);
  const [searchingUsers, setSearchingUsers] = useState(false);

  // Form Data
  const [formData, setFormData] = useState({
    title: "",
    description: "",
  });

  // Delete Collection Modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");

  const collectionId = params.id as string;

  useEffect(() => {
    if (status === "loading") return;

    if (!session?.user?.id) {
      router.push("/koleksiyonlar");
      return;
    }

    fetchCollection();
  }, [session, status, collectionId]);

  const fetchCollection = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/collections/${collectionId}`);

      if (!response.ok) {
        throw new Error("Koleksiyon yüklenemedi");
      }

      const data = await response.json();

      // Permission check
      const isOwner = session?.user?.id === data.userId;
      const isCollaborator = data.collaborators?.some((c: any) => c.id === session?.user?.id);

      if (!isOwner && !isCollaborator) {
        toast({
          title: "Yetkisiz Erişim",
          description: "Bu koleksiyonu düzenleme yetkiniz yok.",
          variant: "destructive",
        });
        router.push("/koleksiyonlar");
        return;
      }

      setCollection(data);
      setFormData({
        title: data.title,
        description: data.description || "",
      });
    } catch (err) {
      toast({
        title: "Hata",
        description: err instanceof Error ? err.message : "Bir hata oluştu",
        variant: "destructive",
      });
      router.push("/koleksiyonlar");
    } finally {
      setLoading(false);
    }
  };

  // Open add modal and fetch available items
  const handleOpenAddModal = async (type: ModalType) => {
    setAddModalType(type);
    setModalSearch("");
    setSelectedItemIds(new Set());

    if (type === "collaborators") {
      setCollabSearchResults([]);
      return;
    }

    if (!type) return;

    setLoadingAvailable(true);
    try {
      const res = await fetch(`/api/collections/${collectionId}/available?type=${type}`);
      if (res.ok) {
        const data = await res.json();
        setAvailableItems(data);
      }
    } catch (error) {
      console.error("Mevcut öğeler yüklenirken hata:", error);
    } finally {
      setLoadingAvailable(false);
    }
  };

  // Debounced collaborator user search
  useEffect(() => {
    if (addModalType !== "collaborators") return;

    const searchUsers = async () => {
      if (!modalSearch.trim()) {
        setCollabSearchResults([]);
        return;
      }
      setSearchingUsers(true);
      try {
        const response = await fetch(`/api/users?q=${encodeURIComponent(modalSearch)}`);
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.data?.users && collection) {
            const currentCollabIds = new Set(collection.collaborators?.map((c) => c.id) || []);
            const filtered = data.data.users.filter(
              (u: any) => u.id !== collection.userId && !currentCollabIds.has(u.id)
            );
            setCollabSearchResults(filtered);
          }
        }
      } catch (error) {
        console.error("Kullanıcı arama hatası:", error);
      } finally {
        setSearchingUsers(false);
      }
    };

    const delayDebounce = setTimeout(() => {
      searchUsers();
    }, 350);

    return () => clearTimeout(delayDebounce);
  }, [modalSearch, addModalType, collection]);

  // Single Quick Add
  const handleQuickAddItem = async (itemId: string) => {
    if (!addModalType || addModalType === "collaborators") return;

    setAddingItemId(itemId);
    const singularType = addModalType.slice(0, -1); // 'routes' -> 'route'

    try {
      const response = await fetch(`/api/collections/${collectionId}/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: singularType, itemId }),
      });

      if (!response.ok) {
        throw new Error("Öğe eklenemedi");
      }

      // Optimistically remove from modal available list
      setAvailableItems((prev) => prev.filter((i) => i.id !== itemId));
      setSelectedItemIds((prev) => {
        const next = new Set(prev);
        next.delete(itemId);
        return next;
      });

      toast({
        title: "Başarılı",
        description: "Öğe koleksiyona eklendi.",
      });

      await fetchCollection();
    } catch (error) {
      toast({
        title: "Hata",
        description: "Öğe eklenirken bir sorun oluştu.",
        variant: "destructive",
      });
    } finally {
      setAddingItemId(null);
    }
  };

  // Batch Add
  const handleBatchAddItems = async () => {
    if (!addModalType || selectedItemIds.size === 0 || addModalType === "collaborators") return;

    setActionLoading(true);
    const singularType = addModalType.slice(0, -1);
    const idsToAdd = Array.from(selectedItemIds);

    try {
      await Promise.all(
        idsToAdd.map((itemId) =>
          fetch(`/api/collections/${collectionId}/items`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ type: singularType, itemId }),
          })
        )
      );

      // Remove from available list
      setAvailableItems((prev) => prev.filter((i) => !selectedItemIds.has(i.id)));
      setSelectedItemIds(new Set());

      toast({
        title: "Başarılı",
        description: `${idsToAdd.length} öğe koleksiyona eklendi.`,
      });

      await fetchCollection();
      setAddModalType(null);
    } catch (error) {
      toast({
        title: "Hata",
        description: "Öğeler eklenirken bir sorun oluştu.",
        variant: "destructive",
      });
    } finally {
      setActionLoading(false);
    }
  };

  // Add Collaborator
  const handleAddCollaborator = async (targetUser: any) => {
    setAddingItemId(targetUser.id);
    try {
      const response = await fetch(`/api/collections/${collectionId}/collaborators`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: targetUser.id }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "İşbirlikçi eklenemedi");
      }

      toast({
        title: "Başarılı",
        description: `${targetUser.name || targetUser.email} işbirlikçi olarak eklendi.`,
      });

      setCollabSearchResults((prev) => prev.filter((u) => u.id !== targetUser.id));
      await fetchCollection();
    } catch (error) {
      toast({
        title: "Hata",
        description: error instanceof Error ? error.message : "Bir hata oluştu",
        variant: "destructive",
      });
    } finally {
      setAddingItemId(null);
    }
  };

  // Remove Collaborator
  const handleRemoveCollaborator = async (targetUserId: string, name: string) => {
    const isSelf = targetUserId === session?.user?.id;
    if (
      !(await islandConfirm(
        isSelf
          ? "Bu koleksiyondaki iş birliğinizden ayrılmak istediğinize emin misiniz?"
          : `"${name}" kullanıcısını işbirlikçilerden çıkarmak istediğinize emin misiniz?`
      ))
    ) {
      return;
    }

    setActionLoading(true);
    try {
      const response = await fetch(`/api/collections/${collectionId}/collaborators?userId=${targetUserId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "İşbirlikçi çıkarılamadı");
      }

      toast({
        title: "Başarılı",
        description: isSelf ? "İş birliğinden ayrıldınız." : "İşbirlikçi başarıyla çıkarıldı.",
      });

      if (isSelf) {
        router.push("/koleksiyonlar");
      } else {
        await fetchCollection();
      }
    } catch (error) {
      toast({
        title: "Hata",
        description: error instanceof Error ? error.message : "Bir hata oluştu",
        variant: "destructive",
      });
    } finally {
      setActionLoading(false);
    }
  };

  // Remove Item from collection
  const handleRemoveItem = async (type: "route" | "artist" | "book", itemId: string) => {
    // Optimistic UI update
    if (collection) {
      const updated = { ...collection };
      if (type === "route") updated.routes = updated.routes.filter((r) => r.id !== itemId);
      if (type === "artist") updated.artists = updated.artists.filter((a) => a.id !== itemId);
      if (type === "book") updated.books = updated.books.filter((b) => b.id !== itemId);
      setCollection(updated);
    }

    try {
      const response = await fetch(`/api/collections/${collectionId}/items?type=${type}&itemId=${itemId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        await fetchCollection();
        throw new Error("Öğe çıkarılamadı");
      }

      toast({
        title: "Başarılı",
        description: "Öğe koleksiyondan çıkarıldı.",
      });
    } catch (error) {
      toast({
        title: "Hata",
        description: "Öğe çıkarılırken bir hata oluştu.",
        variant: "destructive",
      });
    }
  };

  // Update Collection Details
  const handleUpdateCollection = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title.trim()) {
      toast({
        title: "Hata",
        description: "Başlık gereklidir",
        variant: "destructive",
      });
      return;
    }

    setActionLoading(true);
    const htmlForm = e.currentTarget as HTMLFormElement;
    const data = new FormData(htmlForm);
    const banner = (data.get("banner") as string) || "";
    const bannerPosition = (data.get("bannerPosition") as string) || "50";

    try {
      const response = await fetch(`/api/collections/${collectionId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          banner,
          bannerPosition,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Koleksiyon güncellenemedi");
      }

      toast({
        title: "Başarılı",
        description: "Koleksiyon bilgileri güncellendi.",
      });

      await fetchCollection();
    } catch (error) {
      toast({
        title: "Hata",
        description: error instanceof Error ? error.message : "Bir hata oluştu",
        variant: "destructive",
      });
    } finally {
      setActionLoading(false);
    }
  };

  // Delete Collection
  const handleDeleteCollection = async () => {
    if (deleteConfirmText.trim().toLowerCase() !== collection?.title.trim().toLowerCase()) {
      toast({
        title: "Hata",
        description: "Koleksiyon başlığını doğru yazmalısınız.",
        variant: "destructive",
      });
      return;
    }

    setActionLoading(true);

    try {
      const response = await fetch(`/api/collections/${collectionId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Koleksiyon silinemedi");
      }

      toast({
        title: "Başarılı",
        description: "Koleksiyon başarıyla silindi.",
      });

      router.push("/koleksiyonlar");
    } catch (error) {
      toast({
        title: "Hata",
        description: error instanceof Error ? error.message : "Bir hata oluştu",
        variant: "destructive",
      });
    } finally {
      setActionLoading(false);
    }
  };

  // Filter available items in modal
  const filteredModalItems = useMemo(() => {
    if (!modalSearch.trim()) return availableItems;
    const q = modalSearch.toLowerCase();
    return availableItems.filter(
      (item) =>
        (item.title && item.title.toLowerCase().includes(q)) ||
        (item.name && item.name.toLowerCase().includes(q)) ||
        (item.description && item.description.toLowerCase().includes(q)) ||
        (item.artist?.name && item.artist.name.toLowerCase().includes(q))
    );
  }, [availableItems, modalSearch]);

  // Filter in-collection items
  const filteredCollectionRoutes = useMemo(() => {
    if (!collection?.routes) return [];
    if (!searchInCollection.trim()) return collection.routes;
    const q = searchInCollection.toLowerCase();
    return collection.routes.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        (r.description && r.description.toLowerCase().includes(q))
    );
  }, [collection?.routes, searchInCollection]);

  const filteredCollectionArtists = useMemo(() => {
    if (!collection?.artists) return [];
    if (!searchInCollection.trim()) return collection.artists;
    const q = searchInCollection.toLowerCase();
    return collection.artists.filter((a) => a.name.toLowerCase().includes(q));
  }, [collection?.artists, searchInCollection]);

  const filteredCollectionBooks = useMemo(() => {
    if (!collection?.books) return [];
    if (!searchInCollection.trim()) return collection.books;
    const q = searchInCollection.toLowerCase();
    return collection.books.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        (b.artist?.name && b.artist.name.toLowerCase().includes(q))
    );
  }, [collection?.books, searchInCollection]);

  if (loading) {
    return (
      <div className="pb-24 pt-4 sm:pt-6">
        <div className="mx-auto max-w-[83rem] px-5 sm:px-6 space-y-6">
          <div className="h-10 w-48 rounded-2xl bg-black/10 dark:bg-white/10 animate-pulse" />
          <div className="h-56 rounded-3xl bg-black/10 dark:bg-white/10 animate-pulse" />
        </div>
      </div>
    );
  }

  if (!collection) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <div className="inline-flex items-center gap-2 rounded-2xl bg-red-500/10 p-4 text-sm font-bold text-red-600 dark:text-red-400">
          <CircleAlert size={20} />
          Koleksiyon bulunamadı
        </div>
      </div>
    );
  }

  const isOwner = session?.user?.id === collection.userId;

  return (
    <div className="min-h-screen pb-28 pt-4">
      <div className="mx-auto max-w-[83rem] px-5 lg:px-6">
        {/* Başlık */}
        <motion.header
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col gap-5 pb-6 pt-4 sm:flex-row sm:items-end sm:justify-between lg:pt-8"
        >
          <div className="flex min-w-0 items-center gap-5">
            <div className="relative hidden size-20 shrink-0 overflow-hidden rounded-[20px] bg-gradient-to-br from-neutral-200 to-neutral-300 shadow-[0_12px_30px_-12px_rgba(0,0,0,0.35)] dark:from-white/[0.08] dark:to-white/[0.03] sm:block">
              {collection.banner ? (
                <Image src={collection.banner} alt="" fill sizes="80px" className="object-cover" />
              ) : (
                <span className="absolute inset-0 flex items-center justify-center font-serif text-[44px] leading-none text-neutral-900/20 dark:text-white/20">
                  {collection.title.trim().charAt(0).toLocaleUpperCase("tr")}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <Link href={`/koleksiyonlar/${collection.id}`} className="text-[13px] font-semibold uppercase tracking-[0.08em] text-blue-600 hover:underline dark:text-blue-400">
                Koleksiyonu düzenle
              </Link>
              <h1 className="mt-1 truncate text-3xl font-semibold tracking-[-0.04em] sm:text-[44px] sm:leading-[1.05]">{collection.title}</h1>
              <p className="mt-1.5 text-[14px] text-neutral-500">
                {collection.artists.length} sanatçı · {collection.books.length} eser · {collection.routes.length} rota · {1 + (collection.collaborators?.length || 0)} üye
              </p>
            </div>
          </div>
          <div className="flex shrink-0 gap-2">
            <Link href={`/koleksiyonlar/${collection.id}`} className="press inline-flex h-10 items-center gap-2 rounded-full bg-black/[0.05] px-4 text-[14px] font-medium hover:bg-black/[0.08] dark:bg-white/[0.08]">
              <ExternalLink className="size-4" /> Görüntüle
            </Link>
            {isOwner && (
              <button
                type="button"
                onClick={() => {
                  setDeleteConfirmText("");
                  setShowDeleteModal(true);
                }}
                disabled={actionLoading}
                className="press inline-flex h-10 items-center gap-2 rounded-full bg-red-500/10 px-4 text-[14px] font-medium text-red-600 hover:bg-red-500/15 disabled:opacity-50 dark:text-red-400"
              >
                <Trash2 className="size-4" /> Sil
              </button>
            )}
          </div>
        </motion.header>

        {/* Sekmeler */}
        <div className="sticky top-[4.75rem] z-30 mb-6 lg:top-[5rem]">
          <div className="no-scrollbar inline-flex max-w-full overflow-x-auto rounded-[16px] border border-black/[0.06] bg-white/75 p-1 shadow-[0_8px_30px_rgba(0,0,0,0.04)] backdrop-blur-xl backdrop-saturate-[1.8] dark:border-white/[0.07] dark:bg-neutral-900/70">
            {[
              { key: "details" as const, label: "Bilgiler" },
              { key: "artists" as const, label: "Sanatçılar", badge: collection.artists.length },
              { key: "books" as const, label: "Eserler", badge: collection.books.length },
              { key: "routes" as const, label: "Rotalar", badge: collection.routes.length },
              { key: "collaborators" as const, label: "Üyeler", badge: 1 + (collection.collaborators?.length || 0) },
            ].map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.key);
                    setSearchInCollection("");
                  }}
                  className={`relative flex h-9 shrink-0 items-center gap-1.5 rounded-[12px] px-4 text-[13.5px] font-medium transition-colors ${
                    isActive ? "text-neutral-900 dark:text-white" : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
                  }`}
                >
                  {isActive && (
                    <motion.span layoutId="coll-edit-tab" transition={{ type: "spring", stiffness: 500, damping: 38 }} className="absolute inset-0 rounded-[12px] bg-black/[0.06] dark:bg-white/[0.12]" />
                  )}
                  <span className="relative">{tab.label}</span>
                  {tab.badge !== undefined && <span className="relative tabular-nums text-neutral-400">{tab.badge}</span>}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Contents */}
        <AnimatePresence mode="wait">
          {/* TAB 1: Detaylar & Kapak */}
          {activeTab === "details" && (
            <motion.div
              key="details"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="rounded-[24px] border border-black/[0.06] bg-white p-5 dark:border-white/[0.07] dark:bg-white/[0.03] sm:p-6"
            >
              <h3 className="mb-5 text-[19px] font-semibold tracking-[-0.02em]">
                Bilgiler
              </h3>

              <form onSubmit={handleUpdateCollection} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="title" className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">
                    Başlık
                  </label>
                  <input
                    id="title"
                    name="title"
                    value={formData.title}
                    onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                    required
                    maxLength={50}
                    placeholder="Koleksiyon başlığı..."
                    className="rounded-xl border border-black/[0.08] bg-white px-3.5 py-2.5 text-[15px] outline-none ring-blue-500/30 placeholder:text-neutral-400 focus:border-blue-500/50/50 focus:ring-4 dark:border-white/10 dark:bg-white/[0.04]"
                    disabled={actionLoading}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="description" className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">
                    Açıklama
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    rows={4}
                    value={formData.description}
                    onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                    maxLength={500}
                    placeholder="Koleksiyonunuzun içeriği ve teması hakkında kısa bir açıklama..."
                    className="resize-none leading-relaxed rounded-xl border border-black/[0.08] bg-white px-3.5 py-2.5 text-[15px] outline-none ring-blue-500/30 placeholder:text-neutral-400 focus:border-blue-500/50/50 focus:ring-4 dark:border-white/10 dark:bg-white/[0.04]"
                    disabled={actionLoading}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">
                    Kapak Fotoğrafı & Banner
                  </label>
                  <BannerUploadSection
                    userId={collection.id}
                    entityType="collection"
                    currentBanner={collection.banner}
                    currentBannerPosition={collection.bannerPosition ? Number(collection.bannerPosition) : 50}
                  />
                </div>

                <div className="mt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="press inline-flex h-10 items-center gap-2 rounded-full bg-blue-600 px-5 text-[14px] font-medium text-white hover:bg-blue-500 disabled:opacity-50"
                  >
                    {actionLoading ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                    Kaydet
                  </button>
                </div>
              </form>
            </motion.div>
          )}

          {/* TAB 2: Rotalar (Violet) */}
          {activeTab === "routes" && (
            <motion.div
              key="routes"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="rounded-[24px] border border-black/[0.06] bg-white p-5 dark:border-white/[0.07] dark:bg-white/[0.03] sm:p-6"
            >
              {/* Header with Search & Add button */}
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <h3 className="flex items-center gap-2 text-[19px] font-semibold tracking-[-0.02em]">
                    <MapPin size={16} className="text-neutral-400" />
                    Koleksiyondaki Rotalar ({collection.routes.length})
                  </h3>
                  {collection.routes.length > 3 && (
                    <div className="relative">
                      <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                      <input
                        type="text"
                        placeholder="Rotalarda ara..."
                        value={searchInCollection}
                        onChange={(e) => setSearchInCollection(e.target.value)}
                        className="h-9 rounded-full bg-black/[0.04] pl-8 pr-3 text-[13.5px] outline-none dark:bg-white/[0.06] focus:border-blue-500/50"
                      />
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleOpenAddModal("routes")}
                  className="press inline-flex h-9 items-center gap-1.5 rounded-full bg-neutral-900 px-4 text-[13.5px] font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
                >
                  <Plus size={15} />
                  <span>Rota Ekle</span>
                </button>
              </div>

              {/* Routes Grid */}
              {filteredCollectionRoutes.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredCollectionRoutes.map((route, idx) => (
                    <motion.div
                      key={route.id}
                      initial={{ opacity: 0, y: 10, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.3) }}
                      whileHover={{ y: -2, scale: 1.01 }}
                      className="group flex flex-col justify-between rounded-2xl border border-black/[0.06] bg-white p-4 transition-all hover:border-black/[0.12] dark:border-white/[0.07] dark:bg-white/[0.02] dark:hover:border-white/[0.14]"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/[0.04] text-neutral-500 dark:bg-white/[0.06] dark:text-neutral-400 font-bold text-xs">
                            <MapPin size={16} />
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveItem("route", route.id)}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-neutral-400 transition-all hover:bg-red-500/10 hover:text-red-600 active:scale-95"
                            title="Rotayı Çıkar"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                        <h4 className="mt-2.5 line-clamp-1 text-[14.5px] font-semibold">
                          {route.title}
                        </h4>
                        {route.description && (
                          <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-neutral-500">
                            {route.description}
                          </p>
                        )}
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-black/5 pt-2 text-[11px] font-semibold text-neutral-400 dark:border-white/5">
                        <span>{route._count?.markers || 0} Durak</span>
                        <Link
                          href={`/harita/rotalar/${route.id}`}
                          target="_blank"
                          className="flex items-center gap-1 hover:text-neutral-400"
                        >
                          İncele <ExternalLink size={10} />
                        </Link>
                      </div>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="mb-3 flex size-14 items-center justify-center rounded-full bg-black/[0.04] text-neutral-400 dark:bg-white/[0.06]">
                    <MapPin size={24} />
                  </div>
                  <h4 className="text-[16px] font-semibold">
                    {searchInCollection ? "Aramaya uygun rota bulunamadı" : "Henüz rota eklenmemiş"}
                  </h4>
                  <p className="mt-1 max-w-xs text-[13.5px] text-neutral-500">
                    Koleksiyonunuza harita rotaları ekleyerek ziyaretçilerinize edebi geziler sunabilirsiniz.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleOpenAddModal("routes")}
                    className="mt-4 press inline-flex h-9 items-center gap-1.5 rounded-full bg-neutral-900 px-4 text-[13.5px] font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
                  >
                    <Plus size={14} />
                    <span>İlk Rotayı Ekle</span>
                  </button>
                </div>
              )}
            </motion.div>
          )}

          {/* TAB 3: Sanatçılar (Blue) */}
          {activeTab === "artists" && (
            <motion.div
              key="artists"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="rounded-[24px] border border-black/[0.06] bg-white p-5 dark:border-white/[0.07] dark:bg-white/[0.03] sm:p-6"
            >
              {/* Header with Search & Add button */}
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <h3 className="flex items-center gap-2 text-[19px] font-semibold tracking-[-0.02em]">
                    <Users size={16} className="text-blue-500" />
                    Koleksiyondaki Sanatçılar ({collection.artists.length})
                  </h3>
                  {collection.artists.length > 3 && (
                    <div className="relative">
                      <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                      <input
                        type="text"
                        placeholder="Sanatçılarda ara..."
                        value={searchInCollection}
                        onChange={(e) => setSearchInCollection(e.target.value)}
                        className="h-9 rounded-full bg-black/[0.04] pl-8 pr-3 text-[13.5px] outline-none dark:bg-white/[0.06] focus:border-blue-500/50"
                      />
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleOpenAddModal("artists")}
                  className="press inline-flex h-9 items-center gap-1.5 rounded-full bg-neutral-900 px-4 text-[13.5px] font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
                >
                  <Plus size={15} />
                  <span>Sanatçı Ekle</span>
                </button>
              </div>

              {/* Artists Grid */}
              {filteredCollectionArtists.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredCollectionArtists.map((artist, idx) => (
                    <motion.div
                      key={artist.id}
                      initial={{ opacity: 0, y: 10, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.3) }}
                      whileHover={{ y: -2, scale: 1.01 }}
                      className="group flex items-center justify-between gap-3 rounded-2xl border border-black/5 bg-black/5 p-3.5 transition-all hover:border-black/10 dark:border-white/5 dark:bg-white/5 dark:hover:border-white/10"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {artist.image ? (
                          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl">
                            <Image src={artist.image} alt={artist.name} fill className="object-cover" />
                          </div>
                        ) : (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 font-bold text-blue-600 dark:bg-blue-500/20 dark:text-blue-400 text-xs">
                            {artist.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-neutral-900 dark:text-white truncate">
                            {artist.name}
                          </h4>
                          {artist._count?.books !== undefined && (
                            <p className="text-[10px] text-neutral-400 font-medium">
                              {artist._count.books} Eser
                            </p>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveItem("artist", artist.id)}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-neutral-400 transition-all hover:bg-red-500/10 hover:text-red-600 active:scale-95"
                        title="Sanatçıyı Çıkar"
                      >
                        <Trash2 size={13} />
                      </button>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="mb-3 flex size-14 items-center justify-center rounded-full bg-black/[0.04] text-neutral-400 dark:bg-white/[0.06]">
                    <Users size={24} />
                  </div>
                  <h4 className="text-[16px] font-semibold">
                    {searchInCollection ? "Aramaya uygun sanatçı bulunamadı" : "Henüz sanatçı eklenmemiş"}
                  </h4>
                  <p className="mt-1 max-w-xs text-[13.5px] text-neutral-500">
                    Koleksiyonunuza dahil etmek istediğiniz yazarları ve şairleri ekleyin.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleOpenAddModal("artists")}
                    className="mt-4 press inline-flex h-9 items-center gap-1.5 rounded-full bg-neutral-900 px-4 text-[13.5px] font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
                  >
                    <Plus size={14} />
                    <span>İlk Sanatçıyı Ekle</span>
                  </button>
                </div>
              )}
            </motion.div>
          )}

          {/* TAB 4: Eserler (Orange) */}
          {activeTab === "books" && (
            <motion.div
              key="books"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="rounded-[24px] border border-black/[0.06] bg-white p-5 dark:border-white/[0.07] dark:bg-white/[0.03] sm:p-6"
            >
              {/* Header with Search & Add button */}
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <h3 className="flex items-center gap-2 text-[19px] font-semibold tracking-[-0.02em]">
                    <BookOpen size={16} className="text-neutral-400" />
                    Koleksiyondaki Eserler ({collection.books.length})
                  </h3>
                  {collection.books.length > 3 && (
                    <div className="relative">
                      <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                      <input
                        type="text"
                        placeholder="Eserlerde ara..."
                        value={searchInCollection}
                        onChange={(e) => setSearchInCollection(e.target.value)}
                        className="h-9 rounded-full bg-black/[0.04] pl-8 pr-3 text-[13.5px] outline-none dark:bg-white/[0.06] focus:border-blue-500/50"
                      />
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleOpenAddModal("books")}
                  className="press inline-flex h-9 items-center gap-1.5 rounded-full bg-neutral-900 px-4 text-[13.5px] font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
                >
                  <Plus size={15} />
                  <span>Eser Ekle</span>
                </button>
              </div>

              {/* Books Grid */}
              {filteredCollectionBooks.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredCollectionBooks.map((book, idx) => (
                    <motion.div
                      key={book.id}
                      initial={{ opacity: 0, y: 10, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.3) }}
                      whileHover={{ y: -2, scale: 1.01 }}
                      className="group flex items-center justify-between gap-3 rounded-2xl border border-black/5 bg-black/5 p-3.5 transition-all hover:border-black/10 dark:border-white/5 dark:bg-white/5 dark:hover:border-white/10"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {book.image ? (
                          <div className="relative h-12 w-9 shrink-0 overflow-hidden rounded-lg shadow-sm">
                            <Image src={book.image} alt={book.name} fill className="object-cover" />
                          </div>
                        ) : (
                          <div className="flex h-12 w-9 shrink-0 items-center justify-center rounded-lg bg-black/[0.04] font-semibold text-neutral-500 dark:bg-white/[0.06] dark:text-neutral-400 text-xs">
                            <BookOpen size={16} />
                          </div>
                        )}
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-neutral-900 dark:text-white truncate">
                            {book.name}
                          </h4>
                          {book.artist?.name && (
                            <p className="text-[11px] text-neutral-500 truncate">{book.artist.name}</p>
                          )}
                          {book.book_type && (
                            <span className="mt-0.5 inline-block text-[9px] font-bold text-neutral-400">
                              {book.book_type}
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveItem("book", book.id)}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-neutral-400 transition-all hover:bg-red-500/10 hover:text-red-600 active:scale-95"
                        title="Eseri Çıkar"
                      >
                        <Trash2 size={13} />
                      </button>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="mb-3 flex size-14 items-center justify-center rounded-full bg-black/[0.04] text-neutral-400 dark:bg-white/[0.06]">
                    <BookOpen size={24} />
                  </div>
                  <h4 className="text-[16px] font-semibold">
                    {searchInCollection ? "Aramaya uygun eser bulunamadı" : "Henüz eser eklenmemiş"}
                  </h4>
                  <p className="mt-1 max-w-xs text-[13.5px] text-neutral-500">
                    Koleksiyonunuzun temasına uygun edebi eserleri ekleyerek zenginleştirin.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleOpenAddModal("books")}
                    className="mt-4 press inline-flex h-9 items-center gap-1.5 rounded-full bg-neutral-900 px-4 text-[13.5px] font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
                  >
                    <Plus size={14} />
                    <span>İlk Eseri Ekle</span>
                  </button>
                </div>
              )}
            </motion.div>
          )}

          {/* TAB 5: İşbirlikçiler (Neutral) */}
          {activeTab === "collaborators" && (
            <motion.div
              key="collaborators"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="rounded-[24px] border border-black/[0.06] bg-white p-5 dark:border-white/[0.07] dark:bg-white/[0.03] sm:p-6"
            >
              {/* Header */}
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="flex items-center gap-2 text-[19px] font-semibold tracking-[-0.02em]">
                    <UserPlus size={16} className="text-neutral-500 dark:text-neutral-400" />
                    Koleksiyon Yönetim Ekibi ({1 + (collection.collaborators?.length || 0)})
                  </h3>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    İşbirlikçiler bu koleksiyonun içeriğini ve öğelerini düzenleme yetkisine sahiptir.
                  </p>
                </div>

                {isOwner && (
                  <button
                    type="button"
                    onClick={() => handleOpenAddModal("collaborators")}
                    className="inline-flex items-center gap-1.5 rounded-2xl bg-neutral-900 px-4 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-neutral-800 active:scale-95 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-100"
                  >
                    <UserPlus size={15} />
                    <span>İşbirlikçi Davet Et</span>
                  </button>
                )}
              </div>

              {/* Members Grid */}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {/* Sahibi Göster */}
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.25 }}
                  whileHover={{ y: -2, scale: 1.01 }}
                  className="flex items-center justify-between rounded-2xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 p-3.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-neutral-900 dark:bg-white font-bold text-white dark:text-neutral-900 text-xs">
                      {collection.user?.name?.[0]?.toUpperCase() || "S"}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-neutral-900 dark:text-white truncate">
                        {collection.user?.name || "Bilinmeyen Kullanıcı"}
                      </h4>
                      <span className="flex items-center gap-1 text-[10px] font-bold text-neutral-700 dark:text-neutral-300">
                        <Crown size={11} /> Koleksiyon Sahibi
                      </span>
                    </div>
                  </div>
                </motion.div>

                {/* İşbirlikçileri Listele */}
                {collection.collaborators && collection.collaborators.length > 0 ? (
                  collection.collaborators.map((collab, idx) => {
                    const isMe = collab.id === session?.user?.id;
                    return (
                      <motion.div
                        key={collab.id}
                        initial={{ opacity: 0, y: 10, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ duration: 0.25, delay: Math.min((idx + 1) * 0.03, 0.3) }}
                        whileHover={{ y: -2, scale: 1.01 }}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-black/5 bg-black/5 p-3.5 dark:border-white/5 dark:bg-white/5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {collab.image ? (
                            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl">
                              <Image src={collab.image} alt={collab.name || "Üye"} fill className="object-cover" />
                            </div>
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-black/10 font-bold text-xs dark:bg-white/10 text-neutral-700 dark:text-neutral-300">
                              {collab.name?.[0]?.toUpperCase() || collab.email?.[0]?.toUpperCase() || "İ"}
                            </div>
                          )}
                          <div className="min-w-0">
                            <h4 className="text-xs font-bold text-neutral-900 dark:text-white truncate">
                              {collab.name || collab.email}
                            </h4>
                            <span className="text-[10px] text-neutral-500 font-semibold">İşbirlikçi</span>
                          </div>
                        </div>

                        {(isOwner || isMe) && (
                          <button
                            type="button"
                            onClick={() => handleRemoveCollaborator(collab.id, collab.name || collab.email || "")}
                            disabled={actionLoading}
                            className="inline-flex items-center gap-1 rounded-xl bg-red-500/10 px-2.5 py-1 text-xs font-bold text-red-600 transition-all hover:bg-red-500/20 active:scale-95 dark:text-red-400"
                          >
                            <UserMinus size={12} />
                            <span>{isMe ? "Ayrıl" : "Kaldır"}</span>
                          </button>
                        )}
                      </motion.div>
                    );
                  })
                ) : null}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* UNIVERSAL ADD ITEM MODAL */}
      <AnimatePresence>
        {addModalType && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-950/65 px-4 py-4 backdrop-blur-md sm:items-center sm:py-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setAddModalType(null)}
          >
            <motion.div
              className="relative w-full min-w-0 max-w-xl overflow-hidden rounded-[28px] border border-black/10 bg-white p-5 shadow-2xl dark:border-white/10 dark:bg-neutral-950 sm:p-6"
              initial={{ opacity: 0, scale: 0.94, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Close Button */}
              <button
                type="button"
                onClick={() => setAddModalType(null)}
                aria-label="Modalı kapat"
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl bg-black/5 text-neutral-500 transition-colors hover:bg-black/10 hover:text-neutral-900 dark:bg-white/10 dark:text-neutral-400 dark:hover:bg-white/15 dark:hover:text-white"
              >
                <X size={18} />
              </button>

              {/* Modal Header */}
              <div className="mb-4 pr-6">
                <h2 className="text-xl font-bold leading-tight text-neutral-950 dark:text-white">
                  {addModalType === "routes" && "Koleksiyona Rota Ekle"}
                  {addModalType === "artists" && "Koleksiyona Sanatçı Ekle"}
                  {addModalType === "books" && "Koleksiyona Eser Ekle"}
                  {addModalType === "collaborators" && "İşbirlikçi Davet Et"}
                </h2>
                <p className="mt-1 text-xs text-neutral-500">
                  {addModalType === "collaborators"
                    ? "Kullanıcı adı veya e-posta ile arama yaparak yetki verin."
                    : "Aşağıdan arama yapabilir, tek tıkla veya çoklu seçimle ekleyebilirsiniz."}
                </p>
              </div>

              {/* Search Bar */}
              <div className="relative mb-4">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  autoFocus
                  placeholder={
                    addModalType === "routes"
                      ? "Rota adı veya açıklama ile ara..."
                      : addModalType === "artists"
                      ? "Sanatçı adı ile ara..."
                      : addModalType === "books"
                      ? "Eser veya yazar adı ile ara..."
                      : "Kullanıcı adı veya e-posta ile ara..."
                  }
                  value={modalSearch}
                  onChange={(e) => setModalSearch(e.target.value)}
                  className="h-11 w-full min-w-0 rounded-[14px] bg-black/[0.04] pl-10 pr-4 text-[16px] outline-none ring-blue-500/30 placeholder:text-neutral-400 focus:ring-4 dark:bg-white/[0.06] sm:text-[14px]"
                />
              </div>

              {/* Batch Action Bar */}
              {selectedItemIds.size > 0 && addModalType !== "collaborators" && (
                <div
                  className={`mb-3 flex items-center justify-between rounded-2xl p-3 text-xs ${
                    addModalType === "routes"
                      ? "bg-blue-600/10 dark:bg-blue-500/15"
                      : addModalType === "artists"
                      ? "bg-blue-600/10 dark:bg-blue-500/15"
                      : "bg-blue-600/10 dark:bg-blue-500/15"
                  }`}
                >
                  <span
                    className={`font-bold ${
                      addModalType === "routes"
                        ? "text-blue-600 dark:text-blue-400"
                        : addModalType === "artists"
                        ? "text-blue-600 dark:text-blue-400"
                        : "text-blue-600 dark:text-blue-400"
                    }`}
                  >
                    {selectedItemIds.size} öğe seçildi
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedItemIds(new Set())}
                      className="rounded-xl px-2.5 py-1 font-semibold text-neutral-500 hover:bg-black/5 dark:hover:bg-white/10"
                    >
                      Vazgeç
                    </button>
                    <button
                      type="button"
                      onClick={handleBatchAddItems}
                      disabled={actionLoading}
                      className={`inline-flex items-center gap-1 rounded-xl px-3.5 py-1 font-bold text-white shadow-sm active:scale-95 disabled:opacity-50 ${
                        addModalType === "routes"
                          ? "bg-blue-600 hover:bg-blue-700"
                          : addModalType === "artists"
                          ? "bg-blue-600 hover:bg-blue-700"
                          : "bg-blue-600 hover:bg-blue-700"
                      }`}
                    >
                      {actionLoading ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />}
                      <span>Seçilenleri Ekle</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Items List */}
              <ScrollArea className="h-[340px] pr-2 [&>[data-radix-scroll-area-viewport]>div]:!block">
                {addModalType === "collaborators" ? (
                  /* Collaborator User Search Results */
                  <div className="flex flex-col gap-2">
                    {searchingUsers ? (
                      <div className="py-12 text-center text-xs text-neutral-400 animate-pulse">
                        Kullanıcılar aranıyor...
                      </div>
                    ) : collabSearchResults.length > 0 ? (
                      collabSearchResults.map((user) => (
                        <div
                          key={user.id}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-black/5 bg-black/5 p-3 dark:border-white/5 dark:bg-white/5"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {user.image ? (
                              <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-xl">
                                <Image src={user.image} alt={user.name || "Kullanıcı"} fill className="object-cover" />
                              </div>
                            ) : (
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-neutral-500/10 font-bold text-neutral-700 dark:text-neutral-300 text-xs">
                                {user.name?.[0]?.toUpperCase() || user.email?.[0]?.toUpperCase() || "U"}
                              </div>
                            )}
                            <div className="min-w-0">
                              <h4 className="text-xs font-bold text-neutral-900 dark:text-white truncate">
                                {user.name || "İsimsiz Kullanıcı"}
                              </h4>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleAddCollaborator(user)}
                            disabled={addingItemId === user.id}
                            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 px-3 py-1.5 text-xs font-bold shadow-sm transition-all hover:bg-neutral-800 dark:hover:bg-neutral-100 active:scale-95 disabled:opacity-50"
                          >
                            {addingItemId === user.id ? (
                              <Loader2 size={12} className="animate-spin" />
                            ) : (
                              <Plus size={12} />
                            )}
                            <span>Ekle</span>
                          </button>
                        </div>
                      ))
                    ) : (
                      <div className="py-12 text-center text-xs text-neutral-400">
                        {modalSearch ? "Kullanıcı bulunamadı." : "Aramak için kullanıcı adı veya e-posta yazın."}
                      </div>
                    )}
                  </div>
                ) : (
                  /* Available Items List */
                  <div className="flex flex-col gap-2">
                    {loadingAvailable ? (
                      <div className="py-12 text-center text-xs text-neutral-400 animate-pulse">
                        Öğeler yükleniyor...
                      </div>
                    ) : filteredModalItems.length > 0 ? (
                      filteredModalItems.map((item) => {
                        const isSelected = selectedItemIds.has(item.id);
                        const isAddingThis = addingItemId === item.id;
                        const itemTitle = item.title || item.name || "İsimsiz";

                        const selectedClasses =
                          addModalType === "routes"
                            ? "border-blue-500 bg-blue-500/10 dark:bg-blue-500/15"
                            : addModalType === "artists"
                            ? "border-blue-500 bg-blue-500/10 dark:bg-blue-500/15"
                            : "border-blue-500 bg-blue-500/10 dark:bg-blue-500/15";

                        const checkboxSelectedClasses =
                          addModalType === "routes"
                            ? "border-blue-600 bg-blue-600 text-white"
                            : addModalType === "artists"
                            ? "border-blue-600 bg-blue-600 text-white"
                            : "border-blue-600 bg-blue-600 text-white";

                        const buttonColorClasses =
                          addModalType === "routes"
                            ? "bg-blue-600 hover:bg-blue-700"
                            : addModalType === "artists"
                            ? "bg-blue-600 hover:bg-blue-700"
                            : "bg-blue-600 hover:bg-blue-700";

                        return (
                          <div
                            key={item.id}
                            className={`flex items-center justify-between gap-3 rounded-2xl border p-3 transition-all ${
                              isSelected
                                ? selectedClasses
                                : "border-black/5 bg-black/5 hover:border-black/10 dark:border-white/5 dark:bg-white/5 dark:hover:border-white/10"
                            }`}
                          >
                            {/* Checkbox & Details */}
                            <div
                              onClick={() => {
                                setSelectedItemIds((prev) => {
                                  const next = new Set(prev);
                                  if (next.has(item.id)) next.delete(item.id);
                                  else next.add(item.id);
                                  return next;
                                });
                              }}
                              className="flex cursor-pointer items-center gap-3 min-w-0 flex-1"
                            >
                              <div
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                                  isSelected
                                    ? checkboxSelectedClasses
                                    : "border-black/20 dark:border-white/20"
                                }`}
                              >
                                {isSelected && <Check size={12} />}
                              </div>

                              {/* Thumbnail */}
                              {item.image ? (
                                <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-xl">
                                  <Image src={item.image} alt={itemTitle} fill className="object-cover" />
                                </div>
                              ) : (
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/5 dark:bg-white/10 text-neutral-600 dark:text-neutral-300">
                                  {addModalType === "routes" && <MapPin size={15} className="text-neutral-400" />}
                                  {addModalType === "artists" && <Users size={15} className="text-blue-500" />}
                                  {addModalType === "books" && <BookOpen size={15} className="text-neutral-400" />}
                                </div>
                              )}

                              <div className="min-w-0 flex-1">
                                <h4 className="text-xs font-bold text-neutral-900 dark:text-white truncate">
                                  {itemTitle}
                                </h4>
                                {item.artist?.name && (
                                  <p className="text-[11px] text-neutral-500 truncate">{item.artist.name}</p>
                                )}
                                {item.description && (
                                  <p className="text-[11px] text-neutral-500 line-clamp-1">{item.description}</p>
                                )}
                              </div>
                            </div>

                            {/* Quick Add Button */}
                            <button
                              type="button"
                              onClick={() => handleQuickAddItem(item.id)}
                              disabled={isAddingThis || actionLoading}
                              className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold text-white shadow-sm transition-all active:scale-95 disabled:opacity-50 ${buttonColorClasses}`}
                            >
                              {isAddingThis ? (
                                <Loader2 size={12} className="animate-spin" />
                              ) : (
                                <Plus size={12} />
                              )}
                              <span>Ekle</span>
                            </button>
                          </div>
                        );
                      })
                    ) : (
                      <div className="py-12 text-center text-xs text-neutral-400">
                        {modalSearch ? "Aramaya uygun öğe bulunamadı." : "Eklenebilecek tüm öğeler zaten bu koleksiyonda."}
                      </div>
                    )}
                  </div>
                )}
              </ScrollArea>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Collection Confirmation Modal */}
      <AnimatePresence>
        {showDeleteModal && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-950/65 px-4 py-4 backdrop-blur-md sm:items-center sm:py-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              setShowDeleteModal(false);
              setDeleteConfirmText("");
            }}
          >
            <motion.div
              className="relative w-full max-w-md rounded-3xl border border-black/10 bg-white p-6 shadow-2xl ring-1 ring-black/5 dark:border-white/10 dark:bg-neutral-950 dark:ring-white/10"
              initial={{ opacity: 0, scale: 0.94, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeleteConfirmText("");
                }}
                aria-label="Modalı kapat"
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl bg-black/5 text-neutral-500 transition-colors hover:bg-black/10 hover:text-neutral-900 dark:bg-white/10 dark:text-neutral-400 dark:hover:bg-white/15 dark:hover:text-white"
              >
                <X size={18} />
              </button>

              <div className="mb-5 flex items-start gap-4 pr-6">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-red-600 ring-8 ring-red-50 dark:bg-red-500/15 dark:text-red-300 dark:ring-red-500/5">
                  <Trash2 size={22} />
                </div>
                <div className="min-w-0">
                  <h2 className="text-xl font-bold leading-tight text-neutral-950 dark:text-white">
                    Koleksiyonu Kalıcı Olarak Sil
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-neutral-600 dark:text-neutral-400">
                    Bu işlem koleksiyonu ve içerisindeki bağlantıları tamamen siler. Bu işlem geri alınamaz.
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-2">
                <label className="text-xs font-semibold text-neutral-600 dark:text-neutral-400">
                  Onaylamak için koleksiyon başlığını yazın:{" "}
                  <span className="rounded-md bg-black/5 px-2 py-0.5 font-mono font-bold text-neutral-900 dark:bg-white/10 dark:text-white">
                    {collection.title}
                  </span>
                </label>
                <input
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder={collection.title}
                  className="w-full rounded-2xl border border-black/5 bg-black/5 px-4 py-3 text-sm font-semibold outline-none transition-colors focus:border-red-500/50 dark:border-white/10 dark:bg-black/20"
                />
              </div>

              <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteModal(false);
                    setDeleteConfirmText("");
                  }}
                  className="rounded-xl bg-black/5 px-4 py-2.5 text-sm font-bold transition-colors hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/15"
                >
                  Vazgeç
                </button>
                <button
                  type="button"
                  onClick={handleDeleteCollection}
                  disabled={deleteConfirmText.trim().toLowerCase() !== collection.title.trim().toLowerCase() || actionLoading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {actionLoading ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
                  Koleksiyonu Sil
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}