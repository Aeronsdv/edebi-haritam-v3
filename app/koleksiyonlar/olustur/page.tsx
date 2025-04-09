import React from 'react';
import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import CreateCollectionForm from './components/CreateCollectionForm';

export const metadata = {
  title: 'Yeni Koleksiyon Oluştur | Edebi Haritam',
  description: 'Kitaplar ve yazarlardan oluşan kendi koleksiyonunuzu oluşturun.',
};

export default async function CreateCollectionPage() {
  const session = await getServerSession(authOptions);

  // Redirect to login if not authenticated
  if (!session) {
    redirect('/api/auth/signin');
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Yeni Koleksiyon Oluştur</h1>
      
      <div className="bg-white dark:bg-gray-800 shadow-md rounded-lg p-6">
        <CreateCollectionForm />
      </div>
    </div>
  );
} 