'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useParams } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Link from "next/link";
import { BookOpen, Users, MapPin, Eye, Calendar, User, CircleAlert, PencilLine, Book } from "lucide-react";
import Image from "next/image";
import { useViewIncrement } from '@/lib/hooks/useViewIncrement';

interface Collection {
  id: string;
  title: string;
  description: string | null;
  banner: string | null;
  bannerPosition: string | null;
  userId: string;
  createdAt: string;
  views: number;
  user: {
    id: string;
    name: string | null;
  };
  collaborators?: Array<{
    id: string;
    name: string | null;
    email: string | null;
    image: string | null;
  }>;
  routes: Array<{
    id: string;
    title: string;
    description: string | null;
    views: number;
    createdAt: string;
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
          {/* Header Skeleton */}
          <div className="flex items-center gap-4 mb-8">
            <div className="flex-1">
              <div className="h-10 w-2/3 bg-neutral-200 dark:bg-white/10 rounded animate-pulse mb-2" />
              <div className="h-5 w-full bg-neutral-200 dark:bg-white/10 rounded animate-pulse mb-1" />
              <div className="h-5 w-4/5 bg-neutral-200 dark:bg-white/10 rounded animate-pulse mb-4" />
              <div className="flex items-center gap-6">
                <div className="h-5 w-32 bg-neutral-200 dark:bg-white/10 rounded animate-pulse" />
                <div className="h-5 w-28 bg-neutral-200 dark:bg-white/10 rounded animate-pulse" />
                <div className="h-5 w-36 bg-neutral-200 dark:bg-white/10 rounded animate-pulse" />
              </div>
            </div>
            <div className="h-10 w-24 bg-neutral-200 dark:bg-white/10 rounded animate-pulse" />
          </div>

          {/* Stats Cards Skeleton */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="h-8 w-16 bg-neutral-200 dark:bg-white/10 rounded animate-pulse mb-2" />
                      <div className="h-4 w-20 bg-neutral-200 dark:bg-white/10 rounded animate-pulse" />
                    </div>
                    <div className="p-3 bg-blue-500/15 rounded-xl">
                      <div className="w-6 h-6 bg-neutral-200 dark:bg-white/10 rounded animate-pulse" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Tabs Skeleton */}
          <div className="w-full">
            <div className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-2 rounded-3xl mb-6 flex gap-2">
              <div className="h-10 w-32 bg-neutral-200 dark:bg-white/10 rounded-xl animate-pulse" />
              <div className="h-10 w-36 bg-neutral-200 dark:bg-white/10 rounded-xl animate-pulse" />
              <div className="h-10 w-32 bg-neutral-200 dark:bg-white/10 rounded-xl animate-pulse" />
            </div>

            {/* Content Cards Skeleton */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl overflow-hidden">
                  <div className="p-6">
                    <div className="h-6 w-3/4 bg-neutral-200 dark:bg-white/10 rounded animate-pulse mb-2" />
                    <div className="h-4 w-full bg-neutral-200 dark:bg-white/10 rounded animate-pulse mb-1" />
                    <div className="h-4 w-5/6 bg-neutral-200 dark:bg-white/10 rounded animate-pulse mb-4" />
                    
                    <div className="flex items-center gap-4 mb-4">
                      <div className="h-4 w-20 bg-neutral-200 dark:bg-white/10 rounded animate-pulse" />
                      <div className="h-4 w-16 bg-neutral-200 dark:bg-white/10 rounded animate-pulse" />
                    </div>
                    
                    <div className="space-y-2 mb-4">
                      <div className="h-4 w-24 bg-neutral-200 dark:bg-white/10 rounded animate-pulse" />
                      <div className="h-4 w-full bg-neutral-200 dark:bg-white/10 rounded animate-pulse" />
                      <div className="h-4 w-full bg-neutral-200 dark:bg-white/10 rounded animate-pulse" />
                      <div className="h-4 w-4/5 bg-neutral-200 dark:bg-white/10 rounded animate-pulse" />
                    </div>

                    <div className="pt-4 border-t border-white/10 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-neutral-200 dark:bg-white/10 rounded animate-pulse" />
                        <div className="h-4 w-24 bg-neutral-200 dark:bg-white/10 rounded animate-pulse" />
                      </div>
                      <div className="h-4 w-20 bg-neutral-200 dark:bg-white/10 rounded animate-pulse" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-5 lg:-mt-20">
        <div className="dark:bg-red-500/20 bg-red-100 border-2 dark:border-red-500/20 border-red-100 dark:text-red-400 text-red-700 px-4 py-3 rounded-xl text-medium flex items-center gap-1">
          <CircleAlert size={20} />
          {error}
        </div>
      </div>
    );
  }

