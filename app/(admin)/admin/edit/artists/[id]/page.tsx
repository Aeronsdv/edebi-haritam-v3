'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { Brain, Clock, Eye, Save, X, Languages, ImageIcon } from 'lucide-react';

interface Artist {
  id: string;
  name: string;
  image: string;
  gallery: string[];
  content_tr: string;
  content_en: string;
  content_edb: string;
  content_edb_en: string;
  map: string;
  source: Array<{source: string; source_des?: string}> | string;
  isPublished: boolean;
  lastUpdateUser: {
    userId: string;
    userName: string;
  };
  books?: Book[];
}

interface Book {
  id: string;
  name: string;
  artistId: string;
}

export default function ArtistEditPage() {
  const [artist, setArtist] = useState<Artist | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showTurkish, setShowTurkish] = useState(true);
  const { data: session } = useSession();
  const params = useParams();
  const router = useRouter();
  const artistId = params.id as string;

  const [formData, setFormData] = useState({
    name: '',
    image: '',
    content_tr: '',
    content_en: '',
    content_edb: '',
    content_edb_en: '',
    map: '',
    gallery: [] as string[],
    source: [] as Array<{source: string; source_des?: string}>,
    userNotes: '',
  });

  useEffect(() => {
    const fetchArtist = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/artist/${artistId}`);
        
        if (!response.ok) {
          throw new Error('Sanatçı bilgileri yüklenirken bir hata oluştu');
        }
        
        const data = await response.json();
        setArtist(data);
        setFormData({
          name: data.name || '',
          image: data.image || '',
          content_tr: data.content_tr || '',
          content_en: data.content_en || '',
          content_edb: data.content_edb || '',
          content_edb_en: data.content_edb_en || '',
          map: data.map || '',
          gallery: data.gallery || [],
          source: Array.isArray(data.source) ? data.source : [],
          userNotes: '',
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Bir hata oluştu');
      } finally {
        setLoading(false);
      }
    };

    if (artistId) {
      fetchArtist();
    }
  }, [artistId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch(`/api/admin/artist/${artistId}/edit`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        router.push('/admin/manage/artists');
        router.refresh();
      }
    } catch (error) {
      console.error('Düzenleme hatası:', error);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 flex justify-center items-center h-64">
        <div className="loader">Yükleniyor...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-red-500/15 border-red-500/15 border-2 text-red-500 px-4 py-3 rounded-xl">
          {error}
        </div>
      </div>
    );
  }

  if (!artist) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center py-10">
          <p className="text-gray-500">Sanatçı bulunamadı.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col lg:flex-row gap-8">
        <div className="lg:w-1/3">
          <div className="bg-neutral-900 rounded-3xl p-4 mb-6">
            <div className="relative h-64 w-full mb-4">
              {formData.image ? (
                <Image
                  src={formData.image}
                  alt={formData.name}
                  fill
                  className="object-cover rounded-3xl"
                />
              ) : (
                <div className="h-full w-full bg-white/5 flex items-center justify-center rounded-3xl">
                  <ImageIcon size={48} className="text-gray-500" />
                </div>
              )}
            </div>
            
            <input
              type="text"
              value={formData.image}
              onChange={(e) => setFormData({...formData, image: e.target.value})}
              placeholder="Resim URL'si"
              className="w-full p-3 bg-white/5 rounded-xl text-white mb-4"
            />
            
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              placeholder="Sanatçı Adı"
              className="w-full p-3 bg-white/5 rounded-xl text-white text-xl font-bold text-center"
            />
          </div>

          <div className="bg-neutral-900 rounded-3xl p-4 mb-6">
            <h2 className="text-xl font-semibold mb-4">Harita</h2>
            <input
              type="text"
              value={formData.map}
              onChange={(e) => setFormData({...formData, map: e.target.value})}
              placeholder="Harita URL'si"
              className="w-full p-3 bg-white/5 rounded-xl text-white mb-4"
            />
            {formData.map && (
              <div className="w-full h-32 rounded-xl overflow-hidden">
                <iframe
                  src={formData.map}
                  width="100%"
                  height="100%"
                  style={{border: 0}}
                  allowFullScreen={false}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            )}
          </div>

          <div className="bg-neutral-900 rounded-3xl p-4">
            <h2 className="text-xl font-semibold mb-4">Kaynaklar</h2>
            {formData.source.map((src, index) => (
              <div key={index} className="mb-4 space-y-2">
                <input
                  type="text"
                  value={src.source}
                  onChange={(e) => {
                    const newSources = [...formData.source];
                    newSources[index] = { ...src, source: e.target.value };
                    setFormData({...formData, source: newSources});
                  }}
                  placeholder="Kaynak URL'si"
                  className="w-full p-3 bg-white/5 rounded-xl text-white"
                />
                <input
                  type="text"
                  value={src.source_des || ''}
                  onChange={(e) => {
                    const newSources = [...formData.source];
                    newSources[index] = { ...src, source_des: e.target.value };
                    setFormData({...formData, source: newSources});
                  }}
                  placeholder="Kaynak Açıklaması"
                  className="w-full p-3 bg-white/5 rounded-xl text-white"
                />
                <button
                  onClick={() => {
                    const newSources = formData.source.filter((_, i) => i !== index);
                    setFormData({...formData, source: newSources});
                  }}
                  className="w-full p-3 bg-red-500/15 text-red-500 rounded-xl flex items-center justify-center gap-2"
                >
                  <X size={18} /> Kaynağı Sil
                </button>
              </div>
            ))}
            <button
              onClick={() => setFormData({
                ...formData,
                source: [...formData.source, { source: '' }]
              })}
              className="w-full p-3 bg-blue-500/15 text-blue-500 rounded-xl"
            >
              + Yeni Kaynak Ekle
            </button>
          </div>
        </div>

        <div className="lg:w-2/3">
          <div className="flex justify-between items-center mb-6 bg-neutral-900 rounded-3xl p-3">
            <button
              onClick={handleSubmit}
              className="hover:bg-white/5 px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center text-green-500"
            >
              <Save size={18} /> Kaydet
            </button>
            
            <button
              onClick={() => setShowTurkish(!showTurkish)}
              className="bg-white/5 px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center"
            >
              <Languages size={18} /> {showTurkish ? 'English' : 'Türkçe'}
            </button>
            
            <Link
              href="/ai"
              className="ai hover:bg-white/5 px-4 py-3 rounded-xl text-lg font-semibold flex gap-2 items-center transition-all"
            >
              <Brain size={18} /> AI
            </Link>
          </div>

          {showTurkish ? (
            <>
              <div className="mb-8">
                <h2 className="text-2xl font-bold mb-4">Hakkında (Türkçe)</h2>
                <textarea
                  value={formData.content_tr}
                  onChange={(e) => setFormData({...formData, content_tr: e.target.value})}
                  className="w-full p-4 bg-neutral-900 rounded-3xl text-white min-h-[300px]"
                  placeholder="Sanatçı hakkında Türkçe içerik..."
                />
              </div>

              <div className="mb-8">
                <h2 className="text-2xl font-bold mb-4">Edebi Kişiliği (Türkçe)</h2>
                <textarea
                  value={formData.content_edb}
                  onChange={(e) => setFormData({...formData, content_edb: e.target.value})}
                  className="w-full p-4 bg-neutral-900 rounded-3xl text-white min-h-[300px]"
                  placeholder="Sanatçının edebi kişiliği hakkında Türkçe içerik..."
                />
              </div>
            </>
          ) : (
            <>
              <div className="mb-8">
                <h2 className="text-2xl font-bold mb-4">About (English)</h2>
                <textarea
                  value={formData.content_en}
                  onChange={(e) => setFormData({...formData, content_en: e.target.value})}
                  className="w-full p-4 bg-neutral-900 rounded-3xl text-white min-h-[300px]"
                  placeholder="Content about the artist in English..."
                />
              </div>

              <div className="mb-8">
                <h2 className="text-2xl font-bold mb-4">Literary Personality (English)</h2>
                <textarea
                  value={formData.content_edb_en}
                  onChange={(e) => setFormData({...formData, content_edb_en: e.target.value})}
                  className="w-full p-4 bg-neutral-900 rounded-3xl text-white min-h-[300px]"
                  placeholder="Content about the artist's literary personality in English..."
                />
              </div>
            </>
          )}

          <div className="mb-8">
            <h2 className="text-2xl font-bold mb-4">Galeri</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {formData.gallery.map((img, index) => (
                <div key={index} className="relative">
                  <div className="relative h-64 w-full">
                    <Image
                      src={img}
                      alt={`${formData.name} - ${index + 1}`}
                      fill
                      className="object-cover rounded-3xl"
                    />
                  </div>
                  <button
                    onClick={() => {
                      const newGallery = formData.gallery.filter((_, i) => i !== index);
                      setFormData({...formData, gallery: newGallery});
                    }}
                    className="absolute top-2 right-2 p-2 bg-red-500/15 text-red-500 rounded-xl"
                  >
                    <X size={18} />
                  </button>
                </div>
              ))}
              <div className="h-64 w-full bg-neutral-900 rounded-3xl flex items-center justify-center">
                <input
                  type="text"
                  placeholder="Resim URL'si ekle"
                  className="w-3/4 p-3 bg-white/5 rounded-xl text-white"
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      const input = e.target as HTMLInputElement;
                      if (input.value.trim()) {
                        setFormData({
                          ...formData,
                          gallery: [...formData.gallery, input.value.trim()]
                        });
                        input.value = '';
                      }
                    }
                  }}
                />
              </div>
            </div>
          </div>

          <div className="mb-8">
            <h2 className="text-2xl font-bold mb-4">Düzenleme Notları</h2>
            <textarea
              value={formData.userNotes}
              onChange={(e) => setFormData({...formData, userNotes: e.target.value})}
              className="w-full p-4 bg-neutral-900 rounded-3xl text-white"
              placeholder="Yaptığınız değişiklikleri açıklayın..."
            />
          </div>
        </div>
      </div>
    </div>
  );
}
