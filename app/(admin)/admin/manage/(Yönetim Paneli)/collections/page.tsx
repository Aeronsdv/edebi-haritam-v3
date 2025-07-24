'use client'

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import BackButton from '@/components/BackButton';

interface Collection {
  id: string;
  title: string;
  description?: string;
  views: number;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
  _count: {
    routes: number;
    artists: number;
    books: number;
  };
  selected?: boolean;
}

interface EditModalData {
  id: string;
  title: string;
  description: string;
}

const CollectionList = () => {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [displayedCollections, setDisplayedCollections] = useState<Collection[]>([]);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [sort, setSort] = useState<string>('date-desc');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectAll, setSelectAll] = useState<boolean>(false);
  const [isDeleteLoading, setIsDeleteLoading] = useState<boolean>(false);
  const [page, setPage] = useState<number>(1);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const [showEditModal, setShowEditModal] = useState<boolean>(false);
  const [editModalData, setEditModalData] = useState<EditModalData>({ id: '', title: '', description: '' });
  const [showDetailModal, setShowDetailModal] = useState<boolean>(false);
  const [selectedCollectionDetail, setSelectedCollectionDetail] = useState<any>(null);
  // Kullanıcı filtresi için yeni state'ler
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [userSearchTerm, setUserSearchTerm] = useState<string>('');
  const [showUserDropdown, setShowUserDropdown] = useState<boolean>(false);
  const [uniqueUsers, setUniqueUsers] = useState<Array<{name: string; email: string; collectionCount: number}>>([]);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const ITEMS_PER_PAGE = 10;
  const router = useRouter();

  // Veri getirme
  useEffect(() => {
    const fetchCollections = async () => {
      try {
        const response = await fetch(`/api/admin/collections?search=${encodeURIComponent(searchTerm)}`);
        if (!response.ok) {
          throw new Error('Koleksiyonlar getirilemedi');
        }
        const data: Collection[] = await response.json();
        const collectionsWithSelection = data.map(collection => ({
          ...collection,
          selected: false
        }));
        setCollections(collectionsWithSelection);

        // Benzersiz kullanıcıları çıkar ve koleksiyon sayılarını hesapla
        const userMap = new Map();
        data.forEach(collection => {
          const userKey = collection.user.email;
          if (userMap.has(userKey)) {
            userMap.set(userKey, {
              ...userMap.get(userKey),
              collectionCount: userMap.get(userKey).collectionCount + 1
            });
          } else {
            userMap.set(userKey, {
              name: collection.user.name,
              email: collection.user.email,
              collectionCount: 1
            });
          }
        });
        
        const uniqueUsersArray = Array.from(userMap.values()).sort((a, b) => b.collectionCount - a.collectionCount);
        setUniqueUsers(uniqueUsersArray);
      } catch (error) {
        console.error('Koleksiyon verisi alınırken hata oluştu:', error);
      }
    };

    // Debounce için timeout
    const timeoutId = setTimeout(() => {
      fetchCollections();
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchTerm]);

  // Filtreleme ve sıralama işlemi
  const filteredCollections = collections.filter(collection => {
    const matchesUserFilter = !selectedUser || collection.user.email === selectedUser;
    return matchesUserFilter;
  });
  
  const sortedCollections = filteredCollections.sort((a, b) => {
    switch (sort) {
      case 'title-asc':
        return a.title.localeCompare(b.title);
      case 'title-desc':
        return b.title.localeCompare(a.title);
      case 'date-asc':
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      case 'date-desc':
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      case 'views-desc':
        return b.views - a.views;
      case 'views-asc':
        return a.views - b.views;
      default:
        return 0;
    }
  });
  
  // Lazy loading için koleksiyonları sayfalama  
  useEffect(() => {
    // Sıralama veya filtreleme değiştiğinde sayfayı sıfırla
    setPage(1);
    const initialItems = sortedCollections.slice(0, ITEMS_PER_PAGE);
    setDisplayedCollections(initialItems);
    setHasMore(sortedCollections.length > ITEMS_PER_PAGE);
  }, [sort, collections, selectedUser]);

  // Daha fazla öğe yükleme
  const loadMoreItems = useCallback(() => {
    if (loadingMore || !hasMore) return;
    
    setLoadingMore(true);
    
    setTimeout(() => {
      const nextPage = page + 1;
      const startIndex = (nextPage - 1) * ITEMS_PER_PAGE;
      const endIndex = nextPage * ITEMS_PER_PAGE;
      
      const newItems = sortedCollections.slice(startIndex, endIndex);
      
      if (newItems.length > 0) {
        setDisplayedCollections(prev => [...prev, ...newItems]);
        setPage(nextPage);
        setHasMore(endIndex < sortedCollections.length);
      } else {
        setHasMore(false);
      }
      
      setLoadingMore(false);
    }, 500);
  }, [page, loadingMore, hasMore, sortedCollections]);

  // Infinite scroll için Intersection Observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && hasMore && !loadingMore) {
          loadMoreItems();
        }
      },
      { threshold: 1.0 }
    );

    const currentRef = loadMoreRef.current;
    if (currentRef) {
      observer.observe(currentRef);
    }

    return () => {
      if (currentRef) {
        observer.unobserve(currentRef);
      }
    };
  }, [loadMoreItems, hasMore, loadingMore]);

  // Dropdown dışına tıklandığında kapat
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowUserDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleSortChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setSort(event.target.value);
  };

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(event.target.value);
  };

  // Kullanıcı filtresi için handler'lar
  const filteredUsers = uniqueUsers.filter(user => {
    const searchLower = userSearchTerm.toLowerCase();
    return (
      user.name?.toLowerCase().includes(searchLower) ||
      user.email?.toLowerCase().includes(searchLower)
    );
  });

  const handleUserSelect = (user: {name: string; email: string; collectionCount: number}) => {
    setSelectedUser(user.email);
    setUserSearchTerm(user.name || user.email);
    setShowUserDropdown(false);
  };

  const clearUserFilter = () => {
    setSelectedUser(null);
    setUserSearchTerm('');
  };

  // Tek bir koleksiyonu seçme/seçimi kaldırma
  const handleSelectCollection = (id: string) => {
    const updatedCollections = collections.map(collection => {
      if (collection.id === id) {
        return { ...collection, selected: !collection.selected };
      }
      return collection;
    });
    setCollections(updatedCollections);
    
    // Tüm filtrelenmiş koleksiyonlar seçili mi kontrolü
    const allSelected = filteredCollections.every(collection => 
      updatedCollections.find(c => c.id === collection.id)?.selected
    );
    setSelectAll(allSelected);
  };

  // Tümünü seç/seçimi kaldır
  const handleSelectAll = () => {
    const newSelectAll = !selectAll;
    setSelectAll(newSelectAll);
    
    const updatedCollections = collections.map(collection => {
      // Sadece filtrelenmiş koleksiyonların seçim durumlarını değiştir
      if (filteredCollections.some(filteredCollection => filteredCollection.id === collection.id)) {
        return { ...collection, selected: newSelectAll };
      }
      return collection;
    });
    
    setCollections(updatedCollections);
  };

  // Seçili koleksiyonları silme işlemi
  const handleDeleteSelected = async () => {
    const selectedIds = collections.filter(collection => collection.selected).map(collection => collection.id);
    
    if (selectedIds.length === 0) {
      alert('Lütfen silmek için en az bir koleksiyon seçin.');
      return;
    }
    
    if (window.confirm(`${selectedIds.length} koleksiyonu silmek istediğinizden emin misiniz?`)) {
      setIsDeleteLoading(true);
      
      try {
        // Seçili her bir koleksiyon için DELETE isteği gönder
        const deletePromises = selectedIds.map(id => 
          fetch(`/api/admin/collections/${id}/delete`, {
            method: 'DELETE',
          }).then(response => {
            if (!response.ok) {
              throw new Error(`Koleksiyon silme hatası: ${id}`);
            }
            return response.json();
          })
        );
        
        await Promise.all(deletePromises);
        
        // Silinen koleksiyonları listeden çıkar
        const remainingCollections = collections.filter(collection => !selectedIds.includes(collection.id));
        setCollections(remainingCollections);
        setSelectAll(false);
        
        alert('Seçili koleksiyonlar başarıyla silindi.');
      } catch (error) {
        console.error('Koleksiyonları silerken hata oluştu:', error);
        alert('Silme işlemi sırasında bir hata oluştu.');
      } finally {
        setIsDeleteLoading(false);
      }
    }
  };

  // Düzenleme modalını aç
  const handleEdit = (collection: Collection) => {
    setEditModalData({
      id: collection.id,
      title: collection.title,
      description: collection.description || ''
    });
    setShowEditModal(true);
  };

  // Koleksiyonu güncelle
  const handleUpdateCollection = async () => {
    try {
      const response = await fetch(`/api/admin/collections/${editModalData.id}/update`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: editModalData.title,
          description: editModalData.description
        }),
      });

      if (!response.ok) {
        throw new Error('Koleksiyon güncellenemedi');
      }

      // Listeyi güncelle
      const updatedCollections = collections.map(collection => 
        collection.id === editModalData.id 
          ? { ...collection, title: editModalData.title, description: editModalData.description }
          : collection
      );
      setCollections(updatedCollections);
      setShowEditModal(false);
      alert('Koleksiyon başarıyla güncellendi.');
    } catch (error) {
      console.error('Koleksiyon güncelleme hatası:', error);
      alert('Güncelleme sırasında bir hata oluştu.');
    }
  };

  // Koleksiyon detayını göster
  const handleViewDetails = async (collectionId: string) => {
    try {
      const response = await fetch(`/api/admin/collections/${collectionId}`);
      if (!response.ok) {
        throw new Error('Koleksiyon detayları getirilemedi');
      }
      const data = await response.json();
      setSelectedCollectionDetail(data);
      setShowDetailModal(true);
    } catch (error) {
      console.error('Koleksiyon detay getirme hatası:', error);
      alert('Koleksiyon detayları yüklenirken hata oluştu.');
    }
  };

  // Seçili koleksiyon sayısı
  const selectedCount = collections.filter(collection => collection.selected).length;

  return (
    <div className="pb-24">
      <section className="flex flex-col mx-auto gap-6 items-center justify-center max-w-[98.6rem] max-sm:pl-5 max-sm:pr-5">
        <div className="flex justify-between items-center w-full">
          <div className='flex items-center'>
            <BackButton />
            <h4 className='text-4xl font-semibold mx-4'>Koleksiyonlar</h4>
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
          </div>
        </div>

        {/* Seçili Kullanıcı Bilgisi */}
        {selectedUser && (
          <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-blue-400">👤</span>
                <div>
                  <p className="font-medium text-blue-300">
                    {uniqueUsers.find(u => u.email === selectedUser)?.name || selectedUser}
                  </p>
                  <p className="text-sm text-blue-400">
                    {filteredCollections.length} koleksiyon bulundu
                  </p>
                </div>
              </div>
              <button
                onClick={clearUserFilter}
                className="border border-blue-500/20 hover:bg-blue-500/10 text-blue-300 px-3 py-1 rounded-lg text-sm flex items-center gap-2"
              >
                ✕ Filtreyi Temizle
              </button>
            </div>
          </div>
        )}
        
        <div className='bg-neutral-900 p-3 px-4 rounded-3xl w-full'>
          <div className="mb-4 flex gap-4 items-center flex-wrap">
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
            
            {/* Arama kutusu */}
            <div className="flex-1 min-w-[200px]">
              <input
                type="text"
                placeholder="Koleksiyon, açıklama veya kullanıcı ara..."
                value={searchTerm}
                onChange={handleSearchChange}
                className="w-full bg-neutral-800 text-white p-2 rounded-lg border-none focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Kullanıcı Filtresi */}
            <div className="md:w-80 relative" ref={dropdownRef}>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Kullanıcı ara ve seç..."
                  value={userSearchTerm}
                  onChange={(e) => {
                    setUserSearchTerm(e.target.value);
                    setShowUserDropdown(true);
                    if (!e.target.value) {
                      setSelectedUser(null);
                    }
                  }}
                  onFocus={() => setShowUserDropdown(true)}
                  className="w-full bg-neutral-800 text-white p-2 rounded-lg border-none focus:outline-none focus:ring-2 focus:ring-blue-500 pr-10"
                />
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2 pointer-events-none">
                  <svg className="w-4 h-4 text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
                {selectedUser && (
                  <button
                    onClick={clearUserFilter}
                    className="absolute right-8 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0 hover:bg-white/10 rounded text-neutral-400 hover:text-white"
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Dropdown */}
              {showUserDropdown && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-neutral-800 border border-white/10 rounded-md shadow-lg z-50 max-h-60 overflow-y-auto">
                  {userSearchTerm && !selectedUser && (
                    <div
                      onClick={clearUserFilter}
                      className="px-3 py-2 hover:bg-white/10 cursor-pointer border-b border-white/5"
                    >
                      <div className="flex items-center gap-2 text-neutral-300">
                        <span>👥</span>
                        <span>Tüm Kullanıcılar</span>
                      </div>
                    </div>
                  )}
                  
                  {filteredUsers.length === 0 ? (
                    <div className="px-3 py-2 text-neutral-400 text-sm">
                      Kullanıcı bulunamadı
                    </div>
                  ) : (
                    filteredUsers.map((user) => (
                      <div
                        key={user.email || 'unknown'}
                        onClick={() => handleUserSelect(user)}
                        className={`px-3 py-2 hover:bg-white/10 cursor-pointer ${
                          selectedUser === user.email ? 'bg-blue-500/20' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-neutral-400">👤</span>
                            <div>
                              <p className="text-sm font-medium text-white">
                                {user.name || user.email}
                              </p>
                              {user.name && (
                                <p className="text-xs text-neutral-400">{user.email}</p>
                              )}
                            </div>
                          </div>
                          <span className="text-xs text-neutral-400 bg-white/10 px-2 py-1 rounded">
                            {user.collectionCount} koleksiyon
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Sıralama dropdown */}
            <select
              value={sort}
              onChange={handleSortChange}
              className="bg-neutral-800 text-white p-2 rounded-lg"
            >
              <option value="date-desc">Tarihe Göre (Yeni Önce)</option>
              <option value="date-asc">Tarihe Göre (Eski Önce)</option>
              <option value="title-asc">Başlık A'dan Z'ye</option>
              <option value="title-desc">Başlık Z'den A'ya</option>
              <option value="views-desc">En Çok Görüntülenen</option>
              <option value="views-asc">En Az Görüntülenen</option>
            </select>
          </div>

          <div>
            <ul className='flex flex-col'>
              {displayedCollections.length > 0 ? (
                displayedCollections.map((collection) => (
                  <li key={collection.id} className='flex items-center justify-between w-full py-4 border-t border-white/10'>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center bg-white/5 p-2 rounded-xl">
                        <input
                          type="checkbox"
                          id={`collection-${collection.id}`}
                          checked={collection.selected || false}
                          onChange={() => handleSelectCollection(collection.id)}
                          className="w-5.5 h-5.5 cursor-pointer appearance-none bg-transparent checked:bg-blue-600 checked:rounded-sm border-0 focus:ring-0 focus:outline-none"
                        />
                      </div>
                      
                      <div>
                        <h3 className='text-xl font-semibold'>{collection.title}</h3>
                        {collection.description && (
                          <p className='text-neutral-400 text-sm mt-1'>{collection.description}</p>
                        )}
                        <div className="flex gap-4 text-sm text-gray-400 mt-2">
                          <span>Oluşturan: {collection.user.name}</span>
                          <span>•</span>
                          <span>{new Date(collection.createdAt).toLocaleDateString()}</span>
                          <span>•</span>
                          <span>{collection.views} görüntüleme</span>
                        </div>
                        <div className="flex gap-4 text-sm text-neutral-500 mt-1">
                          <span>{collection._count.routes} rota</span>
                          <span>•</span>
                          <span>{collection._count.artists} sanatçı</span>
                          <span>•</span>
                          <span>{collection._count.books} eser</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => handleViewDetails(collection.id)}
                        className='bg-green-600 px-4 py-2 rounded-xl font-medium'
                      >
                        Detaylar
                      </button>
                      <button 
                        onClick={() => handleEdit(collection)}
                        className='bg-blue-600 px-4 py-2 rounded-xl font-medium'
                      >
                        Düzenle
                      </button>
                    </div>
                  </li>
                ))
              ) : (
                <li className="p-4 text-center">Hiç koleksiyon bulunamadı.</li>
              )}
            </ul>
            
            {/* Lazy loading referansı */}
            {hasMore && (
              <div ref={loadMoreRef} className="py-4 text-center">
                {loadingMore && <span>Yükleniyor...</span>}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Düzenleme Modalı */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-neutral-800 p-6 rounded-xl max-w-md w-full mx-4">
            <h3 className="text-xl font-semibold mb-4">Koleksiyonu Düzenle</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Başlık</label>
                <input
                  type="text"
                  value={editModalData.title}
                  onChange={(e) => setEditModalData({ ...editModalData, title: e.target.value })}
                  className="w-full bg-neutral-700 text-white p-2 rounded-lg border-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Açıklama</label>
                <textarea
                  value={editModalData.description}
                  onChange={(e) => setEditModalData({ ...editModalData, description: e.target.value })}
                  rows={3}
                  className="w-full bg-neutral-700 text-white p-2 rounded-lg border-none focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>
            </div>
            <div className="flex gap-2 mt-6">
              <button
                onClick={() => setShowEditModal(false)}
                className="flex-1 bg-neutral-600 py-2 rounded-lg font-medium"
              >
                İptal
              </button>
              <button
                onClick={handleUpdateCollection}
                disabled={!editModalData.title}
                className="flex-1 bg-blue-600 py-2 rounded-lg font-medium disabled:bg-neutral-600"
              >
                Güncelle
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detay Modalı */}
      {showDetailModal && selectedCollectionDetail && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-neutral-800 p-6 rounded-xl max-w-4xl w-full mx-4 max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-2xl font-semibold">{selectedCollectionDetail.title}</h3>
              <button
                onClick={() => setShowDetailModal(false)}
                className="text-gray-400 hover:text-white text-xl"
              >
                ✕
              </button>
            </div>
            
            {selectedCollectionDetail.description && (
              <p className="text-neutral-300 mb-4">{selectedCollectionDetail.description}</p>
            )}
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Rotalar */}
              <div>
                <h4 className="text-lg font-semibold mb-3 text-blue-400">Rotalar ({selectedCollectionDetail.routes.length})</h4>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {selectedCollectionDetail.routes.map((route: any) => (
                    <div key={route.id} className="bg-neutral-700 p-3 rounded-lg">
                      <h5 className="font-medium">{route.title}</h5>
                      <p className="text-sm text-gray-400">{route._count.markers} işaretleyici</p>
                      <p className="text-xs text-gray-500">Oluşturan: {route.user.name}</p>
                    </div>
                  ))}
                  {selectedCollectionDetail.routes.length === 0 && (
                    <p className="text-gray-500">Henüz rota eklenmemiş</p>
                  )}
                </div>
              </div>

              {/* Sanatçılar */}
              <div>
                <h4 className="text-lg font-semibold mb-3 text-green-400">Sanatçılar ({selectedCollectionDetail.artists.length})</h4>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {selectedCollectionDetail.artists.map((artist: any) => (
                    <div key={artist.id} className="bg-neutral-700 p-3 rounded-lg">
                      <h5 className="font-medium">{artist.name}</h5>
                      <p className="text-sm text-gray-400">{artist._count.books} eser</p>
                    </div>
                  ))}
                  {selectedCollectionDetail.artists.length === 0 && (
                    <p className="text-gray-500">Henüz sanatçı eklenmemiş</p>
                  )}
                </div>
              </div>

              {/* Eserler */}
              <div>
                <h4 className="text-lg font-semibold mb-3 text-purple-400">Eserler ({selectedCollectionDetail.books.length})</h4>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {selectedCollectionDetail.books.map((book: any) => (
                    <div key={book.id} className="bg-neutral-700 p-3 rounded-lg">
                      <h5 className="font-medium">{book.name}</h5>
                      <p className="text-sm text-gray-400">Yazar: {book.artist.name}</p>
                    </div>
                  ))}
                  {selectedCollectionDetail.books.length === 0 && (
                    <p className="text-gray-500">Henüz eser eklenmemiş</p>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-neutral-600">
              <div className="flex justify-between text-sm text-gray-400">
                <span>Oluşturan: {selectedCollectionDetail.user.name} ({selectedCollectionDetail.user.email})</span>
                <span>Oluşturulma: {new Date(selectedCollectionDetail.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CollectionList;
