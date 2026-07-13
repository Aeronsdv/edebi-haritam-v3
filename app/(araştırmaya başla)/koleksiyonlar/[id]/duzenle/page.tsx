"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import BackButton from "@/components/BackButton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import { CircleAlert, Search, Plus, Trash2, Check, X, Users } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { BannerUploadSection } from "@/components/BannerUploadSection";

interface Collection {
  id: string;
  title: string;
  description: string;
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
    description: string;
  }>;
  artists: Array<{
    id: string;
    name: string;
  }>;
  books: Array<{
    id: string;
    name: string;
  }>;
}

interface AvailableItem {
  id: string;
  title?: string;
  name?: string;
  description?: string;
  artist?: {
    name: string;
  };
}

export default function CollectionEditPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const [collection, setCollection] = useState<Collection | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [availableRoutes, setAvailableRoutes] = useState<AvailableItem[]>([]);
  const [availableArtists, setAvailableArtists] = useState<AvailableItem[]>([]);
  const [availableBooks, setAvailableBooks] = useState<AvailableItem[]>([]);
  
  // Selection states for batch operations
  const [selectedRoutes, setSelectedRoutes] = useState<Set<string>>(new Set());
  const [selectedArtists, setSelectedArtists] = useState<Set<string>>(new Set());
  const [selectedBooks, setSelectedBooks] = useState<Set<string>>(new Set());
  
  // Search states
  const [routeSearch, setRouteSearch] = useState("");
  const [artistSearch, setArtistSearch] = useState("");
  const [bookSearch, setBookSearch] = useState("");
  
  const [formData, setFormData] = useState({
    title: "",
    description: "",
  });

  // Collaborator management states
  const [collabSearch, setCollabSearch] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchingUsers, setSearchingUsers] = useState(false);
  const [addingCollab, setAddingCollab] = useState(false);

  const collectionId = params.id as string;

  useEffect(() => {
    if (status === "loading") return;
    
    if (!session?.user?.id) {
      router.push("/koleksiyonlar");
      return;
    }

    fetchCollection();
    fetchAvailableItems();
  }, [session, status, collectionId]);

  const fetchCollection = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/collections/${collectionId}`);
      
      if (!response.ok) {
        throw new Error("Koleksiyon yüklenemedi");
      }
      
      const data = await response.json();
      
      // Yetki kontrolü: Sadece sahibi veya işbirlikçiler düzenleme yapabilir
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

  const fetchAvailableItems = async () => {
    try {
      const [routesRes, artistsRes, booksRes] = await Promise.all([
        fetch(`/api/collections/${collectionId}/available?type=routes`),
        fetch(`/api/collections/${collectionId}/available?type=artists`),
        fetch(`/api/collections/${collectionId}/available?type=books`)
      ]);

      if (routesRes.ok) {
        const routes = await routesRes.json();
        setAvailableRoutes(routes);
      }
      if (artistsRes.ok) {
        const artists = await artistsRes.json();
        setAvailableArtists(artists);
      }
      if (booksRes.ok) {
        const books = await booksRes.json();
        setAvailableBooks(books);
      }
    } catch (error) {
      console.error("Mevcut öğeler yüklenirken hata:", error);
    }
  };

  // İşbirlikçi arama debounced effect
  useEffect(() => {
    const searchUsers = async () => {
      if (!collabSearch.trim()) {
        setSearchResults([]);
        return;
      }
      setSearchingUsers(true);
      try {
        const response = await fetch(`/api/users?q=${encodeURIComponent(collabSearch)}`);
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.data?.users && collection) {
            const currentCollabIds = new Set(collection.collaborators?.map(c => c.id) || []);
            const filtered = data.data.users.filter((u: any) => 
              u.id !== collection.userId && !currentCollabIds.has(u.id)
            );
            setSearchResults(filtered);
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
    }, 400);

    return () => clearTimeout(delayDebounce);
  }, [collabSearch, collection]);

  const handleAddCollaborator = async (targetUser: any) => {
    setAddingCollab(true);
    try {
      const response = await fetch(`/api/collections/${collectionId}/collaborators`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: targetUser.id })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "İşbirlikçi eklenemedi");
      }

      toast({
        title: "Başarılı",
        description: `${targetUser.name || targetUser.email} işbirlikçi olarak eklendi.`,
      });

      setCollabSearch("");
      setSearchResults([]);
      await fetchCollection();
    } catch (error) {
      toast({
        title: "Hata",
        description: error instanceof Error ? error.message : "Bir hata oluştu",
        variant: "destructive",
      });
    } finally {
      setAddingCollab(false);
    }
  };

  const handleRemoveCollaborator = async (targetUserId: string, name: string) => {
    const isSelf = targetUserId === session?.user?.id;
    if (!confirm(isSelf ? "Bu koleksiyondaki iş birliğinizden ayrılmak istediğinize emin misiniz?" : `"${name}" kullanıcısını işbirlikçilerden çıkarmak istediğinize emin misiniz?`)) {
      return;
    }

    setActionLoading(true);
    try {
      const response = await fetch(`/api/collections/${collectionId}/collaborators?userId=${targetUserId}`, {
        method: "DELETE"
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "İşbirlikçi çıkarılamadı");
      }

      toast({
        title: "Başarılı",
        description: isSelf ? "Koleksiyondan ayrıldınız." : "İşbirlikçi çıkarıldı.",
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
    const banner = data.get("banner") as string || "";
    const bannerPosition = data.get("bannerPosition") as string || "50";

    try {
      const response = await fetch(`/api/collections/${collectionId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...formData,
          banner,
          bannerPosition
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Koleksiyon güncellenemedi");
      }

      toast({
        title: "Başarılı",
        description: "Değişiklikler kaydedildi",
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

  const handleDeleteCollection = async () => {
    if (!confirm("Bu koleksiyonu silmek istediğinizden emin misiniz?")) {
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
        description: "Koleksiyon silindi",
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

  const handleAddItem = async (type: string, itemId: string) => {
    setActionLoading(true);

    try {
      const response = await fetch(`/api/collections/${collectionId}/items`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ type, itemId }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Öğe eklenemedi");
      }

      toast({
        title: "Başarılı",
        description: "Değişiklikler kaydedildi",
      });

      await fetchCollection();
      await fetchAvailableItems();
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

  const handleRemoveItem = async (type: string, itemId: string) => {
    // Optimistic UI update - immediately remove from UI
    if (collection) {
      const updatedCollection = { ...collection };
      switch(type) {
        case 'route':
          updatedCollection.routes = updatedCollection.routes.filter(r => r.id !== itemId);
          break;
        case 'artist':
          updatedCollection.artists = updatedCollection.artists.filter(a => a.id !== itemId);
          break;
        case 'book':
          updatedCollection.books = updatedCollection.books.filter(b => b.id !== itemId);
          break;
      }
      setCollection(updatedCollection);
    }

    setActionLoading(true);

    try {
      const response = await fetch(`/api/collections/${collectionId}/items?type=${type}&itemId=${itemId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        // Revert optimistic update on error
        await fetchCollection();
        const errorData = await response.json();
        throw new Error(errorData.error || "Öğe çıkarılamadı");
      }

      toast({
        title: "Başarılı",
        description: "Öğe başarıyla çıkarıldı",
      });

      // Refresh available items to show the removed item as available again
      await fetchAvailableItems();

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

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Batch operation functions
  const handleBatchAdd = async (type: 'routes' | 'artists' | 'books') => {
    setActionLoading(true);
    let selectedIds: Set<string>;
    
    switch(type) {
      case 'routes':
        selectedIds = selectedRoutes;
        break;
      case 'artists':
        selectedIds = selectedArtists;
        break;
      case 'books':
        selectedIds = selectedBooks;
        break;
    }

    if (selectedIds.size === 0) {
      toast({
        title: "Uyarı",
        description: "Lütfen en az bir öğe seçin",
        variant: "destructive",
      });
      setActionLoading(false);
      return;
    }

    // Optimistic UI update - immediately add to collection
    if (collection) {
      const updatedCollection = { ...collection };
      switch(type) {
        case 'routes':
          const routesToAdd = availableRoutes.filter(r => selectedIds.has(r.id)).map(r => ({
            id: r.id,
            title: r.title || '',
            description: r.description || ''
          }));
          updatedCollection.routes = [...updatedCollection.routes, ...routesToAdd];
          break;
        case 'artists':
          const artistsToAdd = availableArtists.filter(a => selectedIds.has(a.id)).map(a => ({
            id: a.id,
            name: a.name || ''
          }));
          updatedCollection.artists = [...updatedCollection.artists, ...artistsToAdd];
          break;
        case 'books':
          const booksToAdd = availableBooks.filter(b => selectedIds.has(b.id)).map(b => ({
            id: b.id,
            name: b.name || ''
          }));
          updatedCollection.books = [...updatedCollection.books, ...booksToAdd];
          break;
      }
      setCollection(updatedCollection);
    }

    // Clear selections immediately
    switch(type) {
      case 'routes':
        setSelectedRoutes(new Set());
        break;
      case 'artists':
        setSelectedArtists(new Set());
        break;
      case 'books':
        setSelectedBooks(new Set());
        break;
    }

    try {
      const promises = Array.from(selectedIds).map(itemId => 
        fetch(`/api/collections/${collectionId}/items`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ 
            type: type.slice(0, -1), // Remove 's' from the end
            itemId 
          }),
        })
      );

      await Promise.all(promises);

      toast({
        title: "Başarılı",
        description: `${selectedIds.size} öğe başarıyla eklendi`,
      });

      // Refresh available items to remove the added items from available list
      await fetchAvailableItems();

    } catch (error) {
      // Revert optimistic update on error
      await fetchCollection();
      toast({
        title: "Hata",
        description: "Öğeler eklenirken bir hata oluştu",
        variant: "destructive",
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleItemSelection = (type: 'routes' | 'artists' | 'books', itemId: string, isSelected: boolean) => {
    let setFunction: React.Dispatch<React.SetStateAction<Set<string>>>;
    
    switch(type) {
      case 'routes':
        setFunction = setSelectedRoutes;
        break;
      case 'artists':
        setFunction = setSelectedArtists;
        break;
      case 'books':
        setFunction = setSelectedBooks;
        break;
    }

    setFunction(prev => {
      const newSet = new Set(prev);
      if (isSelected) {
        newSet.add(itemId);
      } else {
        newSet.delete(itemId);
      }
      return newSet;
    });
  };

  // Filter functions
  const getFilteredRoutes = () => {
    return availableRoutes.filter(route => 
      route.title?.toLowerCase().includes(routeSearch.toLowerCase()) ||
      route.description?.toLowerCase().includes(routeSearch.toLowerCase())
    );
  };

  const getFilteredArtists = () => {
    return availableArtists.filter(artist => 
      artist.name?.toLowerCase().includes(artistSearch.toLowerCase())
    );
  };

  const getFilteredBooks = () => {
    return availableBooks.filter(book => 
      book.name?.toLowerCase().includes(bookSearch.toLowerCase()) ||
      book.artist?.name?.toLowerCase().includes(bookSearch.toLowerCase())
    );
  };

  if (status === "loading" || loading) {
    return (
      <div className="pb-24">
        <section id="hero" className="flex flex-col mx-auto items-center justify-center max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 max-2xl:mt-20">
          <div className="w-full">
            {/* Header skeleton */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-4">
                <Skeleton className="h-9 w-9 rounded-xl" />
                <Skeleton className="h-10 w-64 rounded-xl" />
              </div>
              <Skeleton className="h-9 w-36 rounded-3xl lg:hidden" />
            </div>

            {/* Tabs skeleton */}
            <div className="flex items-center justify-between mb-4">
              <Skeleton className="h-12 w-80 rounded-3xl max-md:w-full" />
              <Skeleton className="h-9 w-36 rounded-3xl max-md:hidden" />
            </div>

            {/* Card skeleton */}
            <div className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-xl p-6 space-y-6">
              <div className="space-y-1">
                <Skeleton className="h-6 w-48 rounded-lg" />
                <Skeleton className="h-4 w-64 rounded-lg" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-16 rounded-lg" />
                <Skeleton className="h-10 w-full rounded-xl" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-20 rounded-lg" />
                <Skeleton className="h-24 w-full rounded-xl" />
              </div>
              <Skeleton className="h-10 w-28 rounded-xl" />
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (!collection) {
    return (
      <div className="container mx-auto px-5 lg:-mt-20">
        <div className="dark:bg-red-500/20 bg-red-100 border-2 dark:border-red-500/20 border-red-100 dark:text-red-400 text-red-700 px-4 py-3 rounded-xl text-medium flex items-center gap-1">
          <CircleAlert size={20} />
          Koleksiyon bulunamadı
        </div>
      </div>
    );
  }

  const isOwner = session?.user?.id === collection.userId;

  return (
    <div className="pb-24">
      <section id="hero" className="flex flex-col mx-auto items-center justify-center max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 max-2xl:mt-20">
        <div className="w-full">        
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <BackButton />
              <h4 className="text-4xl font-semibold dark:text-white">{collection.title}</h4>
            </div>
            {isOwner && (
              <Button 
                onClick={handleDeleteCollection}
                className="!bg-red-500 text-white font-medium rounded-3xl lg:hidden hover:scale-105 active:scale-95 active:rounded-3xl transition-all"
                disabled={actionLoading}
              >
                {actionLoading ? "Siliniyor..." : "Koleksiyonu Sil"}
              </Button>
            )}
          </div>

          <Tabs defaultValue="details" className="w-full">
            <div className="flex items-center justify-between mb-4">
              <TabsList className="dark:bg-white/5 bg-black/5 p-2 rounded-3xl border-2 dark:border-white/5 border-black/5 max-md:w-full max-md:justify-between">
                <TabsTrigger value="details" className="data-[state=active]:bg-blue-600 dark:text-white data-[state=active]:text-white hover:scale-105 active:scale-95 active:rounded-3xl transition-all">Detaylar</TabsTrigger>
                <TabsTrigger value="routes" className="data-[state=active]:bg-blue-600 dark:text-white data-[state=active]:text-white hover:scale-105 active:scale-95 active:rounded-3xl transition-all">Rotalar</TabsTrigger>
                <TabsTrigger value="artists" className="data-[state=active]:bg-blue-600 dark:text-white data-[state=active]:text-white hover:scale-105 active:scale-95 active:rounded-3xl transition-all">Sanatçılar</TabsTrigger>
                <TabsTrigger value="books" className="data-[state=active]:bg-blue-600 dark:text-white data-[state=active]:text-white hover:scale-105 active:scale-95 active:rounded-3xl transition-all">Eserler</TabsTrigger>
                <TabsTrigger value="collaborators" className="data-[state=active]:bg-blue-600 dark:text-white data-[state=active]:text-white hover:scale-105 active:scale-95 active:rounded-3xl transition-all">İşbirlikçiler</TabsTrigger>
              </TabsList>
              {isOwner && (
                <Button 
                  onClick={handleDeleteCollection}
                  className="!bg-red-500 text-white font-medium rounded-3xl max-md:hidden hover:scale-105 active:scale-95 active:rounded-3xl transition-all"
                  disabled={actionLoading}
                >
                  {actionLoading ? "Siliniyor..." : "Koleksiyonu Sil"}
                </Button>
              )}
            </div>

            <TabsContent value="details" className="mt-4">
              <Card className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
                <CardHeader>
                  <CardTitle>Koleksiyon Detayları</CardTitle>
                  <CardDescription>Koleksiyon bilgilerini düzenleyin</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleUpdateCollection} className="space-y-4">
                    <div className="space-y-2 flex flex-col">
                      <label htmlFor="title" className="text-sm font-medium dark:text-white">
                        Başlık
                      </label>
                      <Input
                        id="title"
                        name="title"
                        value={formData.title}
                        onChange={handleInputChange}
                        required
                        maxLength={30}
                        className="dark:bg-white/5 bg-black/5 dark:text-neutral-400 text-neutral-500 rounded-xl"
                        disabled={actionLoading}
                      />
                    </div>

                    <div className="space-y-2 flex flex-col">
                      <label htmlFor="description" className="text-sm font-medium dark:text-white">
                        Açıklama
                      </label>
                      <Textarea
                        id="description"
                        name="description"
                        value={formData.description}
                        onChange={handleInputChange}
                        rows={4}
                        maxLength={300}
                        className="dark:bg-white/5 bg-black/5 dark:text-neutral-400 text-neutral-500 rounded-xl"
                        disabled={actionLoading}
                      />
                    </div>

                    <div className="space-y-2 flex flex-col">
                      <label className="text-sm font-medium dark:text-white">
                        Kapak Fotoğrafı
                      </label>
                      <BannerUploadSection
                        userId={collection.id}
                        entityType="collection"
                        currentBanner={collection.banner}
                        currentBannerPosition={collection.bannerPosition ? Number(collection.bannerPosition) : 50}
                      />
                    </div>

                    <Button 
                      type="submit" 
                      className="!bg-blue-600 hover:!bg-blue-700 text-white rounded-xl hover:scale-105 active:scale-95 active:rounded-3xl transition-all"
                      disabled={actionLoading}
                    >
                      {actionLoading ? "Güncelleniyor..." : "Güncelle"}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="routes" className="mt-4">
              <div className="grid lg:grid-cols-2 gap-6">
                {/* Current Routes */}
                <Card className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      Koleksiyondaki Rotalar
                    </CardTitle>
                    <CardDescription>Şu anda koleksiyonda bulunan rotalar</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {collection.routes.length > 0 ? (
                        collection.routes.map((route) => (
                          <div key={route.id} className="flex items-center justify-between p-4 dark:bg-white/5 bg-black/5 rounded-xl">
                            <div className="flex-1">
                              <h3 className="dark:text-white font-medium">{route.title}</h3>
                              {route.description && (
                                <p className="dark:text-neutral-400 text-neutral-500 text-sm mt-1">{route.description}</p>
                              )}
                            </div>
                            <Button 
                              onClick={() => handleRemoveItem('route', route.id)}
                              className="dark:!bg-red-500/20 !bg-red-200 !text-red-700 dark:!text-red-400 border-0 h-8 px-3 rounded-xl hover:scale-105 active:scale-95 active:rounded-3xl transition-all"
                              disabled={actionLoading}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-8">
                          <p className="dark:text-neutral-400 text-neutral-500">Henüz rota eklenmemiş</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Available Routes to Add */}
                <Card className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      Eklenebilir Rotalar
                    </CardTitle>
                    <CardDescription>Koleksiyona eklemek için rotalar seçin</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {/* Search */}
                      <div className="relative">
                        <Search className="absolute left-3 top-3 w-4 h-4 dark:text-white" />
                        <Input
                          placeholder="Rota ara..."
                          value={routeSearch}
                          onChange={(e) => setRouteSearch(e.target.value)}
                          className="pl-10 dark:bg-white/5 bg-black/5 rounded-xl"
                        />
                      </div>

                      {/* Selection Actions */}
                      {selectedRoutes.size > 0 && (
                        <div className="flex items-center justify-between p-3 dark:bg-blue-500/20 bg-blue-200 rounded-xl">
                          <span className="dark:text-blue-400 text-blue-700 font-medium">
                            {selectedRoutes.size} rota seçildi
                          </span>
                          <div className="flex gap-2">
                            <Button
                              onClick={() => setSelectedRoutes(new Set())}
                              className="dark:!text-blue-400 dark:!bg-blue-500/20 !text-blue-700 !bg-blue-100 border-0 h-8 px-3 hover:scale-105 active:scale-95 active:rounded-3xl transition-all"
                            >
                              <X className="w-4 h-4" />
                            </Button>
                            <Button
                              onClick={() => handleBatchAdd('routes')}
                              disabled={actionLoading}
                              className="!bg-blue-500 hover:!bg-blue-600 text-white border-0 h-8 px-3 hover:scale-105 active:scale-95 active:rounded-3xl transition-all"
                            >
                              {actionLoading ? "Ekleniyor..." : "Ekle"}
                            </Button>
                          </div>
                        </div>
                      )}

                      {/* Routes List */}
                      <ScrollArea className="h-[220px]">
                      <div className="space-y-2 px-3">
                        {getFilteredRoutes().length > 0 ? (
                          getFilteredRoutes().map((route) => (
                            <div 
                              key={route.id} 
                              className={`p-3 rounded-xl cursor-pointer transition-all ${
                                selectedRoutes.has(route.id)
                                  ? 'dark:bg-blue-500/20 bg-blue-200 hover:scale-105 active:scale-95 active:rounded-3xl transition-all'
                                  : 'dark:bg-white/5 bg-black/5 hover:dark:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all'
                              }`}
                              onClick={() => handleItemSelection('routes', route.id, !selectedRoutes.has(route.id))}
                            >
                              <div className="flex items-center gap-3">
                                <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                                  selectedRoutes.has(route.id) 
                                    ? 'bg-blue-500 border-blue-500' 
                                    : 'border-neutral-400'
                                }`}>
                                  {selectedRoutes.has(route.id) && (
                                    <Check className="w-3 h-3 text-white" />
                                  )}
                                </div>
                                <div className="flex-1">
                                  <h3 className="dark:text-white font-medium text-sm">{route.title}</h3>
                                  {route.description && (
                                    <p className="dark:text-neutral-400 text-neutral-500 text-xs mt-1">{route.description}</p>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="text-center py-8">
                            <p className="dark:text-neutral-400 text-neutral-500">
                              {routeSearch ? "Arama kriterinize uygun rota bulunamadı" : "Eklenebilir rota bulunamadı"}
                            </p>
                          </div>
                        )}
                      </div>                      </ScrollArea>                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="artists" className="mt-4">
              <div className="grid lg:grid-cols-2 gap-6">
                {/* Current Artists */}
                <Card className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      Koleksiyondaki Sanatçılar
                    </CardTitle>
                    <CardDescription>Şu anda koleksiyonda bulunan sanatçılar</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {collection.artists.length > 0 ? (
                        collection.artists.map((artist) => (
                          <div key={artist.id} className="flex items-center justify-between p-4 dark:bg-white/5 bg-black/5 rounded-xl">
                            <div className="flex-1">
                              <h3 className="dark:text-white font-medium">{artist.name}</h3>
                            </div>
                            <Button 
                              onClick={() => handleRemoveItem('artist', artist.id)}
                              className="dark:!bg-red-500/15 !bg-red-200 dark:!text-red-400 !text-red-700 rounded-xl border-0 h-8 px-3 hover:scale-105 active:scale-95 active:rounded-3xl transition-all"
                              disabled={actionLoading}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-8">
                          <p className="dark:text-neutral-400 text-neutral-500">Henüz sanatçı eklenmemiş</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Available Artists to Add */}
                <Card className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      Eklenebilir Sanatçılar
                    </CardTitle>
                    <CardDescription>Koleksiyona eklemek için sanatçılar seçin</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {/* Search */}
                      <div className="relative">
                        <Search className="absolute left-3 top-3 w-4 h-4 dark:text-white" />
                        <Input
                          placeholder="Sanatçı ara..."
                          value={artistSearch}
                          onChange={(e) => setArtistSearch(e.target.value)}
                          className="pl-10 dark:bg-white/5 bg-black/5 rounded-xl"
                        />
                      </div>

                      {/* Selection Actions */}
                      {selectedArtists.size > 0 && (
                        <div className="flex items-center justify-between p-3 dark:bg-blue-500/20 bg-blue-200 rounded-xl">
                          <span className="dark:text-blue-500 text-blue-700 font-medium">
                            {selectedArtists.size} sanatçı seçildi
                          </span>
                          <div className="flex gap-2">
                            <Button
                              onClick={() => setSelectedArtists(new Set())}
                              className="dark:!bg-blue-500/15 !bg-blue-100 dark:!text-blue-500 !text-blue-700 border-0 h-8 px-3 hover:scale-105 active:scale-95 active:rounded-3xl transition-all"
                            >
                              <X className="w-4 h-4" />
                            </Button>
                            <Button
                              onClick={() => handleBatchAdd('artists')}
                              disabled={actionLoading}
                              className="dark:!bg-blue-500 !bg-blue-500 hover:dark:!bg-blue-600 hover:!bg-blue-600 text-white border-0 h-8 px-3 hover:scale-105 active:scale-95 active:rounded-3xl transition-all"
                            >
                              {actionLoading ? "Ekleniyor..." : "Ekle"}
                            </Button>
                          </div>
                        </div>
                      )}

                      {/* Artists List */}
                      <ScrollArea className="h-[220px]">
                      <div className="space-y-2 px-3">
                        {getFilteredArtists().length > 0 ? (
                          getFilteredArtists().map((artist) => (
                            <div 
                              key={artist.id} 
                              className={`p-3 rounded-xl cursor-pointer transition-all ${
                                selectedArtists.has(artist.id)
                                  ? 'dark:bg-blue-500/20 bg-blue-200 hover:scale-105 active:scale-95 active:rounded-3xl transition-all'
                                  : 'dark:bg-white/5 bg-black/5 hover:dark:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all'
                              }`}
                              onClick={() => handleItemSelection('artists', artist.id, !selectedArtists.has(artist.id))}
                            >
                              <div className="flex items-center gap-3">
                                <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                                  selectedArtists.has(artist.id) 
                                    ? 'bg-blue-500 border-blue-500' 
                                    : 'border-neutral-400'
                                }`}>
                                  {selectedArtists.has(artist.id) && (
                                    <Check className="w-3 h-3 text-white" />
                                  )}
                                </div>
                                <div className="flex-1">
                                  <h3 className="dark:text-white font-medium text-sm">{artist.name}</h3>
                                </div>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="text-center py-8">
                            <p className="dark:text-neutral-400 text-neutral-500">
                              {artistSearch ? "Arama kriterinize uygun sanatçı bulunamadı" : "Eklenebilir sanatçı bulunamadı"}
                            </p>
                          </div>
                        )}
                      </div>                     
                    </ScrollArea>                    
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="books" className="mt-4">
              <div className="grid lg:grid-cols-2 gap-6">
                {/* Current Books */}
                <Card className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      Koleksiyondaki Eserler
                    </CardTitle>
                    <CardDescription>Şu anda koleksiyonda bulunan eserler</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {collection.books.length > 0 ? (
                        collection.books.map((book) => (
                          <div key={book.id} className="flex items-center justify-between p-4 dark:bg-white/5 bg-black/5 rounded-xl">
                            <div className="flex-1">
                              <h3 className="dark:text-white font-medium">{book.name}</h3>
                            </div>
                            <Button 
                              onClick={() => handleRemoveItem('book', book.id)}
                              className="dark:!bg-red-500/20 !bg-red-200 !text-red-700 dark:!text-red-400 rounded-xl border-0 h-8 px-3 hover:scale-105 active:scale-95 active:rounded-3xl transition-all"
                              disabled={actionLoading}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-8">
                          <p className="dark:text-neutral-400 text-neutral-500">Henüz eser eklenmemiş</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Available Books to Add */}
                <Card className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      Eklenebilir Eserler
                    </CardTitle>
                    <CardDescription>Koleksiyona eklemek için eserler seçin</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {/* Search */}
                      <div className="relative">
                        <Search className="absolute left-3 top-3 w-4 h-4 dark:text-white" />
                        <Input
                          placeholder="Eser ara..."
                          value={bookSearch}
                          onChange={(e) => setBookSearch(e.target.value)}
                          className="pl-10 dark:bg-white/5 bg-black/5 rounded-xl"
                        />
                      </div>

                      {/* Selection Actions */}
                      {selectedBooks.size > 0 && (
                        <div className="flex items-center justify-between p-3 dark:bg-blue-500/20 bg-blue-200 rounded-xl">
                          <span className="dark:text-blue-500 text-blue-700 font-medium">
                            {selectedBooks.size} eser seçildi
                          </span>
                          <div className="flex gap-2">
                            <Button
                              onClick={() => setSelectedBooks(new Set())}
                              className="dark:!text-blue-400 !text-blue-700 dark:!bg-blue-500/20 !bg-blue-100 border-0 h-8 px-3 hover:scale-105 active:scale-95 active:rounded-3xl transition-all"
                            >
                              <X className="w-4 h-4" />
                            </Button>
                            <Button
                              onClick={() => handleBatchAdd('books')}
                              disabled={actionLoading}
                              className="!bg-blue-500 hover:!bg-blue-600 text-white border-0 h-8 px-3 hover:scale-105 active:scale-95 active:rounded-3xl transition-all"
                            >
                              {actionLoading ? "Ekleniyor..." : "Ekle"}
                            </Button>
                          </div>
                        </div>
                      )}

                      {/* Books List */}
                      <ScrollArea className="h-[220px]">
                      <div className="space-y-2 px-3">
                        {getFilteredBooks().length > 0 ? (
                          getFilteredBooks().map((book) => (
                            <div 
                              key={book.id} 
                              className={`p-3 rounded-xl cursor-pointer transition-all ${
                                selectedBooks.has(book.id)
                                  ? 'dark:bg-blue-500/20 bg-blue-200 hover:scale-105 active:scale-95 active:rounded-3xl transition-all'
                                  : 'dark:bg-white/5 bg-black/5 hover:dark:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all'
                              }`}
                              onClick={() => handleItemSelection('books', book.id, !selectedBooks.has(book.id))}
                            >
                              <div className="flex items-center gap-3">
                                <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                                  selectedBooks.has(book.id) 
                                    ? 'bg-blue-500 border-blue-500' 
                                    : 'border-neutral-400'
                                }`}>
                                  {selectedBooks.has(book.id) && (
                                    <Check className="w-3 h-3 text-white" />
                                  )}
                                </div>
                                <div className="flex-1">
                                  <h3 className="dark:text-white font-medium text-sm">{book.name}</h3>
                                  {book.artist?.name && (
                                    <p className="dark:text-neutral-400 text-neutral-500 text-xs mt-1">{book.artist.name}</p>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="text-center py-8">
                            <p className="dark:text-neutral-400 text-neutral-500">
                              {bookSearch ? "Arama kriterinize uygun eser bulunamadı" : "Eklenebilir eser bulunamadı"}
                            </p>
                          </div>
                        )}
                      </div>                      </ScrollArea>                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="collaborators" className="mt-4">
              <div className="grid lg:grid-cols-2 gap-6">
                {/* Mevcut İşbirlikçiler */}
                <Card className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Users className="w-5 h-5 text-blue-500" />
                      Mevcut İşbirlikçiler
                    </CardTitle>
                    <CardDescription>Bu koleksiyonu düzenleme yetkisine sahip kullanıcılar</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {/* Sahibi Göster */}
                      <div className="flex items-center justify-between p-4 dark:bg-white/5 bg-black/5 rounded-xl border border-dashed border-blue-500/30">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-blue-500/10 text-blue-500 flex items-center justify-center font-bold text-sm">
                            {collection.user?.name?.[0]?.toUpperCase() || 'S'}
                          </div>
                          <div>
                            <h3 className="dark:text-white font-medium text-sm">
                              {collection.user?.name || "Bilinmeyen Kullanıcı"}
                            </h3>
                            <p className="text-xs text-blue-500 font-semibold">Koleksiyon Sahibi</p>
                          </div>
                        </div>
                      </div>

                      {/* İşbirlikçileri Listele */}
                      {collection.collaborators && collection.collaborators.length > 0 ? (
                        collection.collaborators.map((collab) => {
                          const isMe = collab.id === session?.user?.id;
                          return (
                            <div key={collab.id} className="flex items-center justify-between p-4 dark:bg-white/5 bg-black/5 rounded-xl">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-neutral-500/10 text-neutral-500 flex items-center justify-center font-bold text-sm">
                                  {collab.name?.[0]?.toUpperCase() || collab.email?.[0]?.toUpperCase() || 'İ'}
                                </div>
                                <div>
                                  <h3 className="dark:text-white font-medium text-sm">
                                    {collab.name || collab.email}
                                  </h3>
                                  {collab.name && (
                                    <p className="text-xs dark:text-neutral-400 text-neutral-500">{collab.email}</p>
                                  )}
                                </div>
                              </div>
                              
                              {/* Sadece sahibi başkasını silebilir, ya da işbirlikçinin kendisi ayrılabilir */}
                              {(isOwner || isMe) && (
                                <Button 
                                  onClick={() => handleRemoveCollaborator(collab.id, collab.name || collab.email || '')}
                                  className="dark:!bg-red-500/15 !bg-red-200 dark:!text-red-400 !text-red-700 rounded-xl border-0 h-8 px-3 hover:scale-105 active:scale-95 active:rounded-3xl transition-all text-xs"
                                  disabled={actionLoading}
                                >
                                  {isMe ? "Ayrıl" : "Kaldır"}
                                </Button>
                              )}
                            </div>
                          );
                        })
                      ) : (
                        <div className="text-center py-8">
                          <p className="dark:text-neutral-400 text-neutral-500 text-sm">Henüz işbirlikçi eklenmemiş</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* İşbirlikçi Ekle (Sadece Sahip Görebilir) */}
                <Card className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      İşbirlikçi Davet Et
                    </CardTitle>
                    <CardDescription>
                      {isOwner 
                        ? "Koleksiyona yeni işbirlikçiler eklemek için arayın" 
                        : "Yeni işbirlikçi ekleme yetkisi yalnızca koleksiyon sahibindedir"}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {isOwner ? (
                      <div className="space-y-4">
                        {/* Search */}
                        <div className="relative">
                          <Search className="absolute left-3 top-3 w-4 h-4 dark:text-white" />
                          <Input
                            placeholder="Kullanıcı adı veya e-posta ile ara..."
                            value={collabSearch}
                            onChange={(e) => setCollabSearch(e.target.value)}
                            className="pl-10 dark:bg-white/5 bg-black/5 rounded-xl"
                            disabled={addingCollab}
                          />
                        </div>

                        {/* Search Results */}
                        <ScrollArea className="h-[220px]">
                          <div className="space-y-2 px-1">
                            {searchingUsers ? (
                              <div className="text-center py-8">
                                <p className="dark:text-neutral-400 text-neutral-500 text-sm animate-pulse">Aranıyor...</p>
                              </div>
                            ) : searchResults.length > 0 ? (
                              searchResults.map((user) => (
                                <div key={user.id} className="flex items-center justify-between p-3 dark:bg-white/5 bg-black/5 rounded-xl">
                                  <div>
                                    <h3 className="dark:text-white font-medium text-sm">{user.name}</h3>
                                    <p className="text-xs dark:text-neutral-400 text-neutral-500">{user.email}</p>
                                  </div>
                                  <Button
                                    onClick={() => handleAddCollaborator(user)}
                                    disabled={addingCollab}
                                    className="!bg-blue-600 hover:!bg-blue-700 text-white border-0 h-8 px-3 rounded-xl hover:scale-105 active:scale-95 active:rounded-3xl transition-all text-xs"
                                  >
                                    Ekle
                                  </Button>
                                </div>
                              ))
                            ) : (
                              <div className="text-center py-8">
                                <p className="dark:text-neutral-400 text-neutral-500 text-xs">
                                  {collabSearch ? "Kullanıcı bulunamadı" : "Aramak için yazın..."}
                                </p>
                              </div>
                            )}
                          </div>
                        </ScrollArea>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-12 text-center">
                        <Users className="w-12 h-12 text-neutral-400 mb-2 opacity-50" />
                        <p className="dark:text-neutral-400 text-neutral-500 text-sm">
                          Yalnızca koleksiyon sahibi yeni işbirlikçiler ekleyebilir.
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </section>
    </div>
  );
}