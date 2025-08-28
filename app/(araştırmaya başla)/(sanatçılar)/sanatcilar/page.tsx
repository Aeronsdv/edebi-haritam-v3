'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Book, Eye, PencilLine } from 'lucide-react';

interface Artist {
  id: string;
  name: string;
  image: string;
  gallery: string[];
  content_tr: string;
  content_en: string;
  content_edb: string;
  content_edb_en: string;
  map: string;
  source: string;
  isPublished: boolean;
  views: number;
  lastUpdateUser: {
    userId: string;
    userName: string;
  };
  books?: Book[];
}

interface Book {
  id: string;
  title: string;
  artistId: string;
}

type SortOption = 'popular' | 'a-z' | 'z-a';

export default function ArtistsPage() {
  const [artists, setArtists] = useState<Artist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, ] = useState<'all' | 'published'>('published');
  const [sortBy, setSortBy] = useState<SortOption>('a-z');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchArtists = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/artist?isPublished=true`);
        
        if (!response.ok) {
          throw new Error('Sanatçılar yüklenirken bir hata oluştu');
        }
        
        const data = await response.json();
        setArtists(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Bir hata oluştu');
      } finally {
        setLoading(false);
      }
    };

    fetchArtists();
  }, [filter]);

  // Filtreleme ve sıralama işlemi
  const getFilteredAndSortedArtists = () => {
    // Önce arama terimine göre filtrele
    const filtered = artists.filter(artist => 
      artist.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
    
    // Sonra seçilen kritere göre sırala
    switch (sortBy) {
      case 'popular':
        return [...filtered].sort((a, b) => (b.views || 0) - (a.views || 0));
      case 'a-z':
        return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
      case 'z-a':
        return [...filtered].sort((a, b) => b.name.localeCompare(a.name));
      default:
        return filtered;
    }
  };

  const sortedArtists = getFilteredAndSortedArtists();

  return (
    <div className="pb-24">
      <section id="hero" className="flex flex-col mx-auto items-center justify-center max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 max-2xl:mt-20">
        <h4 className="text-4xl font-semibold dark:text-white text-neutral-900 text-center mb-8">Sanatçılar</h4>
        <div className='w-full flex flex-col gap-8'>
            <div className='flex flex-col md:flex-row gap-4'>
              <div className='dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-3 rounded-3xl flex-1'>
                <input
                  type="text"
                  placeholder="Sanatçı ara..."
                  className="w-full p-3 g-transparent rounded-xl dark:text-white text-neutral-900"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              
              <div className='dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-3 rounded-3xl'>
                <select 
                  className="p-3 dark:bg-white/5 bg-black/5 rounded-xl dark:text-white text-neutral-900 w-full md:w-48"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                >
                  <option value="a-z" className="dark:bg-neutral-900">Filtre Seç</option>
                  <option value="popular" className="dark:bg-neutral-900">En çok görüntülenen</option>
                  <option value="a-z" className="dark:bg-neutral-900">A&#39;dan Z&#39;ye</option>
                  <option value="z-a" className="dark:bg-neutral-900">Z&#39;den A&#39;ya</option>
                </select>
              </div>
            </div>

            <div>
                {loading ? (
                    <div className="flex justify-center items-center h-64">
                      <div className="loader">Yükleniyor...</div>
                    </div>
                ) : error ? (
                    <div className="bg-red-500/10 text-red-600 px-6 py-3 rounded-xl">
                      {error}
                    </div>
                ) : sortedArtists.length === 0 ? (
                    <div className="text-center py-10">
                      <PencilLine className="w-12 h-12 mx-auto mb-4 text-blue-500" />
                      <h3 className="text-xl font-semibold mb-2">
                        {artists.length === 0 ? "Henüz sanatçı oluşturulmamış" : "Arama kriterlerinize uygun sanatçı bulunamadı"}
                      </h3>
                      <p className="dark:text-neutral-400 text-neutral-500">
                        {artists.length === 0
                          ? "İlk sanatçıyı oluşturmak için harita sayfasına gidin."
                          : "Farklı arama terimleri veya filtreler deneyebilirsiniz."
                        }
                      </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {sortedArtists.map((artist) => (
                        <Link href={`/sanatci/${artist.id}`} key={artist.id}>
                          <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl overflow-hidden hover:scale-105 transition-all">
                            <div className="relative h-48 w-full">
                              {artist.image ? (
                                <Image
                                  src={artist.image}
                                  alt={artist.name}
                                  fill
                                  className="object-cover"
                                />
                              ) : (
                                <div className="h-full w-full dark:bg-white/5 bg-black/5 flex items-center justify-center">
                                </div>
                              )}
                            </div>
                            <div className="p-4 mt-2">
                              <h2 className="text-xl dark:text-white text-neutral-900 font-semibold mb-2">{artist.name}</h2>
                              <p className="dark:text-neutral-400 text-neutral-500 mb-4 text-base line-clamp-3 text-justify">
                                {artist.content_tr?.substring(0, 100)}...
                              </p>
                              
                              <div className='flex justify-between items-center'>
                                {artist.books && artist.books.length >= 0 && (
                                  <p className="flex items-center gap-1 text-sm dark:text-neutral-400 text-neutral-500">
                                    <Book size={16} />
                                    {artist.books.length} 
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
            </div>
        </div>
      </section>
    </div>
  );
}