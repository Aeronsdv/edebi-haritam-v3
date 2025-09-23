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

interface Collection {
  id: string;
  title: string;
  description: string;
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
  const [formData, setFormData] = useState({
    title: "",
    description: "",
  });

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

    try {
      const response = await fetch(`/api/collections/${collectionId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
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
    setActionLoading(true);

    try {
      const response = await fetch(`/api/collections/${collectionId}/items?type=${type}&itemId=${itemId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Öğe çıkarılamadı");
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

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  if (status === "loading" || loading) {
    return (
      <div className="pb-24">
        <section id="hero" className="flex flex-col mx-auto items-center justify-center max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 max-2xl:mt-20">
          <div className="flex justify-center items-center w-full h-64">
            <p className="text-neutral-400">Yükleniyor...</p>
          </div>
        </section>
      </div>
    );
  }

  if (!collection) {
    return (
      <div className="pb-24">
        <section id="hero" className="flex flex-col mx-auto items-center justify-center max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 max-2xl:mt-20">
          <div className="flex justify-center items-center w-full h-64">
            <p className="text-red-400">Koleksiyon bulunamadı</p>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="pb-24">
      <section id="hero" className="flex flex-col mx-auto items-center justify-center max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 max-2xl:mt-20">
        <div className="w-full">        
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <BackButton />
              <h4 className="text-4xl font-semibold text-white">{collection.title}</h4>
            </div>
          </div>

          <Tabs defaultValue="details" className="w-full">
            <div className="flex items-center justify-between mb-4">
              <TabsList className="bg-white/5 p-2 rounded-3xl border-2 border-white/5">
                <TabsTrigger value="details" className="data-[state=active]:bg-blue-600 text-white data-[state=active]:text-white">Detaylar</TabsTrigger>
                <TabsTrigger value="routes" className="data-[state=active]:bg-blue-600 text-white data-[state=active]:text-white ">Rotalar</TabsTrigger>
                <TabsTrigger value="artists" className="data-[state=active]:bg-blue-600 text-white data-[state=active]:text-white ">Sanatçılar</TabsTrigger>
                <TabsTrigger value="books" className="data-[state=active]:bg-blue-600 text-white data-[state=active]:text-white ">Eserler</TabsTrigger>
              </TabsList>
              <Button 
                onClick={handleDeleteCollection}
                className="dark:bg-red-500/15 dark:text-red-500 dark:hover:bg-red-600 dark:hover:text-white font-medium border-2 border-red-500/15 rounded-3xl"
                disabled={actionLoading}
              >
                {actionLoading ? "Siliniyor..." : "Koleksiyonu Sil"}
              </Button>
            </div>

            <TabsContent value="details" className="mt-4">
              <Card className="bg-white/5 border-2 border-white/5">
                <CardHeader>
                  <CardTitle>Koleksiyon Detayları</CardTitle>
                  <CardDescription>Koleksiyon bilgilerini düzenleyin</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleUpdateCollection} className="space-y-4">
                    <div className="space-y-2 flex flex-col">
                      <label htmlFor="title" className="text-sm font-medium text-white">
                        Başlık
                      </label>
                      <Input
                        id="title"
                        name="title"
                        value={formData.title}
                        onChange={handleInputChange}
                        required
                        maxLength={30}
                        className="bg-white/5 text-neutral-400"
                        disabled={actionLoading}
                      />
                    </div>

                    <div className="space-y-2 flex flex-col">
                      <label htmlFor="description" className="text-sm font-medium text-white">
                        Açıklama
                      </label>
                      <Textarea
                        id="description"
                        name="description"
                        value={formData.description}
                        onChange={handleInputChange}
                        rows={4}
                        maxLength={300}
                        className="bg-white/5 text-neutral-400"
                        disabled={actionLoading}
                      />
                    </div>

                    <Button 
                      type="submit" 
                      className="bg-blue-600 hover:bg-blue-700"
                      disabled={actionLoading}
                    >
                      {actionLoading ? "Güncelleniyor..." : "Güncelle"}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="routes" className="mt-4">
              <Card className="bg-white/5 border-white/5">
                <CardHeader>
                  <CardTitle>Rotalar</CardTitle>
                  <CardDescription>Koleksiyondaki rotalar</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {collection.routes.length > 0 ? (
                      <div className="grid gap-4">                      
                        {collection.routes.map((route) => (
                          <div key={route.id} className="flex items-center justify-between p-4 bg-white/5 rounded-xl border-0">
                            <div className="flex flex-col">
                              <span className="text-white font-medium">{route.title}</span>
                              <span className="text-neutral-400 font-medium">{route.description}</span>
                            </div>

                            <div className="flex gap-2">
                              <Button 
                                onClick={() => handleRemoveItem('route', route.id)}
                                className="bg-red-500/15 text-red-600 hover:bg-red-500 hover:text-white font-medium"
                                disabled={actionLoading}
                              >
                                Sil
                              </Button>
                            </div>
                          </div>                      
                        ))}
                      </div>
                    ) : (
                      <p className="text-neutral-400">Henüz rota eklenmemiş</p>
                    )}

                    {availableRoutes.length > 0 && (
                      <div className="border-t-2 border-white/5 pt-4 mt-4">
                        <div className="flex gap-2">
                          <select 
                            className="flex h-10 w-full rounded-md text-white bg-white/5 border-white/5 px-3 py-2 text-sm"
                            onChange={(e) => {
                              if (e.target.value) {
                                handleAddItem('route', e.target.value);
                                e.target.value = '';
                              }
                            }}
                            disabled={actionLoading}
                          >
                            <option value="" className="text-white bg-neutral-800">Rota seçin...</option>
                            {availableRoutes.map((route) => (
                              <option className="text-white bg-neutral-800" key={route.id} value={route.id}>
                                {route.title}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="artists" className="mt-4">
              <Card className="bg-white/5 border-white/5">
                <CardHeader>
                  <CardTitle>Sanatçılar</CardTitle>
                  <CardDescription>Koleksiyondaki sanatçılar</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {collection.artists.length > 0 ? (
                      <div className="grid gap-4">
                        {collection.artists.map((artist) => (
                          <div key={artist.id} className="flex items-center justify-between p-4 bg-white/5 rounded-xl border-0">
                            <span className="text-white font-medium">{artist.name}</span>
                            <div className="flex gap-2">
                              <Button 
                                onClick={() => handleRemoveItem('artist', artist.id)}
                                className="bg-red-500/15 text-red-600 hover:bg-red-500 hover:text-white font-medium"
                                disabled={actionLoading}
                              >
                                Sil
                              </Button>
                            </div>
                          </div>                      
                        ))}
                      </div>
                    ) : (
                      <p className="text-neutral-400">Henüz sanatçı eklenmemiş</p>
                    )}

                    {availableArtists.length > 0 && (
                      <div className="border-t-2 border-white/5 pt-4 mt-4">
                        <div className="flex gap-2">
                          <select 
                            className="flex h-10 w-full rounded-md text-white bg-white/5 border-white/5 px-3 py-2 text-sm"
                            onChange={(e) => {
                              if (e.target.value) {
                                handleAddItem('artist', e.target.value);
                                e.target.value = '';
                              }
                            }}
                            disabled={actionLoading}
                          >
                            <option className="text-white bg-neutral-800" value="">Sanatçı seçin...</option>
                            {availableArtists.map((artist) => (
                              <option key={artist.id} value={artist.id} className="text-white bg-neutral-800">
                                {artist.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="books" className="mt-4">
              <Card className="bg-white/5 border-white/5">
                <CardHeader>
                  <CardTitle>Eserler</CardTitle>
                  <CardDescription>Koleksiyondaki eserler</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {collection.books.length > 0 ? (
                      <div className="grid gap-4">
                        {collection.books.map((book) => (
                          <div key={book.id} className="flex items-center justify-between p-4 bg-white/5 rounded-xl border-0">
                            <span className="text-white font-medium">{book.name}</span>
                            <div className="flex gap-2">
                              <Button 
                                onClick={() => handleRemoveItem('book', book.id)}
                                className="bg-red-500/15 text-red-600 hover:bg-red-500 hover:text-white font-medium"
                                disabled={actionLoading}
                              >
                                Sil
                              </Button>
                            </div>
                          </div>                      
                        ))}
                      </div>
                    ) : (
                      <p className="text-neutral-400">Henüz eser eklenmemiş</p>
                    )}

                    {availableBooks.length > 0 && (
                      <div className="border-t-2 border-white/5 pt-4 mt-4">
                        <div className="flex gap-2">
                          <select 
                            className="flex h-10 w-full rounded-md text-white bg-white/5 border-white/5 px-3 py-2 text-sm"
                            onChange={(e) => {
                              if (e.target.value) {
                                handleAddItem('book', e.target.value);
                                e.target.value = '';
                              }
                            }}
                            disabled={actionLoading}
                          >
                            <option value="" className="text-white bg-neutral-800">Eser seçin...</option>
                            {availableBooks.map((book) => (                              
                              <option key={book.id} value={book.id} className="text-white bg-neutral-800">
                                {book.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </section>
    </div>
  );
}