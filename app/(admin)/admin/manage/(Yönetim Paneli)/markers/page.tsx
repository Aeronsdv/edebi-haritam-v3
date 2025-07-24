"use client";

import { useState, useEffect } from 'react';
import { MapPin, Edit, Search, Filter, Calendar, Eye } from 'lucide-react';
import BackButton from '@/components/BackButton';
import MarkerDeleteButton from '@/components/admin/MarkerDeleteButton';
import Image from 'next/image';

interface Marker {
  id: string;
  title: string;
  description: string;
  lat: number;
  lng: number;
  category: string;
  image?: string;
  artistId?: string;
  createdAt: string;
  updatedAt: string;
  artist?: {
    id: string;
    name: string;
  };
  _count: {
    routes: number;
  };
}

interface Artist {
  id: string;
  name: string;
}

const categoryLabels: Record<string, string> = {
  LIVING_PLACE: 'Yaşadığı Yer',
  BURIAL_PLACE: 'Mezar Yeri',
  WORKING_PLACE: 'Çalıştığı Yer',
  EDUCATION_RECEIVED: 'Eğitim Aldığı Yer',
  EDUCATION_GIVEN: 'Eğitim Verdiği Yer',
};

const categoryColors: Record<string, string> = {
  LIVING_PLACE: 'bg-blue-500',
  BURIAL_PLACE: 'bg-gray-500',
  WORKING_PLACE: 'bg-green-500',
  EDUCATION_RECEIVED: 'bg-purple-500',
  EDUCATION_GIVEN: 'bg-orange-500',
};

