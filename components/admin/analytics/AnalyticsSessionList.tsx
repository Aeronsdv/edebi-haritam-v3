'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Clock, 
  User, 
  Monitor, 
  Smartphone, 
  Tablet, 
  Globe, 
  MapPin, 
  Eye, 
  Calendar,
  Search,
  Filter,
  ArrowUpDown,
  ExternalLink,
  Activity,
  MousePointer,
  Timer,
  Users,
  ChevronDown,
  X
} from 'lucide-react';
import Link from 'next/link';

interface AnalyticsSession {
  id: string;
  sessionId: string;
  userId?: string;
  startTime: Date;
  endTime?: Date;
  duration?: number;
  deviceType: string;
  browser: string;
  os: string;
  ip: string;
  userAgent: string;
  country?: string;
  city?: string;
  pageViewCount: number;
  eventCount: number;
  user?: {
    id: string;
    name?: string;
    email: string;
    image?: string;
  };
}

interface SessionListData {
  sessions: AnalyticsSession[];
  total: number;
  totalPages: number;
  currentPage: number;
}

export default function AnalyticsSessionList() {
  const [data, setData] = useState<SessionListData | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDevice, setFilterDevice] = useState('');
  const [selectedUser, setSelectedUser] = useState<string>('');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [sortBy, setSortBy] = useState('startTime');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(20);
  const [uniqueUsers, setUniqueUsers] = useState<Array<{
    id: string;
    name?: string;
    email: string;
    image?: string;
    sessionCount: number;
  }>>([]);

  // Dropdown referansı - artık gerekli değil
  // const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchSessions();
  }, [searchTerm, filterDevice, selectedUser, dateFrom, dateTo, sortBy, sortOrder, currentPage]);

  // Benzersiz kullanıcıları fetch et
  useEffect(() => {
    fetchUniqueUsers();
  }, []);

  const fetchUniqueUsers = async () => {
    try {
      const response = await fetch('/api/analytics/users');
      if (response.ok) {
        const users = await response.json();
        setUniqueUsers(users);
      }
    } catch (error) {
      console.error('Failed to fetch users:', error);
    }
  };

  const fetchSessions = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: pageSize.toString(),
        search: searchTerm,
        device: filterDevice,
        user: selectedUser || '',
        dateFrom: dateFrom || '',
        dateTo: dateTo || '',
        sortBy,
        sortOrder
      });

      console.log('API çağrısı parametreleri:', {
        selectedUser,
        dateFrom,
        dateTo,
        search: searchTerm,
        device: filterDevice,
        page: currentPage
      }); // Debug için

      const response = await fetch(`/api/analytics/sessions?${params}`);
      if (response.ok) {
        const sessionData = await response.json();
        console.log('API yanıtı:', sessionData); // Debug için
        setData(sessionData);
      } else {
        console.error('API hatası:', response.status, response.statusText);
      }
    } catch (error) {
      console.error('Failed to fetch sessions:', error);
    } finally {
      setLoading(false);
    }
  };

  const getDeviceIcon = (deviceType: string) => {
    switch (deviceType?.toLowerCase()) {
      case 'mobile': return <Smartphone className="w-4 h-4" />;
      case 'tablet': return <Tablet className="w-4 h-4" />;
      default: return <Monitor className="w-4 h-4" />;
    }
  };

  const formatDuration = (seconds: number) => {
    if (!seconds || seconds === 0) return '0s';
    
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else if (minutes > 0) {
      return `${minutes}m ${remainingSeconds}s`;
    } else {
      return `${remainingSeconds}s`;
    }
  };

  const formatRelativeTime = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - new Date(date).getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 60) {
      return `${diffMins} dakika önce`;
    } else if (diffHours < 24) {
      return `${diffHours} saat önce`;
    } else {
      return `${diffDays} gün önce`;
    }
  };

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  const clearDateFilters = () => {
    setDateFrom('');
    setDateTo('');
    setCurrentPage(1);
  };

  const clearAllFilters = () => {
    setSearchTerm('');
    setFilterDevice('');
    setSelectedUser('');
    setDateFrom('');
    setDateTo('');
    setCurrentPage(1);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filters and Search */}
      <Card className="bg-white/5 backdrop-blur-sm border border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Arama ve Filtreleme
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Session ID, IP ara..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-white/5 border-white/10 text-white placeholder-white/50"
              />
            </div>

            {/* Date From */}
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                type="date"
                placeholder="Başlangıç tarihi"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setCurrentPage(1);
                }}
                className="pl-10 bg-white/5 border-white/10 text-white placeholder-white/50"
              />
            </div>

            {/* Date To */}
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                type="date"
                placeholder="Bitiş tarihi"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setCurrentPage(1);
                }}
                className="pl-10 bg-white/5 border-white/10 text-white placeholder-white/50"
              />
            </div>

            {/* User Filter with Simple Select */}
            <div className="relative">
              <select
                value={selectedUser}
                onChange={(e) => {
                  const value = e.target.value;
                  console.log('Kullanıcı seçildi:', value);
                  setSelectedUser(value);
                  setCurrentPage(1);
                }}
                className="w-full bg-white/5 border border-white/10 rounded-md px-3 py-2 text-white appearance-none"
              >
                <option value="">Tüm Kullanıcılar</option>
                {uniqueUsers.map((user) => (
                  <option 
                    key={user.email} 
                    value={user.email}
                    className="bg-gray-800 text-white"
                  >
                    {user.name || user.email} ({user.sessionCount} session)
                  </option>
                ))}
              </select>
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2 pointer-events-none">
                <ChevronDown className="w-4 h-4 text-gray-400" />
              </div>
            </div>

            {/* Device Filter */}
            <select
              value={filterDevice}
              onChange={(e) => setFilterDevice(e.target.value)}
              className="bg-white/5 border border-white/10 rounded-md px-3 py-2 text-white"
            >
              <option value="">Tüm Cihazlar</option>
              <option value="desktop">Desktop</option>
              <option value="mobile">Mobile</option>
              <option value="tablet">Tablet</option>
            </select>

            {/* Sort */}
            <select
              value={`${sortBy}-${sortOrder}`}
              onChange={(e) => {
                const [field, order] = e.target.value.split('-');
                setSortBy(field);
                setSortOrder(order as 'asc' | 'desc');
              }}
              className="bg-white/5 border border-white/10 rounded-md px-3 py-2 text-white"
            >
              <option value="startTime-desc">En Yeni</option>
              <option value="startTime-asc">En Eski</option>
              <option value="duration-desc">En Uzun Süre</option>
              <option value="duration-asc">En Kısa Süre</option>
              <option value="pageViewCount-desc">En Çok Sayfa</option>
              <option value="eventCount-desc">En Çok Etkinlik</option>
            </select>
          </div>

          {/* Active Filters Display */}
          {(searchTerm || filterDevice || selectedUser || dateFrom || dateTo) && (
            <div className="mt-4 p-3 bg-gray-800/50 border border-white/10 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-white/80 text-sm font-medium">Aktif Filtreler:</span>
                <Button
                  onClick={clearAllFilters}
                  variant="outline"
                  size="sm"
                  className="border-red-500/20 hover:bg-red-500/10 text-red-400"
                >
                  <X className="w-4 h-4 mr-2" />
                  Tüm Filtreleri Temizle
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {searchTerm && (
                  <Badge variant="outline" className="border-blue-500/50 text-blue-400">
                    Arama: {searchTerm}
                    <Button
                      onClick={() => setSearchTerm('')}
                      variant="ghost"
                      size="sm"
                      className="h-4 w-4 p-0 ml-2 hover:bg-white/10"
                    >
                      <X className="w-3 h-3" />
                    </Button>
                  </Badge>
                )}
                {filterDevice && (
                  <Badge variant="outline" className="border-green-500/50 text-green-400">
                    Cihaz: {filterDevice}
                    <Button
                      onClick={() => setFilterDevice('')}
                      variant="ghost"
                      size="sm"
                      className="h-4 w-4 p-0 ml-2 hover:bg-white/10"
                    >
                      <X className="w-3 h-3" />
                    </Button>
                  </Badge>
                )}
                {selectedUser && (
                  <Badge variant="outline" className="border-purple-500/50 text-purple-400">
                    Kullanıcı: {uniqueUsers.find(u => u.email === selectedUser)?.name || selectedUser}
                    <Button
                      onClick={() => setSelectedUser('')}
                      variant="ghost"
                      size="sm"
                      className="h-4 w-4 p-0 ml-2 hover:bg-white/10"
                    >
                      <X className="w-3 h-3" />
                    </Button>
                  </Badge>
                )}
                {(dateFrom || dateTo) && (
                  <Badge variant="outline" className="border-orange-500/50 text-orange-400">
                    Tarih: {dateFrom || '∞'} - {dateTo || '∞'}
                    <Button
                      onClick={clearDateFilters}
                      variant="ghost"
                      size="sm"
                      className="h-4 w-4 p-0 ml-2 hover:bg-white/10"
                    >
                      <X className="w-3 h-3" />
                    </Button>
                  </Badge>
                )}
              </div>
            </div>
          )}

          {/* Selected User Info */}
          {selectedUser && (
            <div className="mt-4 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <User className="w-4 h-4 text-blue-400" />
                  <div>
                    <p className="font-medium text-blue-300">
                      {uniqueUsers.find(u => u.email === selectedUser)?.name || selectedUser}
                    </p>
                    <p className="text-sm text-blue-400">
                      {data?.sessions.filter(s => s.user?.email === selectedUser).length || 0} session bulundu
                    </p>
                  </div>
                </div>
                <Button
                  onClick={() => {
                    setSelectedUser('');
                    setCurrentPage(1);
                  }}
                  variant="outline"
                  size="sm"
                  className="border-blue-500/20 hover:bg-blue-500/10 text-blue-300"
                >
                  <X className="w-4 h-4 mr-2" />
                  Filtreyi Temizle
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Summary Stats */}
      {data && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="bg-white/5 backdrop-blur-sm border border-white/10">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center">
                  <Activity className="w-6 h-6 text-blue-400" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-white">{data.total}</div>
                  <div className="text-white/60 text-sm">Toplam Session</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/5 backdrop-blur-sm border border-white/10">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center">
                  <Users className="w-6 h-6 text-green-400" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-white">
                    {data.sessions.filter(s => s.userId).length}
                  </div>
                  <div className="text-white/60 text-sm">Kayıtlı Kullanıcı</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/5 backdrop-blur-sm border border-white/10">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center">
                  <Timer className="w-6 h-6 text-purple-400" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-white">
                    {formatDuration(
                      data.sessions.reduce((acc, s) => acc + (s.duration || 0), 0) / data.sessions.length
                    )}
                  </div>
                  <div className="text-white/60 text-sm">Ort. Süre</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/5 backdrop-blur-sm border border-white/10">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-orange-500/20 rounded-xl flex items-center justify-center">
                  <Eye className="w-6 h-6 text-orange-400" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-white">
                    {Math.round(
                      data.sessions.reduce((acc, s) => acc + s.pageViewCount, 0) / data.sessions.length
                    )}
                  </div>
                  <div className="text-white/60 text-sm">Ort. Sayfa</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Sessions List */}
      <Card className="bg-white/5 backdrop-blur-sm border border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Activity className="w-5 h-5" />
            Session Listesi
          </CardTitle>
          <CardDescription className="text-white/60">
            {data?.total || 0} toplam session bulundu
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!data?.sessions?.length ? (
            <div className="text-center py-8 text-white/60">
              Hiç session bulunamadı
            </div>
          ) : (
            <div className="space-y-3">
              {data.sessions.map((session) => (
                <div
                  key={session.id}
                  className="bg-white/5 rounded-xl p-4 border border-white/5 hover:bg-white/10 transition-all"
                >
                  <div className="flex items-center justify-between">
                    {/* Left Side - User & Session Info */}
                    <div className="flex items-center gap-4">
                      {/* User Avatar/Icon */}
                      <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center">
                        {session.user ? (
                          session.user.image ? (
                            <img 
                              src={session.user.image} 
                              alt={session.user.name || ''} 
                              className="w-full h-full rounded-xl object-cover"
                            />
                          ) : (
                            <User className="w-6 h-6 text-blue-400" />
                          )
                        ) : (
                          <User className="w-6 h-6 text-gray-400" />
                        )}
                      </div>

                      {/* Session Details */}
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-white font-medium">
                            {session.user?.name || 'Anonim Kullanıcı'}
                          </span>
                          {session.user && (
                            <Badge variant="secondary" className="bg-green-500/20 text-green-400 text-xs">
                              Kayıtlı
                            </Badge>
                          )}
                        </div>
                        <div className="text-white/60 text-sm mb-2">
                          {session.user?.email || `IP: ${session.ip}`}
                        </div>
                        <div className="flex items-center gap-4 text-white/50 text-xs">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatRelativeTime(session.startTime)}
                          </span>
                          <span className="flex items-center gap-1">
                            {getDeviceIcon(session.deviceType)}
                            {session.deviceType}
                          </span>
                          <span className="flex items-center gap-1">
                            <Globe className="w-3 h-3" />
                            {session.browser}
                          </span>
                          {session.country && (
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              {session.country}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right Side - Stats & Actions */}
                    <div className="flex items-center gap-6">
                      {/* Stats */}
                      <div className="text-right">
                        <div className="flex items-center gap-4 text-white/60 text-sm mb-2">
                          <span className="flex items-center gap-1">
                            <Timer className="w-4 h-4" />
                            {formatDuration(session.duration || 0)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Eye className="w-4 h-4" />
                            {session.pageViewCount}
                          </span>
                          <span className="flex items-center gap-1">
                            <MousePointer className="w-4 h-4" />
                            {session.eventCount}
                          </span>
                        </div>
                        <div className="text-white/40 text-xs font-mono">
                          {session.sessionId.slice(0, 12)}...
                        </div>
                      </div>

                      {/* Action Button */}
                      <Link href={`/admin/analytics/sessions/${session.id}`}>
                        <Button
                          variant="outline"
                          size="sm"
                          className="bg-blue-500/20 border-blue-500/50 text-blue-400 hover:bg-blue-500/30"
                        >
                          <ExternalLink className="w-4 h-4 mr-2" />
                          Detay
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {data && data.totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            className="bg-white/5 border-white/10 text-white hover:bg-white/10"
          >
            Önceki
          </Button>
          
          <div className="flex items-center gap-2">
            {Array.from({ length: Math.min(5, data.totalPages) }, (_, i) => {
              const page = i + 1;
              const isActive = page === currentPage;
              return (
                <Button
                  key={page}
                  variant={isActive ? "default" : "outline"}
                  size="sm"
                  onClick={() => setCurrentPage(page)}
                  className={isActive 
                    ? "bg-blue-600 text-white" 
                    : "bg-white/5 border-white/10 text-white hover:bg-white/10"
                  }
                >
                  {page}
                </Button>
              );
            })}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage(Math.min(data.totalPages, currentPage + 1))}
            disabled={currentPage === data.totalPages}
            className="bg-white/5 border-white/10 text-white hover:bg-white/10"
          >
            Sonraki
          </Button>
        </div>
      )}
    </div>
  );
}
