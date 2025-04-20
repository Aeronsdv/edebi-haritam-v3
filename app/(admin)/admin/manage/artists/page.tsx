'use client'

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import BackButton from '@/components/BackButton';

interface Artist {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  isPublished: boolean;
  books: Book[];
  selected?: boolean; // Seçim durumu için ek alan
}

interface Book {
  id: string;
  name: string;
  artistId: string;
}

interface Image {
  id: string;
  url: string;
  fileName: string;
  purpose: string;
  createdAt: string;
}

const ArtistList = () => {
  const [artists, setArtists] = useState<Artist[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [filter, setFilter] = useState<string>('all'); // 'all' veya 'unpublished'
  const [sort, setSort] = useState<string>('name-asc'); // 'name-asc', 'name-desc', 'date-asc', 'date-desc'
  const [selectAll, setSelectAll] = useState<boolean>(false);
  const [isDeleteLoading, setIsDeleteLoading] = useState<boolean>(false);
  const [images, setImages] = useState<Record<string, Image[]>>({});
  const router = useRouter();

  useEffect(() => {
    const fetchArtists = async () => {
      try {
        const response = await fetch('/api/artist');
        if (!response.ok) {
          throw new Error('Sanatçılar getirilemedi');
        }
        const data: Artist[] = await response.json();
        // Tüm sanatçılar için seçim durumu ekle
        const artistsWithSelection = data.map(artist => ({
          ...artist,
          selected: false
        }));
        setArtists(artistsWithSelection);
        setLoading(false);
      } catch (error) {
        console.error('Sanatçı verisi alınırken hata oluştu:', error);
        setLoading(false);
      }
    };

    fetchArtists();
  }, []);


  // Filtreleme işlemi
  const filteredArtists = artists.filter(artist => {
    if (filter === 'unpublished') {
      return !artist.isPublished;
    }
    return true; // 'all' için tüm sanatçılar
  });

  // Sıralama işlemi
  const sortedArtists = filteredArtists.sort((a, b) => {
    switch (sort) {
      case 'name-asc':
        return a.name.localeCompare(b.name); // A-Z
      case 'name-desc':
        return b.name.localeCompare(a.name); // Z-A
      case 'date-asc':
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(); // Eski önce
      case 'date-desc':
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(); // Yeni önce
      default:
        return 0;
    }
  });

  const handleFilterChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setFilter(event.target.value);
  };

  const handleSortChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setSort(event.target.value);
  };

  // Tek bir sanatçıyı seçme/seçimi kaldırma
  const handleSelectArtist = (id: string) => {
    const updatedArtists = artists.map(artist => {
      if (artist.id === id) {
        return { ...artist, selected: !artist.selected };
      }
      return artist;

    });
    setArtists(updatedArtists);
    
    // Tüm filtrelenmiş sanatçılar seçili mi kontrolü
    const allSelected = filteredArtists.every(artist => 
      updatedArtists.find(a => a.id === artist.id)?.selected
    );
    setSelectAll(allSelected);
  };

  // Tümünü seç/seçimi kaldır
  const handleSelectAll = () => {
    const newSelectAll = !selectAll;
    setSelectAll(newSelectAll);
    
    const updatedArtists = artists.map(artist => {
      // Sadece filtrelenen sanatçıların seçim durumlarını değiştir
      if (filteredArtists.some(filteredArtist => filteredArtist.id === artist.id)) {
        return { ...artist, selected: newSelectAll };
      }
      return artist;
    });
    
    setArtists(updatedArtists);
  };

  // Seçili sanatçıları silme işlemi
  const handleDeleteSelected = async () => {
    const selectedIds = artists.filter(artist => artist.selected).map(artist => artist.id);
    
    if (selectedIds.length === 0) {
      alert('Lütfen silmek için en az bir sanatçı seçin.');
      return;
    }
    
    if (window.confirm(`${selectedIds.length} sanatçıyı ve onlara ait tüm eserleri silmek istediğinizden emin misiniz?`)) {
      setIsDeleteLoading(true);
      
      try {
        // Seçili her bir sanatçı için DELETE isteği gönder
        const deletePromises = selectedIds.map(id => 
          fetch(`/api/admin/artist/${id}/delete`, {
            method: 'DELETE',
          }).then(response => {
            if (!response.ok) {
              throw new Error(`Sanatçı silme hatası: ${id}`);
            }
            return response.json();
          })
        );
        
        await Promise.all(deletePromises);
        
        // Silinen sanatçıları listeden çıkar
        const remainingArtists = artists.filter(artist => !selectedIds.includes(artist.id));
        setArtists(remainingArtists);
        setSelectAll(false);
        
        alert('Seçili sanatçılar başarıyla silindi.');
      } catch (error) {
        console.error('Sanatçıları silerken hata oluştu:', error);
        alert('Silme işlemi sırasında bir hata oluştu.');
      } finally {
        setIsDeleteLoading(false);
      }
    }
  };

  // Seçili sanatçı sayısı
  const selectedCount = artists.filter(artist => artist.selected).length;

  if (loading) return <div className="flex justify-center items-center min-h-screen">Yükleniyor...</div>;

  return (
    <div className="pb-24">
      <section className="flex flex-col mx-auto gap-6 items-center justify-center max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5">
        <div className="flex justify-between items-center w-full">
          <div className='flex items-center'>
            <BackButton />
            <h4 className='text-4xl font-semibold mx-4'>Sanatçılar</h4>
          </div>
          <div className="flex gap-4">
            {selectedCount > 0 && (
              <button 
                onClick={handleDeleteSelected}
                disabled={isDeleteLoading}
                className="bg-red-600 px-6 py-3 rounded-xl font-semibold"
              >
                {isDeleteLoading ? 'Siliniyor...' : `Seçilenleri Sil (${selectedCount})`}
              </button>
            )}
            <button 
              onClick={() => router.push('/admin/add/artists')}
              className="bg-white/5 px-6 py-3 rounded-xl font-semibold"
            >
              Yeni Sanatçı Ekle
            </button>
          </div>
        </div>
        <div className='bg-neutral-900 p-3 px-4 rounded-3xl w-full'>
          <div className="mb-4 flex gap-4 items-center">
            {/* Hepsini Seç Checkbox */}
            <div className="flex items-center space-x-3 bg-neutral-800 p-2 rounded-xl">
              <input
                type="checkbox"
                id="selectAll"
                checked={selectAll}
                onChange={handleSelectAll}
                className="w-5.5 h-5.5 cursor-pointer appearance-none bg-transparent checked:bg-blue-600 checked:rounded-sm border-0 focus:ring-0 focus:outline-none"
              />
            </div>
            
            {/* Filtreleme dropdown */}
            <select
              value={filter}
              onChange={handleFilterChange}
              className="bg-neutral-800 text-white p-2 rounded-lg"
            >
              <option value="all">Filtre Seç</option>
              <option value="unpublished">Yayında Değil</option>
              <option value="all">Hepsi</option>
            </select>

            {/* Sıralama dropdown */}
            <select
              value={sort}
              onChange={handleSortChange}
              className="bg-neutral-800 text-white p-2 rounded-lg"
            >
              <option value="name-asc">A'dan Z'ye</option>
              <option value="name-desc">Z'den A'ya</option>
              <option value="date-asc">Tarihe Göre (Eski Önce)</option>
              <option value="date-desc">Tarihe Göre (Yeni Önce)</option>
            </select>
          </div>

          <div>
            <ul className='flex flex-col'>
              {sortedArtists.length > 0 ? (
                sortedArtists.map((artist) => (
                  <li key={artist.id} className='flex items-center justify-between w-full p-4 border-t border-white/10'>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center bg-white/5 p-2 rounded-xl">
                        <input
                          type="checkbox"
                          id={`artist-${artist.id}`}
                          checked={artist.selected || false}
                          onChange={() => handleSelectArtist(artist.id)}
                          className="w-5.5 h-5.5 cursor-pointer appearance-none bg-transparent checked:bg-blue-600 checked:rounded-sm border-0 focus:ring-0 focus:outline-none"
                        />
                      </div>
                     
                      <div>
                        <h3 className='text-xl font-semibold'>{artist.name}</h3>
                        <p className='text-neutral-400'>{new Date(artist.createdAt).toLocaleString()}</p>
                        <p className='text-neutral-500'>Eser Sayısı: {artist.books?.length || 0}</p>
                      </div>
                    </div>
                    <div className="flex items-center">
                      {!artist.isPublished && (
                        <span className="text-red-500 font-semibold text-sm mr-4">Yayında Değil</span>
                      )}
                      <Link href={`/admin/edit/artists/${artist.id}`} className='bg-blue-600 px-4 py-2 rounded-xl font-medium'>
                        Düzenle
                      </Link>
                    </div>
                  </li>
                ))
              ) : (
                <li className="p-4 text-center">Hiç sanatçı bulunamadı.</li>
              )}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
};

export default ArtistList;