export default function MarkersManagePage() {
  const [markers, setMarkers] = useState<Marker[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedArtist, setSelectedArtist] = useState<string>('');
  const [editingMarker, setEditingMarker] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Marker>>({});

  useEffect(() => {
    fetchMarkers();
    fetchArtists();
  }, []);

  const fetchArtists = async () => {
    try {
      const response = await fetch('/api/artists/list');
      if (response.ok) {
        const data = await response.json();
        setArtists(data);
      }
    } catch (error) {
      console.error('Artists fetch error:', error);
    }
  };

  const fetchMarkers = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/admin/markers');
      
      if (!response.ok) {
        throw new Error('Markerlar yüklenirken hata oluştu');
      }
      
      const data = await response.json();
      setMarkers(data);
    } catch (error) {
      console.error('Fetch error:', error);
      setError(error instanceof Error ? error.message : 'Bilinmeyen hata');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (deletedId: string) => {
    setMarkers(markers.filter(marker => marker.id !== deletedId));
  };

  const handleEdit = (marker: Marker) => {
    setEditingMarker(marker.id);
    setEditForm({
      ...marker,
      artistId: marker.artist?.id || ''
    });
  };

  const generateAutoTitle = (artistId: string, category: string) => {
    const artist = artists.find(a => a.id === artistId);
    if (!artist) return '';
    
    const categoryLabel = categoryLabels[category];
    return `${artist.name}'ın ${categoryLabel}`;
  };

  const handleAutoGenerate = () => {
    if (!editForm.artistId || !editForm.category) return;
    
    const autoTitle = generateAutoTitle(editForm.artistId, editForm.category);
    setEditForm({
      ...editForm,
      title: autoTitle
    });
  };

  const handleSaveEdit = async () => {
    if (!editingMarker || !editForm) return;

    try {
      const response = await fetch('/api/admin/markers', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: editingMarker,
          ...editForm,
        }),
      });

      if (!response.ok) {
        throw new Error('Marker güncellenirken hata oluştu');
      }

      const updatedMarker = await response.json();
      setMarkers(markers.map(marker => 
        marker.id === editingMarker ? { ...marker, ...updatedMarker } : marker
      ));
      setEditingMarker(null);
      setEditForm({});
    } catch (error) {
      console.error('Update error:', error);
      alert('Marker güncellenirken bir hata oluştu.');
    }
  };

  const handleCancelEdit = () => {
    setEditingMarker(null);
    setEditForm({});
  };

  const filteredMarkers = markers.filter(marker => {
    const matchesSearch = marker.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         marker.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (marker.artist?.name.toLowerCase().includes(searchTerm.toLowerCase()) || false);
    const matchesCategory = selectedCategory === '' || marker.category === selectedCategory;
    const matchesArtist = selectedArtist === '' || marker.artist?.id === selectedArtist;
    return matchesSearch && matchesCategory && matchesArtist;
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="flex flex-col mx-auto items-center justify-center max-w-[98.6rem] max-sm:pl-5 max-sm:pr-5 pb-24">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col mx-auto items-center justify-center max-w-[98.6rem] max-sm:pl-5 max-sm:pr-5 pb-24">
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-6 text-center">
          <h3 className="text-red-400 text-lg font-semibold mb-2">Hata Oluştu</h3>
          <p className="text-red-300">{error}</p>
          <button 
            onClick={fetchMarkers}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-all"
          >
            Tekrar Dene
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col mx-auto items-center justify-center max-w-[98.6rem] max-sm:pl-5 max-sm:pr-5 pb-24">
      {/* Header */}
      <div className='flex items-center mb-6'>
        <BackButton />
        <h1 className='text-4xl font-semibold mx-4'>Marker Yönetimi</h1>
        <div className="ml-auto flex items-center gap-2 text-sm text-gray-400">
          <MapPin size={16} />
          <span>Toplam {markers.length} marker</span>
        </div>
      </div>

      {/* Filters */}
      <div className="w-full bg-neutral-900 p-4 rounded-xl mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Marker başlığı, açıklama veya sanatçı ara..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          
          {/* Category Filter */}
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="pl-10 pr-8 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none"
            >
              <option value="">Tüm Kategoriler</option>
              {Object.entries(categoryLabels).map(([key, label]) => (
                <option key={key} value={key} className="bg-neutral-900">
                  {label}
                </option>
              ))}
            </select>
          </div>

          {/* Artist Filter */}
          <div className="relative">
            <select
              value={selectedArtist}
              onChange={(e) => setSelectedArtist(e.target.value)}
              className="pl-4 pr-8 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none"
            >
              <option value="">Tüm Sanatçılar</option>
              {artists.map((artist) => (
                <option key={artist.id} value={artist.id} className="bg-neutral-900">
                  {artist.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Markers Grid */}
      {filteredMarkers.length === 0 ? (
        <div className="w-full bg-neutral-900 p-8 rounded-xl text-center">
          <MapPin size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-xl font-semibold text-gray-300 mb-2">
            {searchTerm || selectedCategory ? 'Arama kriterlerinize uygun marker bulunamadı' : 'Henüz marker eklenmemiş'}
          </h3>
          <p className="text-gray-400">
            {searchTerm || selectedCategory ? 'Farklı arama kriterleri deneyin' : 'İlk marker\'ınızı eklemek için admin panelini kullanın'}
          </p>
        </div>
      ) : (
        <div className="w-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMarkers.map((marker) => (
            <div key={marker.id} className="bg-neutral-900 rounded-xl p-4 border border-white/5">
              {editingMarker === marker.id ? (
                /* Edit Form */
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={editForm.title || ''}
                      onChange={(e) => setEditForm({...editForm, title: e.target.value})}
                      className="flex-1 p-2 bg-white/5 border border-white/10 rounded-lg"
                      placeholder="Marker başlığı"
                    />
                    {editForm.artistId && editForm.category && (
                      <button
                        type="button"
                        onClick={handleAutoGenerate}
                        className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all text-sm whitespace-nowrap"
                      >
                        Otomatik Oluştur
                      </button>
                    )}
                  </div>
                  <textarea
                    value={editForm.description || ''}
                    onChange={(e) => setEditForm({...editForm, description: e.target.value})}
                    className="w-full p-2 bg-white/5 border border-white/10 rounded-lg h-20 resize-none"
                    placeholder="Marker açıklaması"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      step="any"
                      value={editForm.lat || ''}
                      onChange={(e) => setEditForm({...editForm, lat: parseFloat(e.target.value)})}
                      className="w-full p-2 bg-white/5 border border-white/10 rounded-lg"
                      placeholder="Enlem"
                    />
                    <input
                      type="number"
                      step="any"
                      value={editForm.lng || ''}
                      onChange={(e) => setEditForm({...editForm, lng: parseFloat(e.target.value)})}
                      className="w-full p-2 bg-white/5 border border-white/10 rounded-lg"
                      placeholder="Boylam"
                    />
                  </div>
                  <select
                    value={editForm.category || ''}
                    onChange={(e) => setEditForm({...editForm, category: e.target.value})}
                    className="w-full p-2 bg-white/5 border border-white/10 rounded-lg"
                  >
                    {Object.entries(categoryLabels).map(([key, label]) => (
                      <option key={key} value={key} className="bg-neutral-900">
                        {label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={editForm.artistId || ''}
                    onChange={(e) => setEditForm({...editForm, artistId: e.target.value || undefined})}
                    className="w-full p-2 bg-white/5 border border-white/10 rounded-lg"
                  >
                    <option value="" className="bg-neutral-900">Sanatçı Seç (Opsiyonel)</option>
                    {artists.map((artist) => (
                      <option key={artist.id} value={artist.id} className="bg-neutral-900">
                        {artist.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={editForm.image || ''}
                    onChange={(e) => setEditForm({...editForm, image: e.target.value})}
                    className="w-full p-2 bg-white/5 border border-white/10 rounded-lg"
                    placeholder="Resim URL'si (opsiyonel)"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={handleSaveEdit}
                      className="flex-1 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-all"
                    >
                      Kaydet
                    </button>
                    <button
                      onClick={handleCancelEdit}
                      className="flex-1 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-all"
                    >
                      İptal
                    </button>
                  </div>
                </div>
              ) : (
                /* Display Mode */
                <>
                  {/* Header with image and category */}
                  <div className="flex items-start gap-3 mb-3">
                    {marker.image ? (
                      <div className="relative w-12 h-12 rounded-lg overflow-hidden flex-shrink-0">
                        <Image 
                          src={marker.image} 
                          alt={marker.title}
                          fill
                          className="object-cover"
                        />
                      </div>
                    ) : (
                      <div className="w-12 h-12 bg-white/5 rounded-lg flex items-center justify-center flex-shrink-0">
                        <MapPin size={20} className="text-gray-400" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-white truncate mb-1">
                        {marker.title}
                      </h3>
                      <div className={`inline-flex px-2 py-1 rounded-full text-xs text-white ${categoryColors[marker.category] || 'bg-gray-500'}`}>
                        {categoryLabels[marker.category] || marker.category}
                      </div>
                    </div>
                  </div>

                  {/* Description */}
                  <p className="text-gray-300 text-sm mb-3 line-clamp-2">
                    {marker.description}
                  </p>

                  {/* Artist Info */}
                  {marker.artist && (
                    <div className="mb-3">
                      <span className="inline-flex px-2 py-1 rounded-full text-xs bg-purple-500/20 text-purple-300">
                        {marker.artist.name}
                      </span>
                    </div>
                  )}

                  {/* Coordinates */}
                  <div className="text-xs text-gray-400 mb-3 font-mono">
                    {marker.lat.toFixed(6)}, {marker.lng.toFixed(6)}
                  </div>

                  {/* Stats */}
                  <div className="flex items-center gap-4 text-xs text-gray-400 mb-4">
                    <div className="flex items-center gap-1">
                      <Eye size={12} />
                      <span>{marker._count.routes} rotada</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Calendar size={12} />
                      <span>{formatDate(marker.createdAt)}</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between pt-3 border-t border-white/5">
                    <button
                      onClick={() => handleEdit(marker)}
                      className="flex items-center gap-2 px-3 py-2 text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 rounded-lg transition-all text-sm"
                    >
                      <Edit size={14} />
                      Düzenle
                    </button>
                    
                    <MarkerDeleteButton
                      markerId={marker.id}
                      markerTitle={marker.title}
                      onDelete={handleDelete}
                    />
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
