import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { formatDistanceToNow } from 'date-fns';
import { tr } from 'date-fns/locale';

type Collection = {
  id: string;
  name: string;
  description: string | null;
  views: number;
  createdAt: Date;
  updatedAt: Date;
  user: {
    id: string;
    name: string | null;
    image: string | null;
  };
  _count: {
    items: number;
  };
};

interface CollectionListProps {
  collections: Collection[];
}

export default function CollectionList({ collections }: CollectionListProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {collections.length === 0 ? (
        <div className="col-span-full text-center py-10">
          <p className="text-gray-500">Henüz hiç koleksiyon oluşturulmamış.</p>
        </div>
      ) : (
        collections.map((collection) => (
          <div key={collection.id} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300">
            <Link href={`/koleksiyonlar/${collection.id}`} className="block">
              <div className="p-5">
                <div className="flex items-center mb-4">
                  {collection.user.image ? (
                    <Image 
                      src={collection.user.image} 
                      alt={collection.user.name || 'Kullanıcı'} 
                      width={40} 
                      height={40} 
                      className="rounded-full mr-3"
                    />
                  ) : (
                    <div className="w-10 h-10 bg-gray-300 rounded-full mr-3 flex items-center justify-center">
                      <span className="text-gray-600">{collection.user.name?.substring(0, 1) || '?'}</span>
                    </div>
                  )}
                  <div>
                    <p className="font-medium">{collection.user.name || 'İsimsiz Kullanıcı'}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {formatDistanceToNow(new Date(collection.createdAt), { addSuffix: true, locale: tr })}
                    </p>
                  </div>
                </div>
                <h2 className="text-xl font-bold mb-2 truncate">{collection.name}</h2>
                {collection.description && (
                  <p className="text-gray-600 dark:text-gray-300 mb-4 line-clamp-2">{collection.description}</p>
                )}
                <div className="flex justify-between text-sm text-gray-500 dark:text-gray-400">
                  <span>{collection._count.items} öğe</span>
                  <span>{collection.views} görüntülenme</span>
                </div>
              </div>
            </Link>
          </div>
        ))
      )}
    </div>
  );
} 