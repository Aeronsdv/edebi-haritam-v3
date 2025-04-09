"use client";

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface CollectionItem {
  id: string;
  itemId: string;
  itemType: 'BOOK' | 'ARTIST';
  note?: string | null;
  book?: {
    id: string;
    name: string;
    artist: {
      name: string;
    };
  } | null;
  artist?: {
    id: string;
    name: string;
  } | null;
}

interface Collection {
  id: string;
  name: string;
  description?: string;
  views: number;
  items: CollectionItem[];
  user: {
    name?: string | null;
    image?: string | null;
  };
  createdAt: string;
}

export default function CollectionsPage() {
  const { data: session } = useSession();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [selectedTab, setSelectedTab] = useState<'all' | 'mine'>('all');
  const [newCollection, setNewCollection] = useState({
    name: '',
    description: '',
  });
  const [itemNote, setItemNote] = useState('');
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [selectedItem, setSelectedItem] = useState<{collectionId: string, itemId: string, itemType: 'BOOK' | 'ARTIST'} | null>(null);

  useEffect(() => {
    fetchCollections();
  }, [selectedTab]);

  // Koleksiyonları getir ve popülerliğe göre sırala
  const fetchCollections = async () => {
    try {
      const endpoint = selectedTab === 'mine' && session?.user ? 
        '/api/collections?type=mine' : 
        '/api/collections?type=all';
      
      const response = await fetch(endpoint);
      if (response.ok) {
        const data = await response.json();
        // Popülerlik algoritması: views * 1 + items.length * 0.5
        const sortedCollections = data.sort((a: Collection, b: Collection) => {
          const scoreA = a.views + (a.items.length * 0.5);
          const scoreB = b.views + (b.items.length * 0.5);
          return scoreB - scoreA;
        });
        setCollections(sortedCollections);
      }
    } catch (error) {
      console.error('Koleksiyonlar yüklenirken hata:', error);
    }
  };

  const createCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    const response = await fetch('/api/collections', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(newCollection),
    });

    if (response.ok) {
      setIsCreating(false);
      setNewCollection({ name: '', description: '' });
      fetchCollections();
    }
  };

  const addNote = async () => {
    if (!selectedItem) return;

    try {
      const response = await fetch(`/api/collections/${selectedItem.collectionId}/items/note`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          itemId: selectedItem.itemId,
          itemType: selectedItem.itemType,
          note: itemNote,
        }),
      });

      if (response.ok) {
        setIsAddingNote(false);
        setItemNote('');
        setSelectedItem(null);
        fetchCollections();
      }
    } catch (error) {
      console.error('Not eklenirken hata:', error);
    }
  };

  const incrementViews = async (collectionId: string) => {
    try {
      await fetch(`/api/collections/${collectionId}/increment-views`, {
        method: 'POST',
      });
      fetchCollections();
    } catch (error) {
      console.error('Görüntüleme eklenirken hata:', error);
    }
  };

  if (!session) {
    return (
      <div className="container mx-auto p-4">
        <p className="text-center">Bu sayfayı görüntülemek için giriş yapmalısınız.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">Koleksiyonlar</h1>

      <Tabs defaultValue="all" className="mb-6" value={selectedTab} onValueChange={(value) => setSelectedTab(value as 'all' | 'mine')}>
        <TabsList>
          <TabsTrigger value="all">Tüm Koleksiyonlar</TabsTrigger>
          <TabsTrigger value="mine">Koleksiyonlarım</TabsTrigger>
        </TabsList>
      </Tabs>

      {selectedTab === 'mine' && (
        <>
          {!isCreating && (
            <Button onClick={() => setIsCreating(true)} className="mb-4">
              Yeni Koleksiyon Oluştur
            </Button>
          )}

          {isCreating && (
            <Card className="p-4 mb-4">
              <form onSubmit={createCollection}>
                <div className="space-y-4">
                  <div>
                    <label className="block mb-1">Koleksiyon Adı</label>
                    <input
                      type="text"
                      className="w-full p-2 border rounded"
                      value={newCollection.name}
                      onChange={(e) =>
                        setNewCollection({ ...newCollection, name: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div>
                    <label className="block mb-1">Açıklama</label>
                    <textarea
                      className="w-full p-2 border rounded"
                      value={newCollection.description}
                      onChange={(e) =>
                        setNewCollection({
                          ...newCollection,
                          description: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button type="submit">Oluştur</Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsCreating(false)}
                    >
                      İptal
                    </Button>
                  </div>
                </div>
              </form>
            </Card>
          )}
        </>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {collections.map((collection) => (
          <Card 
            key={collection.id} 
            className="p-4 cursor-pointer hover:shadow-lg transition-shadow"
            onClick={() => incrementViews(collection.id)}
          >
            <div className="flex items-center gap-2 mb-2">
              {collection.user.image && (
                <img
                  src={collection.user.image}
                  alt={collection.user.name || 'Kullanıcı'}
                  className="w-8 h-8 rounded-full"
                />
              )}
              <span className="text-sm text-gray-600">
                {collection.user.name || 'Anonim'}
              </span>
            </div>
            <h2 className="text-xl font-semibold mb-2">{collection.name}</h2>
            {collection.description && (
              <p className="text-gray-600 mb-4">{collection.description}</p>
            )}
            <div className="flex items-center gap-4 mb-4 text-sm text-gray-500">
              <span>{collection.views} görüntülenme</span>
              <span>{collection.items.length} öğe</span>
            </div>

            <div className="space-y-2">
              {collection.items.map((item) => (
                <div key={item.id} className="bg-gray-50 p-3 rounded">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-medium">
                        {item.itemType === 'BOOK' ? item.book?.name : item.artist?.name}
                      </h3>
                      {item.itemType === 'BOOK' && item.book?.artist && (
                        <p className="text-sm text-gray-600">{item.book.artist.name}</p>
                      )}
                      {item.note && (
                        <p className="text-sm text-gray-600 mt-2 italic">"{item.note}"</p>
                      )}
                    </div>
                    {session?.user && collection.user.name === session.user.name && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedItem({
                            collectionId: collection.id,
                            itemId: item.itemId,
                            itemType: item.itemType
                          });
                          setItemNote(item.note || '');
                          setIsAddingNote(true);
                        }}
                      >
                        {item.note ? 'Notu Düzenle' : 'Not Ekle'}
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>

      <Dialog open={isAddingNote} onOpenChange={setIsAddingNote}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Not Ekle/Düzenle</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <textarea
              className="w-full p-2 border rounded"
              placeholder="Bu öğeyi neden koleksiyonunuza eklediğinizi yazın..."
              value={itemNote}
              onChange={(e) => setItemNote(e.target.value)}
              rows={4}
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setIsAddingNote(false)}>
                İptal
              </Button>
              <Button onClick={addNote}>Kaydet</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );