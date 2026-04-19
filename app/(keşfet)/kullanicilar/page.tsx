'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import Link from 'next/link';
import Image from 'next/image';
import { Users, MapPin, BookOpen, Calendar, Search, Crown, BadgeCheck, Send, X, UserPlus } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { getLevelInfo } from '@/lib/level';

interface User {
  id: string;
  name: string | null;
  bio: string | null;
  image: string | null;
  isAdmin: boolean;
  verified: boolean;
  themeColor?: string | null;
  buttonColor?: string | null;
  createdAt: Date;
  userStats: Array<{
    score: number;
    achievementScore: number;
  }>;
  _count: {
    routes: number;
    collections: number;
    artistEdits: number;
    bookEdits: number;
    followers: number;
  };
}

interface ApiResponse {
  success: boolean;
  data: {
    users: User[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

// Helpers
function hexToRgba(hex: string | null | undefined, alpha: number) {
  if (!hex) return undefined;
  const r = parseInt(hex.slice(1, 3), 16) || 0;
  const g = parseInt(hex.slice(3, 5), 16) || 0;
  const b = parseInt(hex.slice(5, 7), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function getContrastTextColor(hex: string | null | undefined) {
  if (!hex || hex === 'transparent') return '#ffffff';
  let r = 0, g = 0, b = 0;
  if (hex.length === 4) {
    r = parseInt(hex[1] + hex[1], 16);
    g = parseInt(hex[2] + hex[2], 16);
    b = parseInt(hex[3] + hex[3], 16);
  } else if (hex.length === 7) {
    r = parseInt(hex.slice(1, 3), 16);
    g = parseInt(hex.slice(3, 5), 16);
    b = parseInt(hex.slice(5, 7), 16);
  }
  const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
  return yiq >= 128 ? '#000000' : '#ffffff';
}

function UserCard({ user }: { user: User }) {
  const userStats = user.userStats?.[0];
  const totalContributions = user._count.routes + user._count.collections + user._count.artistEdits + user._count.bookEdits;
  const totalPoints = (userStats?.score || 0) + (userStats?.achievementScore || 0);
  const userLevel = getLevelInfo(totalPoints).level;

  const cardStyle = user.themeColor ? { 
    backgroundColor: hexToRgba(user.themeColor, 0.1),
    borderColor: hexToRgba(user.themeColor, 0.2)
  } : undefined;

  const buttonStyle = user.buttonColor ? {
    backgroundColor: user.buttonColor,
    color: getContrastTextColor(user.buttonColor)
  } : undefined;

  return (
    <Card 
      className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 h-full flex flex-col"
      style={cardStyle}
    >
      <CardHeader className="pb-4">
        <div className="flex items-center space-x-4">
          <div className="relative w-14 h-14 rounded-full flex-shrink-0">
            {user.image ? (
              <Image
                src={user.image}
                alt={user.name || 'Kullanıcı'}
                fill
                className="object-cover rounded-full"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center dark:text-white/60 text-neutral-400 rounded-full dark:bg-white/10 bg-black/10">
                <Users className="w-8 h-8" />
              </div>
            )}
            {user.isAdmin && (
              <div className="absolute -bottom-0 -right-0 p-1 bg-red-500 rounded-full shadow-lg">
                <Crown size={14} className="text-white" />
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-1">
                  <CardTitle className="text-xl font-semibold dark:text-white text-neutral-900 truncate">
                    {user.name || 'İsimsiz Kullanıcı'}
                  </CardTitle>
                  {user.verified && (
                    <BadgeCheck size={24} className="text-white fill-blue-500 flex-shrink-0" />
                  )}
                </div>
                <div className="text-sm dark:text-neutral-300 text-neutral-600 mt-1 flex items-center gap-2">
                  <span>
                    {new Date(user.createdAt).toLocaleDateString('tr-TR', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric'
                    })}
                  </span>
                </div>
              </div>

            </div>
          </div>
        </div>
        <div className="text-sm dark:text-neutral-300 text-neutral-600 mt-4 leading-relaxed">
          {user.bio && typeof user.bio === 'string' && user.bio.trim() ? (
            <div className="markdown-content">
              <ReactMarkdown
                components={{
                  p: ({ children }) => <p className="mb-2">{children}</p>,
                  strong: ({ children }) => <strong className="font-semibold dark:text-white text-neutral-900">{children}</strong>,
                  em: ({ children }) => <em className="italic">{children}</em>,
                  a: ({ children, href }) => <a href={href} className="text-blue-400 hover:text-blue-300 underline">{children}</a>,
                  ul: ({ children }) => <ul className="list-disc list-inside mb-2">{children}</ul>,
                  ol: ({ children }) => <ol className="list-decimal list-inside mb-2">{children}</ol>,
                  li: ({ children }) => <li className="mb-1">{children}</li>,
                }}
              >
                {user.bio.length > 100 ? `${user.bio.substring(0, 100)}...` : user.bio}
              </ReactMarkdown>
            </div>
          ) : (
            'Bu kullanıcı hakkında bilgi yok.'
          )}
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="flex items-center space-x-2 text-sm dark:text-neutral-300 text-neutral-600">
            <span className="font-medium dark:text-white text-neutral-900">{user._count.routes}</span>
            <span>rota</span>
          </div>
          <div className="flex items-center space-x-2 text-sm dark:text-neutral-300 text-neutral-600">
            <span className="font-medium dark:text-white text-neutral-900">{user._count.collections}</span>
            <span>koleksiyon</span>
          </div>
          <div className="flex items-center space-x-2 text-sm dark:text-neutral-300 text-neutral-600">
            <span className="font-medium dark:text-white text-neutral-900">{totalContributions}</span>
            <span>katkı</span>
          </div>
          <div className="flex items-center space-x-2 text-sm dark:text-neutral-300 text-neutral-600">
            <span className="font-medium dark:text-white text-neutral-900">{userLevel}</span>
            <span>Seviye</span>
          </div>
          <div className="flex items-center space-x-2 text-sm dark:text-neutral-300 text-neutral-600 col-span-2">
            <UserPlus className="w-3.5 h-3.5 flex-shrink-0" />
            <span className="font-medium dark:text-white text-neutral-900">{user._count.followers || 0}</span>
            <span>takipçi</span>
          </div>
        </div>

        <div className="mt-auto">
          <Link href={`/kullanicilar/${user.id}`}>
            <Button 
              className="w-full bg-blue-600 hover:opacity-90 transition-opacity text-white border-0 rounded-xl font-medium transition-all hover:scale-105 active:scale-95 active:rounded-3xl"
              style={buttonStyle}
            >
              Profili Görüntüle
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchInput, setSearchInput] = useState('');

  const fetchUsers = async (page: number = 1, query: string = '', append: boolean = false) => {
    try {
      if (!append) setLoading(true);
      else setLoadingMore(true);

      const params = new URLSearchParams({
        page: page.toString(),
        limit: '6'
      });

      if (query.trim()) {
        params.append('q', query.trim());
      }

      const response = await fetch(`/api/users?${params}`);
      const data: ApiResponse = await response.json();

      if (data.success) {
        if (append) {
          setUsers(prev => [...prev, ...data.data.users]);
        } else {
          setUsers(data.data.users);
        }
        setTotalPages(data.data.pagination.totalPages);
        setTotal(data.data.pagination.total);
        setCurrentPage(page);
      }
    } catch (error) {
      console.error('Kullanıcılar yüklenirken hata:', error);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const handleSearch = () => {
    setSearchQuery(searchInput);
    setCurrentPage(1);
    fetchUsers(1, searchInput, false);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSearch();
    }
  };

  const handleClear = () => {
    setSearchInput('');
    setSearchQuery('');
    setCurrentPage(1);
    fetchUsers(1, '', false);
  };

  const loadMore = () => {
    if (currentPage < totalPages && !loadingMore) {
      fetchUsers(currentPage + 1, searchQuery, true);
    }
  };

  useEffect(() => {
    fetchUsers(1, '', false);
  }, []);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold dark:text-white text-neutral-900">
          Kullanıcılar
        </h1>
        <p className="dark:text-neutral-400 text-neutral-500 mt-2">
          {total > 0 && `${total} kullanıcı`}
        </p>
      </div>

      {/* Desktop Search */}
      <div className="hidden md:block mb-8">
        <div className='dark:bg-white/5 bg-black/5 p-3 border-2 dark:border-white/5 border-black/5 rounded-3xl'>
          <div className="flex items-center gap-3">
            <Search className="w-5 h-5 dark:text-white/60 text-neutral-400 flex-shrink-0" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Kullanıcı ara..."
              className="flex-1 p-3 bg-transparent rounded-xl dark:text-white text-neutral-900 placeholder:text-neutral-400 border-none outline-none"
            />
            {searchInput && (
              <>
                <Button
                  onClick={handleClear}
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0 dark:hover:bg-white/10 hover:bg-black/10 rounded-full"
                >
                  <X className="w-4 h-4" />
                </Button>
                <Button
                  onClick={handleSearch}
                  size="sm"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl"
                >
                  <Send className="w-4 h-4 mr-2" />
                  Gönder
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Search */}
      <div className="md:hidden mb-8">
        <div className='dark:bg-white/5 bg-black/5 p-3 border-2 dark:border-white/5 border-black/5 rounded-3xl'>
          <div className="flex items-center gap-3 mb-3">
            <Search className="w-5 h-5 dark:text-white/60 text-neutral-400 flex-shrink-0" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Kullanıcı ara..."
              className="flex-1 p-3 bg-transparent rounded-xl dark:text-white text-neutral-900 placeholder:text-neutral-400 border-none outline-none"
            />
          </div>
          {searchInput && (
            <div className="flex gap-2">
              <Button
                onClick={handleClear}
                variant="outline"
                size="sm"
                className="flex-1 dark:border-white/20 border-black/20 dark:hover:bg-white/10 hover:bg-black/10"
              >
                Temizle
              </Button>
              <Button
                onClick={handleSearch}
                size="sm"
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Send className="w-4 h-4 mr-2" />
                Gönder
              </Button>
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="animate-pulse dark:bg-white/5 bg-black/5 border dark:border-white/10 border-black/10">
              <CardHeader className="pb-4">
                <div className="flex items-start space-x-4">
                  <div className="w-16 h-16 dark:bg-white/10 bg-black/10 rounded-full flex-shrink-0"></div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="h-5 dark:bg-white/10 bg-black/10 rounded w-32 mb-2"></div>
                        <div className="h-4 dark:bg-white/10 bg-black/10 rounded w-24"></div>
                      </div>
                      <div className="space-y-2">
                        <div className="h-6 dark:bg-white/10 bg-black/10 rounded w-16"></div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="mt-4">
                  <div className="h-4 dark:bg-white/10 bg-black/10 rounded w-full mb-2"></div>
                  <div className="h-4 dark:bg-white/10 bg-black/10 rounded w-3/4"></div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="grid grid-cols-2 gap-3 mb-6">
                  {[...Array(4)].map((_, j) => (
                    <div key={j} className="h-12 dark:bg-white/5 bg-black/5 border dark:border-white/10 border-black/10 rounded-lg"></div>
                  ))}
                </div>
                <div className="h-10 dark:bg-white/10 bg-black/10 rounded-full"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : users.length === 0 ? (
        <div className="text-center py-10">
          <Users className="w-12 h-12 mx-auto mb-4 text-blue-500" />
          <h3 className="text-xl font-semibold dark:text-white text-neutral-900 mb-2">
            {searchQuery ? 'Arama kriterlerinize uygun kullanıcı bulunamadı' : 'Henüz kullanıcı oluşturulmamış'}
          </h3>
          <p className="dark:text-neutral-400 text-neutral-500">
            {searchQuery
              ? 'Farklı arama terimleri deneyebilirsiniz.'
              : 'İlk kullanıcı olmak için üye olun.'
            }
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {users.map((user) => (
              <UserCard key={user.id} user={user} />
            ))}
          </div>

          {/* Load More Button */}
          {currentPage < totalPages && (
            <div className="flex justify-center mt-12">
              <Button
                onClick={loadMore}
                disabled={loadingMore}
                size="lg"
                className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-2xl font-medium transition-all duration-200 disabled:opacity-50"
              >
                {loadingMore ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Yükleniyor...
                  </>
                ) : (
                  'Daha Fazla Yükle'
                )}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