  if (!collection) {
    return (
      <div className="pb-24">
        <section className="flex flex-col mx-auto max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 max-2xl:mt-20">
          <div className="text-center py-10">
            <p className="dark:text-neutral-400 text-neutral-500">Koleksiyon bulunamadı.</p>
          </div>
        </section>
      </div>
    );
  }

  const isOwner = session?.user?.id === collection.userId;
  const isCollaborator = collection.collaborators?.some(c => c.id === session?.user?.id);
  const canEdit = isOwner || isCollaborator;

  return (
    <div className="pb-24">
      <section className="flex flex-col mx-auto max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 max-2xl:mt-20">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <div className="flex-1">
            <h1 className="text-4xl font-semibold dark:text-white mb-2">{collection.title}</h1>
            <p className="dark:text-neutral-400 text-neutral-500 mb-4">{collection.description}</p>
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-6 text-sm dark:text-neutral-400 text-neutral-500">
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
              {collection.collaborators && collection.collaborators.length > 0 && (
                <div className="flex items-center gap-2 text-xs dark:text-neutral-400 text-neutral-500 bg-black/5 dark:bg-white/5 w-fit px-3 py-1.5 rounded-full">
                  <Users size={14} className="text-blue-500" />
                  <span className="font-medium text-neutral-700 dark:text-neutral-300">İşbirlikçiler:</span>
                  <span className="truncate max-w-[300px]">
                    {collection.collaborators.map(c => c.name || c.email).join(', ')}
                  </span>
                </div>
              )}
            </div>
          </div>
          {canEdit && (
            <Button asChild className="font-medium dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl hover:scale-105 active:scale-95 active:rounded-3xl transition-all">
              <Link href={`/koleksiyonlar/${collection.id}/duzenle`}>Düzenle</Link>
            </Button>
          )}
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-semibold dark:text-white">{collection._count.routes}</p>
                  <p className="dark:text-neutral-400 text-neutral-500">Rota</p>
                </div>
                <div className="p-3 dark:bg-blue-500/20 bg-blue-100 rounded-xl">
                  <MapPin className="dark:text-blue-500 text-blue-700" size={24} />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-semibold dark:text-white">{collection._count.artists}</p>
                  <p className="dark:text-neutral-400 text-neutral-500">Sanatçı</p>
                </div>
                <div className="p-3 dark:bg-blue-500/20 bg-blue-100 rounded-xl">
                  <Users className="dark:text-blue-500 text-blue-700" size={24} />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-semibold dark:text-white">{collection._count.books}</p>
                  <p className="dark:text-neutral-400 text-neutral-500">Eser</p>
                </div>
                <div className="p-3 dark:bg-blue-500/20 bg-blue-100 rounded-xl">
                  <BookOpen className="dark:text-blue-500 text-blue-700" size={24} />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Content Tabs */}
        <Tabs defaultValue="routes" className="w-full">
          <TabsList className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-2 rounded-3xl mb-6 gap-2">
            <TabsTrigger value="routes" className="dark:text-white data-[state=active]:bg-white/5 hover:scale-105 active:scale-95 active:rounded-3xl transition-all">
              Rotalar ({collection._count.routes})
            </TabsTrigger>
            <TabsTrigger value="artists" className="dark:text-white data-[state=active]:bg-white/5 hover:scale-105 active:scale-95 active:rounded-3xl transition-all">
              Sanatçılar ({collection._count.artists})
            </TabsTrigger>
            <TabsTrigger value="books" className="dark:text-white data-[state=active]:bg-white/5 hover:scale-105 active:scale-95 active:rounded-3xl transition-all">
              Eserler ({collection._count.books})
            </TabsTrigger>
          </TabsList>

