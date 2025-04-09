'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ItemType } from '@prisma/client';

type CollectionItem = {
  id: string;
  collectionId: string;
  itemId: string;
  itemType: ItemType;
  note: string | null;
  createdAt: Date;
  collection: {
    id: string;
    name: string;
  };
};

interface ItemDataBook {
  id: string;
  name: string;
  image: string | null;
  content_summary: string | null;
  artist: {
    id: string;
    name: string;
  };
}

interface ItemDataArtist {
  id: string;
  name: string;
  image: string | null;
  content_tr: string | null;
}

interface CollectionItemsProps {
  items: CollectionItem[];
}

export default function CollectionItems({ items }: CollectionItemsProps) {
  const [itemsData, setItemsData] = useState<Map<string, any>>(new Map());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchItemsData = async () => {
      const itemsMap = new Map();
      
      const bookItems = items.filter((item) => item.itemType === ItemType.BOOK);
      const artistItems = items.filter((item) => item.itemType === ItemType.ARTIST);
      
      // Fetch book data
      if (bookItems.length > 0) {
        const bookIds = bookItems.map((item) => item.itemId);
        try {
          const response = await fetch(`/api/books/batch?ids=${bookIds.join(',')}`);
          const booksData = await response.json();
          
          booksData.forEach((book: ItemDataBook) => {
            itemsMap.set(book.id, { ...book, type: 'BOOK' });
          });
        } catch (error) {
          console.error('Failed to fetch books data:', error);
        }
      }
      
      // Fetch artist data
      if (artistItems.length > 0) {
        const artistIds = artistItems.map((item) => item.itemId);
        try {
          const response = await fetch(`/api/artists/batch?ids=${artistIds.join(',')}`);
          const artistsData = await response.json();
          
          artistsData.forEach((artist: ItemDataArtist) => {
            itemsMap.set(artist.id, { ...artist, type: 'ARTIST' });
          });
        } catch (error) {
          console.error('Failed to fetch artists data:', error);
        }
      }
      
      setItemsData(itemsMap);
      setLoading(false);
    };
    
    fetchItemsData();
  }, [items]);

  if (loading) {
    return (
      <div className="py-10 text-center">
        <p className="text-gray-500">Koleksiyon öğeleri yükleniyor...</p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="py-10 text-center">
        <p className="text-gray-500">Bu koleksiyonda henüz hiç öğe bulunmuyor.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold mb-6">Koleksiyon Öğeleri</h2>
      
      {items.map((item) => {
        const itemData = itemsData.get(item.itemId);
        
        if (!itemData) return null;
        
        return (
          <div key={item.id} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-md overflow-hidden">
            <div className="md:flex">
              <div className="md:w-1/4 p-4 flex justify-center items-center">
                {itemData.image ? (
                  <Image 
                    src={itemData.image} 
                    alt={itemData.name} 
                    width={150} 
                    height={150} 
                    className="object-cover rounded"
                  />
                ) : (
                  <div className="w-[150px] h-[150px] bg-gray-200 rounded flex items-center justify-center">
                    <span className="text-gray-500">Görsel yok</span>
                  </div>
                )}
              </div>
              
              <div className="md:w-3/4 p-6">
                <div className="flex items-center mb-2">
                  <span className={`text-xs font-medium mr-2 px-2.5 py-0.5 rounded ${
                    item.itemType === 'BOOK' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'
                  }`}>
                    {item.itemType === 'BOOK' ? 'KİTAP' : 'YAZAR'}
                  </span>
                  
                  <h3 className="text-xl font-bold">
                    <Link 
                      href={item.itemType === 'BOOK' ? `/kitaplar/${item.itemId}` : `/yazarlar/${item.itemId}`}
                      className="hover:underline"
                    >
                      {itemData.name}
                    </Link>
                  </h3>
                </div>
                
                {item.itemType === 'BOOK' && itemData.artist && (
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                    <Link href={`/yazarlar/${itemData.artist.id}`} className="hover:underline">
                      {itemData.artist.name}
                    </Link>
                  </p>
                )}
                
                {/* Item description */}
                <div className="mb-4">
                  {item.itemType === 'BOOK' && itemData.content_summary && (
                    <p className="text-gray-600 dark:text-gray-300 line-clamp-3">
                      {itemData.content_summary}
                    </p>
                  )}
                  
                  {item.itemType === 'ARTIST' && itemData.content_tr && (
                    <p className="text-gray-600 dark:text-gray-300 line-clamp-3">
                      {itemData.content_tr}
                    </p>
                  )}
                </div>
                
                {/* User note */}
                {item.note && (
                  <div className="mt-4 bg-gray-100 dark:bg-gray-700 p-3 rounded-md">
                    <h4 className="font-medium text-sm text-gray-700 dark:text-gray-300 mb-1">Notum:</h4>
                    <p className="text-gray-600 dark:text-gray-400 text-sm">{item.note}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
} 