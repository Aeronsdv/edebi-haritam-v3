'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useParams } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Link from "next/link";
import { BookOpen, Users, MapPin, Eye, Calendar, User } from "lucide-react";
import Image from "next/image";
import { useViewIncrement } from '@/lib/hooks/useViewIncrement';

interface Collection {
  id: string;
  title: string;
  description: string | null;
  userId: string;
  createdAt: string;
  views: number;
  user: {
    id: string;
    name: string | null;
  };
  routes: Array<{
    id: string;
    title: string;
    description: string | null;
    views: number;
    user: {
      name: string | null;
    };
    _count: {
      markers: number;
    };
  }>;
  artists: Array<{
    id: string;
    name: string;
    image: string | null;
    views: number;
    _count: {
      books: number;
    };
  }>;
  books: Array<{
    id: string;
    name: string;
    image: string | null;
    views: number;
    book_type: string | null;
    artist: {
      name: string;
    };
  }>;
  _count: {
    routes: number;
    artists: number;
    books: number;
  };
}

interface CollectionDetailPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default function CollectionDetailPage({ params }: CollectionDetailPageProps) {
  const [collection, setCollection] = useState<Collection | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { data: session } = useSession();
  const routeParams = useParams();
  const collectionId = routeParams.id as string;
  const { incrementCollectionView } = useViewIncrement();