          {/* Routes Tab */}
          <TabsContent value="routes">
            {collection.routes.length === 0 ? (
              <div className="text-center py-12">
                <MapPin className="w-12 h-12 mx-auto mb-4 text-blue-500" />
                <h3 className="text-xl font-semibold mb-2">Bu koleksiyonda henüz rota bulunmuyor</h3>
                <p className="dark:text-neutral-400 text-neutral-500">Rotalar eklemek için koleksiyonu düzenleyin.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {collection.routes.map((route) => (
                  <Link key={route.id} href={`/harita/rotalar/${route.id}`}>
                    <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl overflow-hidden hover:scale-105 transition-all cursor-pointer">
                      <div className="p-6">
                        <h2 className="text-xl font-semibold mb-2 line-clamp-2 dark:text-white text-neutral-900">
                          {route.title}
                        </h2>
                        {route.description && (
                          <p className="dark:text-neutral-400 text-neutral-500 mb-4 text-base line-clamp-3">
                            {route.description}
                          </p>
                        )}
                        
                        {/* Route Stats */}
                        <div className="flex items-center gap-4 text-sm dark:text-neutral-400 text-neutral-500 mb-4">
                          <div className="flex items-center gap-1">
                            <MapPin className="w-4 h-4" />
                            <span>{route._count.markers} durak</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Eye className="w-4 h-4" />
                            <span>{route.views}</span>
                          </div>
                        </div>
                        
                        {/* Markers Placeholder Info */}
                        <div className="space-y-2 mb-4">
                          <h4 className="text-sm font-semibold dark:text-neutral-400 text-neutral-500">Duraklar:</h4>
                          <div className="space-y-1">
                            {Array.from({ length: Math.min(3, route._count.markers) }).map((_, index) => {
                              // Orijinal rotalar sayfasındaki kategoriler
                              const getCategoryName = (category: string) => {
                                const categories: { [key: string]: string } = {
                                  LIVING_PLACE: 'Yaşadığı Yer',
                                  BURIAL_PLACE: 'Defnedildiği Yer',
                                  WORKING_PLACE: 'Çalıştığı Yer',
                                  EDUCATION_RECEIVED: 'Eğitim Aldığı Yer',
                                  EDUCATION_GIVEN: 'Eğitim Verdiği Yer'
                                };
                                return categories[category] || category;
                              };

                              const kategoriler = ['LIVING_PLACE', 'WORKING_PLACE', 'BURIAL_PLACE', 'EDUCATION_RECEIVED', 'EDUCATION_GIVEN'];
                              const durakIsimleri = [
                                'Yaşam Merkezi',
                                'İş Yeri',
                                'Son Durak',
                                'Eğitim Merkezi',
                                'Öğretim Yeri'
                              ];
                              
                              return (
                                <div key={index} className="flex items-center gap-2 text-sm">
                                  <span className="text-blue-500 font-mono">
                                    {index + 1}.
                                  </span>
                                  <span className="dark:text-neutral-400 text-neutral-500 truncate">
                                    {durakIsimleri[index] || `Durak ${index + 1}`}
                                  </span>
                                  <span className="text-xs dark:text-neutral-400 text-neutral-500 px-2 py-1 dark:bg-white/5 bg-black/5 rounded-md">
                                    {getCategoryName(kategoriler[index % kategoriler.length])}
                                  </span>
                                </div>
                              );
                            })}
                            {route._count.markers > 3 && (
                              <div className="text-xs dark:text-neutral-400 text-neutral-500 pl-6">
                                +{route._count.markers - 3} durak daha...
                              </div>
                            )}
                            {route._count.markers === 0 && (
                              <div className="text-xs dark:text-neutral-400 text-neutral-500 pl-6">
                                Henüz durak eklenmemiş
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Creator and Date */}
                        <div className="pt-4 border-t border-white/10 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Users className="w-4 h-4 dark:text-neutral-400 text-neutral-500" />
                            <span className="text-sm dark:text-neutral-400 text-neutral-500">
                              {route.user.name || 'Anonim'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 text-xs dark:text-neutral-400 text-neutral-500">
                            <Calendar className="w-3 h-3" />
                            <span>
                              {new Date(route.createdAt).toLocaleDateString('tr-TR', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric'
                              })}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Artists Tab */}
          <TabsContent value="artists">
            {collection.artists.length === 0 ? (
              <div className="text-center py-12">
                <PencilLine className="w-12 h-12 mx-auto mb-4 text-blue-500" />
                <h3 className="text-xl font-semibold mb-2">Bu koleksiyonda henüz sanatçı bulunmuyor</h3>
                <p className="dark:text-neutral-400 text-neutral-500">Sanatçılar eklemek için koleksiyonu düzenleyin.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {collection.artists.map((artist) => (
                  <Link key={artist.id} href={`/sanatci/${artist.id}`}>
                    <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl overflow-hidden hover:scale-105 transition-all">
                      <div className="relative h-48 w-full">
                        {artist.image ? (
                          <Image
                            src={artist.image}
                            alt={artist.name}
                            fill
                            className="object-cover"
                            priority={false}
                            loading="lazy"
                            placeholder="blur"
                            blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknywtN9VzG0ku4V+zY01Y0tJDMN+8sPt2LYoyJ5vMlQeZ9h78v8AQnq8IjHDlPpuEYLyFAF8/wDBY7MU5LlT/9k="
                          />
                        ) : (
                          <div className="h-full w-full dark:bg-white/5 bg-black/5 flex items-center justify-center">
                          </div>
                        )}
                      </div>
                      <div className="p-4 mt-2">
                        <h2 className="text-xl dark:text-white text-neutral-900 font-semibold mb-2">{artist.name}</h2>
                        <p className="dark:text-neutral-400 text-neutral-500 mb-4 text-base">
                          Sanatçı hakkında bilgi...
                        </p>
                        
                        <div className='flex justify-between items-center'>
                          {artist._count?.books !== undefined && (
                            <p className="flex items-center gap-1 text-sm dark:text-neutral-400 text-neutral-500">
                              <Book size={16} />
                              {artist._count.books} 
                            </p>
                          )}

                          <div className="flex items-center gap-1 text-sm dark:text-neutral-400 text-neutral-500">
                            <Eye size={16} />
                            {artist.views || 0}
                          </div>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Books Tab */}
          <TabsContent value="books">
            {collection.books.length === 0 ? (
              <div className="text-center py-12">
                <BookOpen className="w-12 h-12 mx-auto mb-4 text-blue-500" />
                <h3 className="text-xl font-semibold mb-2">Bu koleksiyonda henüz eser bulunmuyor</h3>
                <p className="dark:text-neutral-400 text-neutral-500">Eserler eklemek için koleksiyonu düzenleyin.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {collection.books.map((book) => (
                  <Link key={book.id} href={`/eser/${book.id}`}>
                    <li className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-3 max-sm:w-full rounded-3xl flex flex-col hover:scale-105 transition-all">
                      <div className="relative h-[400px] md:h-[300px] lg:h-[400px] w-full">
                        {book.image ? (
                          <Image
                            src={book.image}
                            alt={book.name}
                            fill
                            className="dark:bg-white/5 bg-black/5 max-sm:w-full relative rounded-xl object-cover"
                            priority={false}
                            loading="lazy"
                            placeholder="blur"
                            blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknywtN9VzG0ku4V+zY01Y0tJDMN+8sPt2LYoyJ5vMlQeZ9h78v8AQnq8IjHDlPpuEYLyFAF8/wDBY7MU5LlT/9k="
                          />
                        ) : (
                          <div className="h-full w-full flex items-center justify-center dark:bg-white/5 bg-black/5 rounded-xl">
                            <p className="text-neutral-400">Görsel Yok</p>
                          </div>
                        )}
                      </div>

                      <div className="px-1">
                        <h3 className="mt-4 mb-1 dark:text-white text-neutral-900 font-medium text-xl">{book.name}</h3>
                        <p className="text-base text-justify dark:text-neutral-400 text-neutral-500">{book.artist.name}</p>
                        {book.book_type && (
                          <span className="inline-block px-2 py-1 text-xs dark:bg-white/5 bg-black/5 dark:text-neutral-400 text-neutral-500 rounded-full mt-2">
                            {book.book_type}
                          </span>
                        )}
                      </div>
                    </li>
                  </Link>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </section>
    </div>
  );
}
