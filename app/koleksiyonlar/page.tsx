import React from 'react';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import CollectionList from './components/CollectionList';

export const metadata = {
  title: 'Koleksiyonlar | Edebi Haritam',
  description: 'Kullanıcıların oluşturduğu edebi koleksiyonları keşfedin.',
};

async function getCollections() {
  // Fetch collections ordered by views (popularity)
  const collections = await prisma.collection.findMany({
    select: {
      id: true,
      name: true,
      description: true,
      views: true,
      createdAt: true,
      updatedAt: true,
      user: {
        select: {
          id: true,
          name: true,
          image: true,
        },
      },
      _count: {
        select: {
          items: true,
        },
      },
    },
    orderBy: {
      views: 'desc',
    },
    take: 20,
  });

  return collections;
}

export default async function CollectionsPage() {
  const session = await getServerSession(authOptions);
  const collections = await getCollections();

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Koleksiyonlar</h1>
        {session && (
          <Link 
            href="/koleksiyonlar/olustur"
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md"
          >
            Yeni Koleksiyon Oluştur
          </Link>
        )}
      </div>
      
      <CollectionList collections={collections} />
    </div>
  );
}