  useEffect(() => {
    const fetchCollection = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/collections/${collectionId}`);
        
        if (!response.ok) {
          if (response.status === 404) {
            throw new Error('Koleksiyon bulunamadı');
          }
          throw new Error('Koleksiyon bilgileri yüklenirken bir hata oluştu');
        }
        
        const data = await response.json();
        setCollection(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Bir hata oluştu');
      } finally {
        setLoading(false);
      }
    };

    if (collectionId) {
      fetchCollection();
    }
  }, [collectionId]);

  // Sayfa yüklendiğinde görüntülenme sayısını artır
  useEffect(() => {
    const recordView = async () => {
      if (collectionId && session?.user) {
        await incrementCollectionView(collectionId);
      }
    };
    
    recordView();
  }, [collectionId, session, incrementCollectionView]);

  if (loading) {
    return (
      <div className="pb-24">
        <section className="flex flex-col mx-auto max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 max-2xl:mt-20">
          <div className="flex justify-center items-center h-64">
            <div className="loader">Yükleniyor...</div>
          </div>
        </section>
      </div>
    );
  }

  if (error) {
    return (
      <div className="pb-24">
        <section className="flex flex-col mx-auto max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 max-2xl:mt-20">
          <div className="bg-red-500/15 border-2 border-red-500/15 text-red-500 px-4 py-3 rounded-xl">
            {error}
          </div>
        </section>
      </div>
    );
  }

  if (!collection) {
    return (
      <div className="pb-24">
        <section className="flex flex-col mx-auto max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 max-2xl:mt-20">
          <div className="text-center py-10">
            <p className="text-gray-500">Koleksiyon bulunamadı.</p>
          </div>
        </section>
      </div>
    );
  }

  const isOwner = session?.user?.id === collection.userId;

  return (
    <div className="pb-24">
      <section className="flex flex-col mx-auto max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 max-2xl:mt-20">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <div className="flex-1">
            <h1 className="text-4xl font-semibold text-white mb-2">{collection.title}</h1>
            <p className="text-neutral-400 mb-4">{collection.description}</p>
            <div className="flex items-center gap-6 text-sm text-neutral-400">
              <div className="flex items-center gap-2">
                <User size={16} />
                <span>{collection.user.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar size={16} />
                <span>{new Date(collection.createdAt).toLocaleDateString('tr-TR')}</span>
              </div>
              <div className="flex items-center gap-2">
                <Eye size={16} />
                <span>{collection.views} görüntüleme</span>
              </div>
            </div>
          </div>
          {isOwner && (
            <Button asChild className="bg-blue-500/15 text-blue-500 border-0 hover:bg-white/5 hover:text-white">
              <Link href={`/koleksiyonlar/${collection.id}/duzenle`}>Düzenle</Link>
            </Button>
          )}
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="bg-white/5 border-white/5">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-semibold text-white">{collection._count.routes}</p>
                  <p className="text-neutral-400">Rota</p>
                </div>
                <div className="p-3 bg-blue-500/15 rounded-xl">
                  <MapPin className="text-blue-500" size={24} />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white/5 border-white/5">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-semibold text-white">{collection._count.artists}</p>
                  <p className="text-neutral-400">Sanatçı</p>
                </div>
                <div className="p-3 bg-green-500/15 rounded-xl">
                  <Users className="text-green-500" size={24} />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white/5 border-white/5">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-semibold text-white">{collection._count.books}</p>
                  <p className="text-neutral-400">Eser</p>
                </div>
                <div className="p-3 bg-purple-500/15 rounded-xl">
                  <BookOpen className="text-purple-500" size={24} />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Content Tabs */}
        <Tabs defaultValue="routes" className="w-full">
          <TabsList className="bg-white/5 border-white/5 p-1 rounded-xl mb-6">
            <TabsTrigger value="routes" className="text-white data-[state=active]:bg-white/10">
              Rotalar ({collection._count.routes})
            </TabsTrigger>
            <TabsTrigger value="artists" className="text-white data-[state=active]:bg-white/10">
              Sanatçılar ({collection._count.artists})
            </TabsTrigger>
            <TabsTrigger value="books" className="text-white data-[state=active]:bg-white/10">
              Eserler ({collection._count.books})
            </TabsTrigger>
          </TabsList>

          {/* Routes Tab */}
          <TabsContent value="routes">
            {collection.routes.length === 0 ? (
              <div className="text-center py-12">
                <MapPin className="mx-auto mb-4 text-neutral-600" size={48} />
                <p className="text-neutral-400">Bu koleksiyonda henüz rota bulunmuyor.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {collection.routes.map((route) => (
                  <Card key={route.id} className="bg-white/5 border-white/5 hover:bg-white/10 transition-colors">
                    <CardHeader>
                      <CardTitle className="text-lg">{route.title}</CardTitle>
                      <CardDescription>{route.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex justify-between items-center text-sm text-neutral-400 mb-4">
                        <span>{route._count.markers} konum</span>
                        <span>{route.views} görüntüleme</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-neutral-500">
                          {route.user.name} tarafından
                        </span>
                        <Button asChild variant="outline" size="sm" className="bg-blue-500/15 text-blue-500 border-0 hover:bg-white/5 hover:text-white">
                          <Link href={`/harita/rotalar/${route.id}`}>Görüntüle</Link>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Artists Tab */}
          <TabsContent value="artists">
            {collection.artists.length === 0 ? (
              <div className="text-center py-12">
                <Users className="mx-auto mb-4 text-neutral-600" size={48} />
                <p className="text-neutral-400">Bu koleksiyonda henüz sanatçı bulunmuyor.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {collection.artists.map((artist) => (
                  <Card key={artist.id} className="bg-white/5 border-white/5 hover:bg-white/10 transition-colors">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-4 mb-4">
                        {artist.image ? (
                          <div className="relative w-16 h-16 rounded-full overflow-hidden">
                            <Image
                              src={artist.image}
                              alt={artist.name}
                              fill
                              className="object-cover"
                            />
                          </div>
                        ) : (
                          <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center">
                            <Users className="text-white" size={24} />
                          </div>
                        )}
                        <div>
                          <h3 className="text-xl font-semibold text-white">{artist.name}</h3>
                          <p className="text-sm text-neutral-400">{artist._count.books} eser</p>
                        </div>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-neutral-500">
                          {artist.views} görüntüleme
                        </span>
                        <Button asChild variant="outline" size="sm" className="bg-green-500/15 text-green-500 border-0 hover:bg-white/5 hover:text-white">
                          <Link href={`/sanatci/${artist.id}`}>Görüntüle</Link>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Books Tab */}
          <TabsContent value="books">
            {collection.books.length === 0 ? (
              <div className="text-center py-12">
                <BookOpen className="mx-auto mb-4 text-neutral-600" size={48} />
                <p className="text-neutral-400">Bu koleksiyonda henüz eser bulunmuyor.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {collection.books.map((book) => (
                  <Card key={book.id} className="bg-white/5 border-white/5 hover:bg-white/10 transition-colors">
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4 mb-4">
                        {book.image ? (
                          <div className="relative w-16 h-20 rounded-lg overflow-hidden flex-shrink-0">
                            <Image
                              src={book.image}
                              alt={book.name}
                              fill
                              className="object-cover"
                            />
                          </div>
                        ) : (
                          <div className="w-16 h-20 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0">
                            <BookOpen className="text-white" size={20} />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <h3 className="text-lg font-semibold text-white line-clamp-2">{book.name}</h3>
                          <p className="text-sm text-neutral-400 mb-2">{book.artist.name}</p>
                          {book.book_type && (
                            <span className="inline-block px-2 py-1 text-xs bg-white/10 text-neutral-300 rounded-full">
                              {book.book_type}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-neutral-500">
                          {book.views} görüntüleme
                        </span>
                        <Button asChild variant="outline" size="sm" className="bg-purple-500/15 text-purple-500 border-0 hover:bg-white/5 hover:text-white">
                          <Link href={`/eser/${book.id}`}>Görüntüle</Link>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </section>
    </div>
  );
}
