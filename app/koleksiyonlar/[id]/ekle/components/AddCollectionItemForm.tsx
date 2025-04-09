'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ItemType } from '@prisma/client';
import Image from 'next/image';

interface Book {
  id: string;
  name: string;
  image: string | null;
  artist: {
    id: string;
    name: string;
  };
}

interface Artist {
  id: string;
  name: string;
  image: string | null;
}

interface AddCollectionItemFormProps {
  collectionId: string;
}

export default function AddCollectionItemForm({ collectionId }: AddCollectionItemFormProps) {
  const router = useRouter();
  const [itemType, setItemType] = useState<ItemType>(ItemType.BOOK);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<(Book | Artist)[]>([]);
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Search for items when query changes
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (searchQuery.trim().length >= 2) {
        searchItems();
      } else {
        setSearchResults([]);
      }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, itemType]);

  const searchItems = async () => {
    if (searchQuery.trim().length < 2) return;
    
    setIsSearching(true);
    setError(null);
    
    try {
      const endpoint = itemType === ItemType.BOOK
        ? `/api/books/search?q=${encodeURIComponent(searchQuery)}`
        : `/api/artists/search?q=${encodeURIComponent(searchQuery)}`;
        
      const response = await fetch(endpoint);
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Arama yapılırken bir hata oluştu');
      }
      
      setSearchResults(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Arama yapılırken bir hata oluştu');
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleItemSelect = (itemId: string) => {
    setSelectedItem(itemId === selectedItem ? null : itemId);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedItem) {
      setError('Lütfen bir öğe seçin');
      return;
    }
    
    setIsSubmitting(true);
    setError(null);
    
    try {
      const response = await fetch(`/api/collections/${collectionId}/items`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          itemId: selectedItem,
          itemType,
          note: note.trim() || null,
        }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Öğe eklenirken bir hata oluştu');
      }
      
      // Navigate back to the collection page
      router.push(`/koleksiyonlar/${collectionId}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bir hata oluştu');
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6">
          <p className="text-red-700">{error}</p>
        </div>
      )}

      {/* Item type selection */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Öğe Türü
        </label>
        <div className="flex space-x-4">
          <button
            type="button"
            onClick={() => {
              setItemType(ItemType.BOOK);
              setSearchResults([]);
              setSelectedItem(null);
            }}
            className={`px-4 py-2 rounded-md ${
              itemType === ItemType.BOOK
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
            }`}
          >
            Kitap
          </button>
          <button
            type="button"
            onClick={() => {
              setItemType(ItemType.ARTIST);
              setSearchResults([]);
              setSelectedItem(null);
            }}
            className={`px-4 py-2 rounded-md ${
              itemType === ItemType.ARTIST
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
            }`}
          >
            Yazar
          </button>
        </div>
      </div>

      {/* Search input */}
      <div>
        <label htmlFor="searchQuery" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          {itemType === ItemType.BOOK ? 'Kitap Ara' : 'Yazar Ara'}
        </label>
        <div className="relative">
          <input
            type="text"
            id="searchQuery"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={itemType === ItemType.BOOK ? 'Kitap adı yazın...' : 'Yazar adı yazın...'}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-md focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white"
          />
          {isSearching && (
            <div className="absolute right-3 top-2.5">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
            </div>
          )}
        </div>
        <p className="mt-1 text-sm text-gray-500">
          En az 2 karakter girmelisiniz
        </p>
      </div>

      {/* Search results */}
      {searchResults.length > 0 && (
        <div className="border border-gray-200 dark:border-gray-700 rounded-md max-h-80 overflow-y-auto">
          <ul className="divide-y divide-gray-200 dark:divide-gray-700">
            {searchResults.map((item) => (
              <li 
                key={item.id}
                onClick={() => handleItemSelect(item.id)}
                className={`p-4 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${
                  selectedItem === item.id ? 'bg-blue-50 dark:bg-blue-900/20' : ''
                }`}
              >
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    {item.image ? (
                      <Image 
                        src={item.image} 
                        alt={item.name} 
                        width={60} 
                        height={60} 
                        className="rounded-md"
                      />
                    ) : (
                      <div className="w-[60px] h-[60px] bg-gray-200 dark:bg-gray-600 rounded-md flex items-center justify-center">
                        <span className="text-gray-500 dark:text-gray-400 text-xs">Görsel yok</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="ml-4">
                    <h4 className="font-medium">{item.name}</h4>
                    {'artist' in item && item.artist && (
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {item.artist.name}
                      </p>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Note textarea (visible only when an item is selected) */}
      {selectedItem && (
        <div>
          <label htmlFor="note" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Not (İsteğe Bağlı)
          </label>
          <textarea
            id="note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Bu öğeyi koleksiyonunuza neden eklediğinize dair bir not yazabilirsiniz..."
            rows={4}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-md focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white"
          />
        </div>
      )}

      {/* Submit button */}
      <div>
        <button
          type="submit"
          disabled={!selectedItem || isSubmitting}
          className={`w-full py-2 px-4 text-white font-medium rounded-md ${
            !selectedItem || isSubmitting
              ? 'bg-blue-400 cursor-not-allowed'
              : 'bg-blue-600 hover:bg-blue-700'
          }`}
        >
          {isSubmitting ? 'Ekleniyor...' : 'Koleksiyona Ekle'}
        </button>
      </div>
    </form>
  );
} 