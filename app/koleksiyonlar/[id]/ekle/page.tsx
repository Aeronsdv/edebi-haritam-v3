import React from 'react';
import { notFound, redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import AddCollectionItemForm from './components/AddCollectionItemForm';

interface AddItemPageProps {
  params: {
    id: string;
  };
}

async function getCollection(id: string, userEmail: string | null | undefined) {
  const collection = await prisma.collection.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  // Check if collection exists and belongs to the current user
  if (!collection || collection.user.email !== userEmail) {
    return null;
  }

  return collection;
}

export async function generateMetadata({ params }: AddItemPageProps) {
  const session = await getServerSession(authOptions);
  const collection = await getCollection(params.id, session?.user?.email);
  
  if (!collection) {
    return {
      title: 'Koleksiyon Bulunamadı | Edebi Haritam',
    };
  }

  return {
    title: `${collection.name} Koleksiyonuna Öğe Ekle | Edebi Haritam`,
    description: `${collection.name} koleksiyonunuza kitap veya yazar ekleyin.`,
  };
}

export default async function AddCollectionItemPage({ params }: AddItemPageProps) {
  const session = await getServerSession(authOptions);

  // Redirect to login if not authenticated
  if (!session) {
    redirect('/api/auth/signin');
  }

  const collection = await getCollection(params.id, session?.user?.email);

  // If collection doesn't exist or doesn't belong to the current user
  if (!collection) {
    notFound();
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-2">Koleksiyona Öğe Ekle</h1>
      <p className="text-gray-600 dark:text-gray-400 mb-8">
        {collection.name} koleksiyonunuza kitap veya yazar ekleyin
      </p>
      
      <div className="bg-white dark:bg-gray-800 shadow-md rounded-lg p-6">
        <AddCollectionItemForm collectionId={collection.id} />
      </div>
    </div>
  );
} 