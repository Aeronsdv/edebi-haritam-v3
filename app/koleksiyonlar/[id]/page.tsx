import React from 'react';
import { notFound } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import Image from 'next/image';
import Link from 'next/link';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import ViewTracker from './components/ViewTracker';
import CollectionItems from './components/CollectionItems';

interface CollectionPageProps {
  params: {
    id: string;
  };
}

async function getCollection(id: string) {
  const collection = await prisma.collection.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          image: true,
        },
      },
      items: {
        include: {
          collection: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      },
    },
  });

  return collection;
}

export async function generateMetadata({ params }: CollectionPageProps) {
  const collection = await getCollection(params.id);
  
  if (!collection) {
    return {
      title: 'Koleksiyon Bulunamadı | Edebi Haritam',
    };
  }

  return {
    title: `${collection.name} | Edebi Haritam`,
    description: collection.description || `${collection.user.name || 'Kullanıcı'} tarafından oluşturulan koleksiyon`,
  };
}

export default async function CollectionPage({ params }: CollectionPageProps) {
  const session = await getServerSession(authOptions);
  const collection = await getCollection(params.id);

  if (!collection) {
    notFound();
  }

  const isOwner = session?.user?.email === collection.user.name;

  return (
    <div className="container mx-auto px-4 py-8">
      {session && <ViewTracker collectionId={collection.id} />}

      <div className="bg-white dark:bg-gray-800 shadow-md rounded-lg p-6 mb-8">
        <div className="flex items-center mb-6">
          {collection.user.image ? (
            <Image 
              src={collection.user.image} 
              alt={collection.user.name || 'Kullanıcı'} 
              width={48} 
              height={48} 
              className="rounded-full mr-4"
            />
          ) : (
            <div className="w-12 h-12 bg-gray-300 rounded-full mr-4 flex items-center justify-center">
              <span className="text-gray-600 text-lg">{collection.user.name?.substring(0, 1) || '?'}</span>
            </div>
          )}
          <div>
            <h1 className="text-3xl font-bold mb-1">{collection.name}</h1>
            <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
              <span className="mr-4">
                {collection.user.name || 'İsimsiz Kullanıcı'} tarafından
              </span>
              <span>
                {format(new Date(collection.createdAt), 'PP', { locale: tr })}
              </span>
            </div>
          </div>
        </div>

        {collection.description && (
          <p className="text-gray-600 dark:text-gray-300 mb-6">{collection.description}</p>
        )}
        
        <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
          <span className="mr-4">{collection.items.length} öğe</span>
          <span>{collection.views} görüntülenme</span>
        </div>
      </div>

      {isOwner && (
        <div className="mb-8">
          <Link 
            href={`/koleksiyonlar/${collection.id}/ekle`}
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md"
          >
            Koleksiyona Öğe Ekle
          </Link>
        </div>
      )}

      <CollectionItems items={collection.items} />
    </div>
  );
} 