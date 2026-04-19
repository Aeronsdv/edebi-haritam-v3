'use client';

import { useState, useEffect, useMemo } from 'react';
import { User, MessageSquare, Star, Trash2, Send, Search, SlidersHorizontal, X } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatDistanceToNow } from 'date-fns';
import { tr } from 'date-fns/locale';
import Image from 'next/image';
import { useSession } from 'next-auth/react';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/components/ui/use-toast';

function hexToRgba(hex: string | null | undefined, alpha: number) {
  if (!hex) return undefined;
  const r = parseInt(hex.slice(1, 3), 16) || 0;
  const g = parseInt(hex.slice(3, 5), 16) || 0;
  const b = parseInt(hex.slice(5, 7), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

interface Review {
    id: string;
    content: string;
    rating: number;
    createdAt: string;
    reviewerId: string;
    reviewer: {
        id: string;
        name: string | null;
        image: string | null;
        isAdmin: boolean;
    };
}

interface UserReviewsSectionProps {
    userId: string;
    themeColor?: string | null;
    buttonColor?: string | null;
}

export function UserReviewsSection({ userId, themeColor, buttonColor }: UserReviewsSectionProps) {
    const { data: session } = useSession();
    const [reviews, setReviews] = useState<Review[]>([]);
    const [loading, setLoading] = useState(true);
    const [showReviewForm, setShowReviewForm] = useState(false);
    const [rating, setRating] = useState(5);
    const [content, setContent] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // Modal ve Filtre Durumları
    const [showModal, setShowModal] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [ratingFilter, setRatingFilter] = useState<number | null>(null);
    const [sortBy, setSortBy] = useState<'newest' | 'highest' | 'lowest'>('newest');

    const filteredReviews = useMemo(() => {
        let result = [...reviews];
        
        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            result = result.filter(r => 
                (r.reviewer.name?.toLowerCase() || '').includes(query) || 
                r.content.toLowerCase().includes(query)
            );
        }
        
        if (ratingFilter !== null) {
            result = result.filter(r => r.rating === ratingFilter);
        }
        
        if (sortBy === 'newest') {
             result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        } else if (sortBy === 'highest') {
             result.sort((a, b) => b.rating - a.rating);
        } else if (sortBy === 'lowest') {
             result.sort((a, b) => a.rating - b.rating);
        }
        
        return result;
    }, [reviews, searchQuery, ratingFilter, sortBy]);

    const displayedReviews = [...reviews]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 2);

    const fetchReviews = async () => {
        try {
            const res = await fetch(`/api/users/${userId}/reviews`);
            if (res.ok) {
                const data = await res.json();
                setReviews(data.reviews);
            }
        } catch (error) {
            console.error('Failed to fetch reviews', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchReviews();
    }, [userId]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!content.trim()) return;

        setSubmitting(true);
        try {
            const res = await fetch(`/api/users/${userId}/reviews`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ content, rating }),
            });

            if (res.ok) {
                toast({
                    title: "Başarılı",
                    description: "Değerlendirmeniz kaydedildi.",
                });
                setContent('');
                setRating(5);
                setShowReviewForm(false);
                fetchReviews(); // Yorumları yenile
            } else {
                const err = await res.json();
                toast({
                    title: "Hata",
                    description: err.error || "Bir hata oluştu",
                    variant: "destructive"
                });
            }
        } catch (error) {
            toast({
                title: "Hata",
                description: "Bir hata oluştu",
                variant: "destructive"
            });
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (reviewId: string) => {
        if (!confirm('Bu değerlendirmeyi silmek istediğinize emin misiniz?')) return;

        try {
            const res = await fetch(`/api/users/${userId}/reviews/${reviewId}`, {
                method: 'DELETE',
            });

            if (res.ok) {
                toast({
                    title: "Silindi",
                    description: "Değerlendirme başarıyla silindi.",
                });
                setReviews(prev => prev.filter(r => r.id !== reviewId));
            } else {
                toast({
                    title: "Hata",
                    description: "Silinirken bir hata oluştu.",
                    variant: "destructive"
                });
            }
        } catch (error) {
            toast({
                title: "Hata",
                description: "Bir hata oluştu",
                variant: "destructive"
            });
        }
    };

    const isOwnProfile = session?.user?.id === userId;
    const hasReviewed = reviews.some(r => r.reviewerId === session?.user?.id);

    return (
        <>
            <Card className="flex-grow border-0 rounded-none bg-transparent shadow-none">
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center space-x-3">
                        <div 
                            className="p-2 bg-blue-500 rounded-xl"
                            style={buttonColor ? { backgroundColor: 'var(--user-button-bg)' } : undefined}
                        >
                            <MessageSquare 
                                className="w-5 h-5 text-white" 
                                style={buttonColor ? { color: 'var(--user-button-text)' } : undefined}
                            />
                        </div>
                        <h3 className="text-xl font-bold dark:text-white tracking-tight">Kullanıcı Değerlendirmeleri</h3>
                    </div>

                    {session?.user && !isOwnProfile && !hasReviewed && !showReviewForm && (
                        <Button
                            size="sm"
                            onClick={() => setShowReviewForm(true)}
                            className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl hover:scale-105 transition-all active:scale-95 active:rounded-3xl overflow-hidden [mask-image:radial-gradient(white,black)] [transform:translateZ(0)]"
                            style={buttonColor ? { backgroundColor: 'var(--user-button-bg)', color: 'var(--user-button-text)' } : undefined}
                        >
                            Değerlendir
                        </Button>
                    )}
                </div>

                {showReviewForm && (
                    <div 
                        className="mb-6 p-5 rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5"
                        style={themeColor ? { backgroundColor: 'var(--user-theme-bg)', borderColor: 'var(--user-theme-border)' } : undefined}
                    >
                        <h4 className="font-bold dark:text-white mb-3">Değerlendirme Bırak</h4>
                        <div className="flex space-x-1 mb-4 text-neutral-300">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                    key={star}
                                    type="button"
                                    onClick={() => setRating(star)}
                                    className={`w-8 h-8 flex items-center justify-center transition-all ${rating >= star ? 'text-yellow-500 hover:scale-110 drop-shadow-md' : 'hover:scale-110 hover:text-yellow-400'}`}
                                >
                                    <Star className="w-6 h-6 fill-current" />
                                </button>
                            ))}
                        </div>
                        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                            <textarea
                                value={content}
                                onChange={(e) => setContent(e.target.value)}
                                placeholder="Bu kullanıcı ve eklediği içerikler hakkında ne düşünüyorsunuz?"
                                className="w-full p-4 rounded-xl dark:bg-white/5 bg-black/5 focus:outline-none focus:ring-0  resize-none min-h-[100px] text-sm dark:text-white"
                                maxLength={500}
                                required
                            />
                            <div className="flex items-center justify-between">
                                <span className={`text-xs font-medium px-1 ${content.length >= 500 ? 'text-red-500 font-bold' : 'dark:text-neutral-500 text-neutral-400'}`}>
                                    {content.length} / 500
                                </span>
                                <div className="flex justify-end gap-2">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        onClick={() => setShowReviewForm(false)}
                                        className="rounded-xl hover:scale-105 transition-all active:scale-95 active:rounded-3xl overflow-hidden [mask-image:radial-gradient(white,black)] [transform:translateZ(0)]"
                                    >
                                        İptal
                                    </Button>
                                    <Button
                                        type="submit"
                                        disabled={submitting || !content.trim() || content.length > 500}
                                        className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl hover:scale-105 active:scale-95 transition-all overflow-hidden [mask-image:radial-gradient(white,black)] [transform:translateZ(0)]"
                                        style={buttonColor ? { backgroundColor: 'var(--user-button-bg)', color: 'var(--user-button-text)' } : undefined}
                                    >
                                        {submitting ? 'Gönderiliyor...' : 'Gönder'}
                                        {!submitting && <Send className="w-4 h-4 ml-2" />}
                                    </Button>
                                </div>
                            </div>
                        </form>
                    </div>
                )}

                <div className="space-y-4">
                    {loading ? (
                        <div className="text-center py-6 dark:text-neutral-400 text-neutral-500 font-medium text-sm animate-pulse">
                            Yorumlar yükleniyor...
                        </div>
                    ) : reviews.length === 0 ? (
                        <div className="text-center py-8 dark:text-neutral-400 text-neutral-500 font-medium text-sm">
                            Burada henüz bir değerlendirme yok.
                        </div>
                    ) : (
                        displayedReviews.map((review) => (
                            <div 
                                key={review.id} 
                                className="p-5 rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 relative group"
                                style={themeColor ? { backgroundColor: 'var(--user-theme-bg)', borderColor: 'var(--user-theme-border)' } : undefined}
                            >
                                <div className="flex items-center justify-between gap-3 mb-3">
                                    <div className="flex items-center gap-3">
                                        {review.reviewer.image ? (
                                            <div className="relative w-10 h-10 rounded-full overflow-hidden shadow-sm">
                                                <Image src={review.reviewer.image} alt={review.reviewer.name || 'User'} fill className="object-cover" />
                                            </div>
                                        ) : (
                                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center text-white ">
                                                <User className="w-5 h-5" />
                                            </div>
                                        )}
                                        <div>
                                            <p className="text-sm font-bold dark:text-white text-neutral-900 flex items-center gap-1.5">
                                                {review.reviewer.name || 'İsimsiz Kullanıcı'}
                                            </p>
                                            <p className="text-xs font-medium dark:text-neutral-400 text-neutral-500">
                                                {formatDistanceToNow(new Date(review.createdAt), { addSuffix: true, locale: tr })}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center text-yellow-500 space-x-0.5">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <span key={star} className={star > review.rating ? 'text-neutral-300 dark:text-neutral-600' : ''}>
                                                <Star className="w-3.5 h-3.5 fill-current" />
                                            </span>
                                        ))}

                                        {(session?.user?.id === review.reviewerId || session?.user?.id === userId) && (
                                            <button
                                                onClick={() => handleDelete(review.id)}
                                                className="ml-2 p-1.5 dark:text-red-400 text-red-500 dark:hover:bg-red-500/20 hover:bg-red-200 rounded-full transition-all"
                                                title="Sil"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                                <p className="text-sm dark:text-neutral-300 text-neutral-600 leading-relaxed font-medium mt-3 whitespace-pre-wrap">
                                    {review.content}
                                </p>
                            </div>
                        ))
                    )}
                </div>

            </Card>

            {reviews.length > 0 && (
                <button 
                  onClick={() => setShowModal(true)}
                  className="w-full py-3 text-sm text-white font-bold hover:bg-blue-600 bg-blue-500 rounded-3xl hover:scale-105 active:scale-95 active:rounded-3xl transition-transform duration-300 shadow-md"
                  style={buttonColor ? { backgroundColor: 'var(--user-button-bg)', color: 'var(--user-button-text)' } : undefined}
                >
                  Tüm Değerlendirmeleri Gör ({reviews.length})
                </button>
            )}

            {/* Değerlendirmeler Modalı */}
            {showModal && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4" onClick={() => setShowModal(false)}>
                    <div 
                        className="dark:bg-neutral-900 bg-white border-2 dark:border-white/10 border-black/10 p-6 rounded-3xl max-w-3xl w-full mx-4 max-h-[85vh] flex flex-col shadow-2xl relative"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between mb-6 shrink-0">
                            <h3 className="text-2xl font-bold dark:text-white text-neutral-900">Tüm Değerlendirmeler</h3>
                            <button onClick={() => setShowModal(false)} className="dark:text-neutral-400 text-neutral-500 dark:hover:text-white hover:text-neutral-900 transition-colors">
                                <X className="w-6 h-6" />
                            </button>
                        </div>
                        
                        {/* Filters & Search */}
                        <div className="flex flex-col md:flex-row gap-4 mb-6 shrink-0">
                            <div className="relative flex-1">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500" />
                                <input 
                                    type="text"
                                    placeholder="Değerlendirmelerde ara..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full pl-10 pr-4 h-11 rounded-xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 dark:text-white text-neutral-900 focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all text-sm font-medium"
                                />
                            </div>
                            <div className="flex flex-wrap items-center gap-3">
                                {/* Sort */}
                                <div className="flex items-center gap-2 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 h-11 px-3 rounded-xl focus-within:ring-2 focus-within:ring-blue-500/40 transition-all">
                                    <SlidersHorizontal className="w-4 h-4 dark:text-neutral-400 text-neutral-500" />
                                    <select 
                                        value={sortBy} 
                                        onChange={(e) => setSortBy(e.target.value as any)}
                                        className="bg-transparent text-sm font-semibold dark:text-neutral-200 text-neutral-700 focus:outline-none cursor-pointer"
                                    >
                                        <option value="newest" className="dark:bg-neutral-900 bg-white">En Yeni</option>
                                        <option value="highest" className="dark:bg-neutral-900 bg-white">En Yüksek Puan</option>
                                        <option value="lowest" className="dark:bg-neutral-900 bg-white">En Düşük Puan</option>
                                    </select>
                                </div>
                                {/* Rating Filter */}
                                <div className="flex flex-wrap gap-2">
                                    <button 
                                        onClick={() => setRatingFilter(null)}
                                        className={`px-4 h-11 rounded-xl text-sm font-bold transition-all border-2 ${ratingFilter === null ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-500/20' : 'dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10'}`}
                                        style={ratingFilter === null && buttonColor ? { backgroundColor: 'var(--user-button-bg)', borderColor: 'transparent', color: 'var(--user-button-text)' } : undefined}
                                    >
                                        Tümü
                                    </button>
                                    {[5,4,3,2,1].map(star => (
                                        <button 
                                            key={star}
                                            onClick={() => setRatingFilter(star)}
                                            className={`px-3 h-11 rounded-xl text-sm font-bold transition-all border-2 flex items-center gap-1.5 ${ratingFilter === star ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-500/20' : 'dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 dark:text-neutral-300 text-neutral-700 dark:hover:bg-white/10 hover:bg-black/10'}`}
                                            style={ratingFilter === star && buttonColor ? { backgroundColor: 'var(--user-button-bg)', borderColor: 'transparent', color: 'var(--user-button-text)' } : undefined}
                                        >
                                            {star} <Star className={`w-3.5 h-3.5 ${ratingFilter === star ? 'fill-current text-white' : 'fill-current text-yellow-500'}`} />
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Reviews List */}
                        <div className="flex-1 overflow-y-auto pr-2 space-y-4 rounded-b-3xl">
                            {filteredReviews.length === 0 ? (
                                <div className="text-center py-16">
                                    <div className="dark:bg-white/5 bg-black/5 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-4">
                                        <Search className="w-8 h-8 dark:text-neutral-500 text-neutral-400" />
                                    </div>
                                    <p className="dark:text-white text-neutral-900 font-medium text-lg">Sonuç bulunamadı</p>
                                    <p className="dark:text-neutral-500 text-neutral-400 text-sm mt-1">Farklı bir arama veya filtreleme deneyin.</p>
                                </div>
                            ) : (
                                filteredReviews.map((review) => (
                                    <div 
                                        key={review.id} 
                                        className="p-5 rounded-2xl dark:bg-white/5 bg-black/5 border-2 border-transparent dark:hover:border-white/5 hover:border-black/5 transition-colors relative group"
                                        style={themeColor ? { backgroundColor: 'var(--user-theme-bg)' } : undefined}
                                    >
                                        <div className="flex items-center justify-between gap-3 mb-3">
                                            <div className="flex items-center gap-3">
                                                {review.reviewer.image ? (
                                                    <div className="relative w-10 h-10 rounded-full overflow-hidden shadow-sm">
                                                        <Image src={review.reviewer.image} alt={review.reviewer.name || 'User'} fill className="object-cover" />
                                                    </div>
                                                ) : (
                                                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center text-white ">
                                                        <User className="w-5 h-5" />
                                                    </div>
                                                )}
                                                <div>
                                                    <p className="text-sm font-bold dark:text-white text-neutral-900 flex items-center gap-1.5">
                                                        {review.reviewer.name || 'İsimsiz Kullanıcı'}
                                                    </p>
                                                    <p className="text-xs font-medium dark:text-neutral-400 text-neutral-500">
                                                        {formatDistanceToNow(new Date(review.createdAt), { addSuffix: true, locale: tr })}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-center text-yellow-500 space-x-0.5">
                                                {[1, 2, 3, 4, 5].map((star) => (
                                                    <span key={star} className={star > review.rating ? 'text-neutral-300 dark:text-neutral-600' : ''}>
                                                        <Star className="w-3.5 h-3.5 fill-current" />
                                                    </span>
                                                ))}
                                                {(session?.user?.id === review.reviewerId || session?.user?.id === userId) && (
                                                    <button
                                                        onClick={() => handleDelete(review.id)}
                                                        className="ml-2 p-1.5 dark:text-red-400 text-red-500 dark:hover:bg-red-500/20 hover:bg-red-200 rounded-full transition-all"
                                                        title="Sil"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                        <p className="text-sm dark:text-neutral-300 text-neutral-600 leading-relaxed font-medium mt-3 whitespace-pre-wrap">
                                            {review.content}
                                        </p>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
