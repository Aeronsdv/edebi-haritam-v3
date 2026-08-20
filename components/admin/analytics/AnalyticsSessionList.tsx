'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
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
  X,
  Download,
  RefreshCw,
  TrendingUp,
  Zap,
  LayoutGrid,
  List,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Sparkles,
  Signal,
  Chrome,
  Apple,
  Laptop,
  AlertCircle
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

// Hızlı tarih filtresi tipleri
type QuickDateFilter = 'all' | 'today' | 'yesterday' | 'last7days' | 'last30days' | 'thisMonth' | 'lastMonth' | 'custom';

import { usePersistedState, useSkipFirstEffect } from '@/hooks/useAdminPersistedState';

// Görünüm modu
type ViewMode = 'list' | 'grid';

export default function AnalyticsSessionList() {
  const [data, setData] = useState<SessionListData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = usePersistedState<string>('admin_manage_analytics_sessions_search', '');
  const [filterDevice, setFilterDevice] = usePersistedState<string>('admin_manage_analytics_sessions_device', '');
  const [filterBrowser, setFilterBrowser] = usePersistedState<string>('admin_manage_analytics_sessions_browser', '');
  const [filterOS, setFilterOS] = usePersistedState<string>('admin_manage_analytics_sessions_os', '');
  const [filterStatus, setFilterStatus] = usePersistedState<'all' | 'registered' | 'anonymous'>('admin_manage_analytics_sessions_status', 'all');
  const [selectedUser, setSelectedUser] = usePersistedState<string>('admin_manage_analytics_sessions_user', '');
  const [dateFrom, setDateFrom] = usePersistedState<string>('admin_manage_analytics_sessions_datefrom', '');
  const [dateTo, setDateTo] = usePersistedState<string>('admin_manage_analytics_sessions_dateto', '');
  const [quickDateFilter, setQuickDateFilter] = usePersistedState<QuickDateFilter>('admin_manage_analytics_sessions_quickdate', 'all');
  const [sortBy, setSortBy] = usePersistedState<string>('admin_manage_analytics_sessions_sortby', 'startTime');
  const [sortOrder, setSortOrder] = usePersistedState<'asc' | 'desc'>('admin_manage_analytics_sessions_sortorder', 'desc');
  const [currentPage, setCurrentPage] = usePersistedState<number>('admin_manage_analytics_sessions_page', 1);
  const [pageSize, setPageSize] = usePersistedState<number>('admin_manage_analytics_sessions_pagesize', 20);
  const [viewMode, setViewMode] = usePersistedState<ViewMode>('admin_manage_analytics_sessions_viewmode', 'list');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [uniqueUsers, setUniqueUsers] = useState<Array<{
    id: string;
    name?: string;
    email: string;
    image?: string;
    sessionCount: number;
  }>>([]);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0, width: 0 });
  const userFilterRef = useRef<HTMLDivElement>(null);
  const deviceFilterRef = useRef<HTMLDivElement>(null);
  const browserFilterRef = useRef<HTMLDivElement>(null);
  const osFilterRef = useRef<HTMLDivElement>(null);
  const statusFilterRef = useRef<HTMLDivElement>(null);
  const [showDeviceDropdown, setShowDeviceDropdown] = useState(false);
  const [showBrowserDropdown, setShowBrowserDropdown] = useState(false);
  const [showOSDropdown, setShowOSDropdown] = useState(false);
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [deviceDropdownPosition, setDeviceDropdownPosition] = useState({ top: 0, left: 0, width: 0 });
  const [browserDropdownPosition, setBrowserDropdownPosition] = useState({ top: 0, left: 0, width: 0 });
  const [osDropdownPosition, setOSDropdownPosition] = useState({ top: 0, left: 0, width: 0 });
  const [statusDropdownPosition, setStatusDropdownPosition] = useState({ top: 0, left: 0, width: 0 });

  // Dropdown pozisyonunu güncelle
  const updateDropdownPosition = () => {
    if (userFilterRef.current) {
      const rect = userFilterRef.current.getBoundingClientRect();
      setDropdownPosition({
        top: rect.bottom + 4,
        left: rect.left,
        width: rect.width
      });
    }
  };

  // Device dropdown pozisyonunu güncelle
  const updateDeviceDropdownPosition = () => {
    if (deviceFilterRef.current) {    
      const rect = deviceFilterRef.current.getBoundingClientRect();
      setDeviceDropdownPosition({
        top: rect.bottom + 4,
        left: rect.left,
        width: rect.width
      });
    }
  };

  // Browser dropdown pozisyonunu güncelle
  const updateBrowserDropdownPosition = () => {
    if (browserFilterRef.current) {
      const rect = browserFilterRef.current.getBoundingClientRect();
      setBrowserDropdownPosition({
        top: rect.bottom + 4,
        left: rect.left,
        width: rect.width
      });
    }
  };

  // OS dropdown pozisyonunu güncelle
  const updateOSDropdownPosition = () => {
    if (osFilterRef.current) {
      const rect = osFilterRef.current.getBoundingClientRect();
      setOSDropdownPosition({
        top: rect.bottom + 4,
        left: rect.left,
        width: rect.width
      });
    }
  };

  // Status dropdown pozisyonunu güncelle
  const updateStatusDropdownPosition = () => {
    if (statusFilterRef.current) {
      const rect = statusFilterRef.current.getBoundingClientRect();
      setStatusDropdownPosition({
        top: rect.bottom + 4,
        left: rect.left,
        width: rect.width
      });
    }
  };

  // Device dropdown açıldığında pozisyonu hesapla
  useEffect(() => {
    if (showDeviceDropdown) {
      updateDeviceDropdownPosition();
      window.addEventListener('scroll', updateDeviceDropdownPosition, true);
      window.addEventListener('resize', updateDeviceDropdownPosition);
      return () => {
        window.removeEventListener('scroll', updateDeviceDropdownPosition, true);
        window.removeEventListener('resize', updateDeviceDropdownPosition);
      };
    }
  }, [showDeviceDropdown]);

  // Browser dropdown açıldığında pozisyonu hesapla
  useEffect(() => {
    if (showBrowserDropdown) {
      updateBrowserDropdownPosition();
      window.addEventListener('scroll', updateBrowserDropdownPosition, true);
      window.addEventListener('resize', updateBrowserDropdownPosition);
      return () => {
        window.removeEventListener('scroll', updateBrowserDropdownPosition, true);
        window.removeEventListener('resize', updateBrowserDropdownPosition);
      };
    }
  }, [showBrowserDropdown]);

  // OS dropdown açıldığında pozisyonu hesapla
  useEffect(() => {
    if (showOSDropdown) {
      updateOSDropdownPosition();
      window.addEventListener('scroll', updateOSDropdownPosition, true);
      window.addEventListener('resize', updateOSDropdownPosition);
      return () => {
        window.removeEventListener('scroll', updateOSDropdownPosition, true);
        window.removeEventListener('resize', updateOSDropdownPosition);
      };
    }
  }, [showOSDropdown]);

  // Status dropdown açıldığında pozisyonu hesapla
  useEffect(() => {
    if (showStatusDropdown) {
      updateStatusDropdownPosition();
      window.addEventListener('scroll', updateStatusDropdownPosition, true);
      window.addEventListener('resize', updateStatusDropdownPosition);
      return () => {
        window.removeEventListener('scroll', updateStatusDropdownPosition, true);
        window.removeEventListener('resize', updateStatusDropdownPosition);
      };
    }
  }, [showStatusDropdown]);

  // Aktif session sayısı (son 5 dakika içinde aktif olanlar)
  const [activeSessionCount, setActiveSessionCount] = useState(0);

  useEffect(() => {
    fetchSessions();
  }, [searchTerm, filterDevice, filterBrowser, filterOS, filterStatus, selectedUser, dateFrom, dateTo, sortBy, sortOrder, currentPage, pageSize]);

  // Benzersiz kullanıcıları fetch et
  useEffect(() => {
    fetchUniqueUsers();
  }, []);

  // Aktif session sayısını hesapla
  useEffect(() => {
    if (data?.sessions) {
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
      const active = data.sessions.filter(s => {
        const endTime = s.endTime ? new Date(s.endTime) : new Date();
        return endTime > fiveMinutesAgo;
      }).length;
      setActiveSessionCount(active);
    }
  }, [data]);

  // Hızlı tarih filtresi değiştiğinde tarihleri ayarla
  useSkipFirstEffect(() => {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    
    switch (quickDateFilter) {
      case 'today':
        setDateFrom(todayStr);
        setDateTo(todayStr);
        break;
      case 'yesterday':
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toISOString().split('T')[0];
        setDateFrom(yesterdayStr);
        setDateTo(yesterdayStr);
        break;
      case 'last7days':
        const last7 = new Date(today);
        last7.setDate(last7.getDate() - 7);
        setDateFrom(last7.toISOString().split('T')[0]);
        setDateTo(todayStr);
        break;
      case 'last30days':
        const last30 = new Date(today);
        last30.setDate(last30.getDate() - 30);
        setDateFrom(last30.toISOString().split('T')[0]);
        setDateTo(todayStr);
        break;
      case 'thisMonth':
        const firstDayThisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        setDateFrom(firstDayThisMonth.toISOString().split('T')[0]);
        setDateTo(todayStr);
        break;
      case 'lastMonth':
        const firstDayLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        const lastDayLastMonth = new Date(today.getFullYear(), today.getMonth(), 0);
        setDateFrom(firstDayLastMonth.toISOString().split('T')[0]);
        setDateTo(lastDayLastMonth.toISOString().split('T')[0]);
        break;
      case 'all':
        setDateFrom('');
        setDateTo('');
        break;
      // custom durumunda kullanıcının girdiği değerler korunur
    }
    setCurrentPage(1);
  }, [quickDateFilter]);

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
        browser: filterBrowser,
        os: filterOS,
        status: filterStatus,
        user: selectedUser || '',
        dateFrom: dateFrom || '',
        dateTo: dateTo || '',
        sortBy,
        sortOrder
      });

      const response = await fetch(`/api/analytics/sessions?${params}`);
      if (response.ok) {
        const sessionData = await response.json();
        setData(sessionData);
      } else {
        console.error('API hatası:', response.status, response.statusText);
      }
    } catch (error) {
      console.error('Failed to fetch sessions:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchSessions();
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
    setQuickDateFilter('all');
    setCurrentPage(1);
  };

  const clearAllFilters = () => {
    setSearchTerm('');
    setFilterDevice('');
    setFilterBrowser('');
    setFilterOS('');
    setFilterStatus('all');
    setSelectedUser('');
    setDateFrom('');
    setDateTo('');
    setQuickDateFilter('all');
    setCurrentPage(1);
  };

  // Aktif filtre sayısını hesapla
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (searchTerm) count++;
    if (filterDevice) count++;
    if (filterBrowser) count++;
    if (filterOS) count++;
    if (filterStatus !== 'all') count++;
    if (selectedUser) count++;
    if (dateFrom || dateTo) count++;
    return count;
  }, [searchTerm, filterDevice, filterBrowser, filterOS, filterStatus, selectedUser, dateFrom, dateTo]);

  // Kullanıcı arama filtreleme
  const filteredUsers = useMemo(() => {
    if (!userSearchQuery.trim()) return uniqueUsers;
    const query = userSearchQuery.toLowerCase();
    return uniqueUsers.filter(user => 
      (user.name?.toLowerCase().includes(query)) || 
      user.email.toLowerCase().includes(query)
    );
  }, [uniqueUsers, userSearchQuery]);


  // Tarayıcı ikonu
  const getBrowserIcon = (browser: string) => {
    const b = browser?.toLowerCase() || '';
    if (b.includes('chrome')) return <Chrome className="w-4 h-4 text-blue-500" />;
    if (b.includes('safari')) return <Apple className="w-4 h-4 text-gray-500" />;
    if (b.includes('firefox')) return <Globe className="w-4 h-4 text-orange-500" />;
    if (b.includes('edge')) return <Globe className="w-4 h-4 text-cyan-500" />;
    return <Globe className="w-4 h-4 text-gray-500" />;
  };

  // Session aktif mi kontrolü
  const isSessionActive = (session: AnalyticsSession) => {
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    const endTime = session.endTime ? new Date(session.endTime) : new Date();
    return endTime > fiveMinutesAgo;
  };

  if (loading && !refreshing) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <div className="relative">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-600/20 border-t-blue-600"></div>
          <Sparkles className="w-5 h-5 text-blue-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
        </div>
        <p className="text-white/60">Session verileri yükleniyor...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Quick Stats Bar - Admin Page Style */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Aktif Session */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-violet-500/20 dark:via-purple-500/10 from-violet-200 to-purple-100 dark:to-transparent" aria-hidden />
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-violet-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                <Signal className="w-6 h-6 dark:text-violet-200 text-violet-700" />
              </div>
              <div>
                <div className="text-sm dark:text-neutral-400 text-neutral-500">Aktif Session</div>
                <div className="text-2xl font-semibold dark:text-white">{activeSessionCount}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Toplam Session */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-blue-500/20 dark:via-indigo-500/10 dark:to-transparent from-blue-200 to-indigo-100" aria-hidden />
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                <Activity className="w-6 h-6 dark:text-blue-200 text-blue-700" />
              </div>
              <div>
                <div className="text-sm dark:text-neutral-400 text-neutral-500">Toplam Session</div>
                <div className="text-2xl font-semibold dark:text-white">{data?.total || 0}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Kayıtlı Kullanıcı */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br dark:from-orange-500/20 dark:via-amber-500/10 from-orange-200 to-amber-100 dark:to-transparent" aria-hidden />
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-orange-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                <Users className="w-6 h-6 dark:text-orange-200 text-orange-700" />
              </div>
              <div>
                <div className="text-sm dark:text-neutral-400 text-neutral-500">Kayıtlı Kullanıcı</div>
                <div className="text-2xl font-semibold dark:text-white">
                  {data?.sessions.filter(s => s.userId).length || 0}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Ortalama Süre */}
        <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6">
          <div className="absolute inset-0 bg-gradient-to-br " aria-hidden />
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-neutral-500/20 backdrop-blur flex items-center justify-center shadow-inner">
                <Timer className="w-6 h-6 dark:text-neutral-200 text-neutral-700" />
              </div>
              <div>
                <div className="text-sm dark:text-neutral-400 text-neutral-500">Ort. Süre</div>
                <div className="text-2xl font-semibold dark:text-white">
                  {formatDuration(
                    data?.sessions.length ? 
                    data.sessions.reduce((acc, s) => acc + (s.duration || 0), 0) / data.sessions.length : 0
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Filter Panel */}
      <Card className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 dark:bg-blue-500/20 bg-blue-200 rounded-xl flex items-center justify-center max-md:hidden">
                <Filter className="w-5 h-5 dark:text-blue-400 text-blue-500" />
              </div>
              <div>
                <CardTitle className="dark:text-white text-lg">Arama ve Filtreleme</CardTitle>
                <CardDescription className="dark:text-neutral-400 text-neutral-500">
                  {activeFilterCount > 0 ? `${activeFilterCount} aktif filtre` : 'Sonuçları daraltmak için filtre kullanın'}
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="default"
                size="sm"
                onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl"
              >
                {showAdvancedFilters ? 'Basit Filtre' : 'Gelişmiş Filtre'}
                <ChevronDown className={`w-4 h-4 ml-2 transition-transform ${showAdvancedFilters ? 'rotate-180' : ''}`} />
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={handleRefresh}
                disabled={refreshing}
                className="!bg-blue-500 text-white dark:hover:!bg-blue-500/20 dark:hover:text-blue-400 hover:!bg-blue-200 hover:text-blue-700 rounded-xl"
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Basic Filters */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Search */}
            <div className="relative flex items-center lg:col-span-2">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 dark:text-white" />
              <Input
                placeholder="Session ID, IP, kullanıcı adı veya email ara..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                className="pl-10 dark:bg-white/5 bg-black/5 dark:text-white dark:placeholder-neutral-400 placeholder-neutral-500 focus:border-blue-500/50 focus:ring-blue-500/20 rounded-xl"
              />
              {searchTerm && (
                <button 
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* User Filter with Search */}
            <div className="relative" ref={userFilterRef}>
              <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 dark:text-white pointer-events-none z-10" />
              <Input
                placeholder="Kullanıcı ara..."
                value={selectedUser ? (uniqueUsers.find(u => u.email === selectedUser)?.name || selectedUser) : userSearchQuery}
                onChange={(e) => {
                  setUserSearchQuery(e.target.value);
                  setSelectedUser('');
                  setShowUserDropdown(true);
                }}
                onFocus={() => {
                  updateDropdownPosition();
                  setShowUserDropdown(true);
                }}
                className="pl-10 pr-8 dark:bg-white/5 bg-black/5 dark:text-white dark:placeholder-neutral-400 placeholder-neutral-500 focus:border-blue-500/50 focus:ring-blue-500/20 rounded-xl"
              />
              {(selectedUser || userSearchQuery) && (
                <button
                  onClick={() => {
                    setSelectedUser('');
                    setUserSearchQuery('');
                    setCurrentPage(1);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 dark:text-neutral-400 text-neutral-500 hover:text-white z-10"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              {!selectedUser && !userSearchQuery && (
                <ChevronDown 
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 cursor-pointer" 
                  onClick={() => {
                    updateDropdownPosition();
                    setShowUserDropdown(!showUserDropdown);
                  }}
                />
              )}
            </div>
            
            {/* User Dropdown - Portal style */}
            {showUserDropdown && (
              <>
                <div 
                  className="fixed inset-0 z-[9998]" 
                  onClick={() => setShowUserDropdown(false)}
                />
                <div 
                  className="fixed z-[9999] dark:bg-black/50 bg-white/50 dark:border-white/10 border-black/10 border-2 rounded-xl backdrop-blur-3xl shadow-2xl max-h-64 overflow-y-auto"
                  style={{
                    top: dropdownPosition.top,
                    left: dropdownPosition.left,
                    width: dropdownPosition.width || 288
                  }}
                >
                  {/* Tüm Kullanıcılar seçeneği */}
                  <button
                    onClick={() => {
                      setSelectedUser('');
                      setUserSearchQuery('');
                      setShowUserDropdown(false);
                      setCurrentPage(1);
                    }}
                    className="w-full px-4 py-2.5 text-left dark:text-white dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-2 border-b dark:border-white/5 border-black/5 transition-all"
                  >
                    <Users className="w-4 h-4" />
                    Tüm Kullanıcılar
                  </button>
                  
                  {filteredUsers.length === 0 ? (
                    <div className="px-4 py-3 text-center dark:text-white text-sm">
                      Kullanıcı bulunamadı
                    </div>
                  ) : (
                    filteredUsers.map((user) => (
                      <button
                        key={user.email}
                        onClick={() => {
                          setSelectedUser(user.email);
                          setUserSearchQuery('');
                          setShowUserDropdown(false);
                          setCurrentPage(1);
                        }}
                        className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all ${
                          selectedUser === user.email ? 'dark:bg-white/10 bg-black/10' : ''
                        }`}
                      >
                        <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0 overflow-hidden">
                          {user.image ? (
                            <img src={user.image} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <User className="w-4 h-4 text-blue-400" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="dark:text-white text-black font-medium truncate text-sm">
                            {user.name || 'İsimsiz'}
                          </div>
                          <div className="dark:text-neutral-400 text-neutral-500 text-xs truncate">
                            {user.email}
                          </div>
                        </div>
                        <Badge className="dark:bg-white/10 bg-black/10 dark:text-white/60 text-black/60 border-0 text-xs flex-shrink-0">
                          {user.sessionCount}
                        </Badge>
                      </button>
                    ))
                  )}
                </div>
              </>
            )}

            {/* Device Filter */}
            <div className="relative" ref={deviceFilterRef}>
              <Monitor className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 dark:text-white pointer-events-none z-10" />
              <button
                type="button"
                onClick={() => {
                  updateDeviceDropdownPosition();
                  setShowDeviceDropdown(!showDeviceDropdown);
                }}
                className="w-full dark:bg-white/5 bg-black/5 rounded-xl pl-10 pr-8 py-2 dark:text-white text-left appearance-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 focus:outline-none flex items-center justify-between"
              >
                <span>
                  {filterDevice === 'desktop' && '🖥️ Desktop'}
                  {filterDevice === 'mobile' && '📱 Mobile'}
                  {filterDevice === 'tablet' && '📲 Tablet'}
                  {!filterDevice && 'Tüm Cihazlar'}
                </span>
              </button>
              {filterDevice ? (
                <button
                  onClick={() => {
                    setFilterDevice('');
                    setCurrentPage(1);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 dark:text-neutral-400 text-neutral-500 hover:text-white z-10"
                >
                  <X className="w-4 h-4" />
                </button>
              ) : (
                <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none" />
              )}
            </div>

            {/* Device Dropdown - Portal style */}
            {showDeviceDropdown && (
              <>
                <div 
                  className="fixed inset-0 z-[9998]" 
                  onClick={() => setShowDeviceDropdown(false)}
                />
                <div 
                  className="fixed z-[9999] dark:bg-black/50 bg-white/50 dark:border-white/10 border-black/10 border-2 rounded-xl backdrop-blur-3xl shadow-2xl overflow-y-auto"
                  style={{
                    top: deviceDropdownPosition.top,
                    left: deviceDropdownPosition.left,
                    width: deviceDropdownPosition.width || 200
                  }}
                >
                  {/* Tüm Cihazlar */}
                  <button
                    onClick={() => {
                      setFilterDevice('');
                      setShowDeviceDropdown(false);
                      setCurrentPage(1);
                    }}
                    className={`w-full px-4 py-2.5 text-left dark:text-white dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all ${
                      !filterDevice ? 'dark:bg-white/10 bg-black/10' : ''
                    }`}
                  >
                    <div className="w-8 h-8 rounded-full bg-gray-500/20 flex items-center justify-center flex-shrink-0">
                      <Monitor className="w-4 h-4 dark:text-neutral-400 text-neutral-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="dark:text-white text-black font-medium text-sm">Tüm Cihazlar</div>
                    </div>
                  </button>

                  {/* Desktop */}
                  <button
                    onClick={() => {
                      setFilterDevice('desktop');
                      setShowDeviceDropdown(false);
                      setCurrentPage(1);
                    }}
                    className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all ${
                      filterDevice === 'desktop' ? 'dark:bg-white/10 bg-black/10' : ''
                    }`}
                  >
                    <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                      <Monitor className="w-4 h-4 text-blue-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="dark:text-white text-black font-medium text-sm">🖥️ Desktop</div>
                    </div>
                  </button>

                  {/* Mobile */}
                  <button
                    onClick={() => {
                      setFilterDevice('mobile');
                      setShowDeviceDropdown(false);
                      setCurrentPage(1);
                    }}
                    className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all ${
                      filterDevice === 'mobile' ? 'dark:bg-white/10 bg-black/10' : ''
                    }`}
                  >
                    <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center flex-shrink-0">
                      <Smartphone className="w-4 h-4 text-green-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="dark:text-white text-black font-medium text-sm">📱 Mobile</div>
                    </div>
                  </button>

                  {/* Tablet */}
                  <button
                    onClick={() => {
                      setFilterDevice('tablet');
                      setShowDeviceDropdown(false);
                      setCurrentPage(1);
                    }}
                    className={`w-full px-4 py-2.5 text-left dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all ${
                      filterDevice === 'tablet' ? 'dark:bg-white/10 bg-black/10' : ''
                    }`}
                  >
                    <div className="w-8 h-8 rounded-full bg-orange-500/20 flex items-center justify-center flex-shrink-0">
                      <Tablet className="w-4 h-4 text-orange-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="dark:text-white text-black font-medium text-sm">📲 Tablet</div>
                    </div>
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Advanced Filters */}
          {showAdvancedFilters && (
            <div className="pt-4 border-t border-white/10 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                {/* Date From */}
                <div className="relative">
                  <label className="dark:text-neutral-400 text-neutral-500 text-xs mb-1 block">Başlangıç Tarihi</label>
                  <Calendar className="absolute left-3 top-[calc(50%+8px)] transform -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 " />
                  <Input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => {
                      setDateFrom(e.target.value);
                      setQuickDateFilter('custom');
                      setCurrentPage(1);
                    }}
                    className="pl-10 dark:bg-white/5 bg-black/5 dartext-white dark:placeholder-neutral-400 placeholder-neutral-500 rounded-xl"
                  />
                </div>

                {/* Date To */}
                <div className="relative">
                  <label className="dark:text-neutral-400 text-neutral-500 text-xs mb-1 block">Bitiş Tarihi</label>
                  <Calendar className="absolute left-3 top-[calc(50%+8px)] transform -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 " />
                  <Input
                    type="date"
                    value={dateTo}
                    onChange={(e) => {
                      setDateTo(e.target.value);
                      setQuickDateFilter('custom');
                      setCurrentPage(1);
                    }}
                    className="pl-10 dark:bg-white/5 bg-black/5 dark:text-white dark:placeholder-neutral-400 placeholder-neutral-500 rounded-xl"
                  />
                </div>

                {/* Browser Filter */}
                <div className="relative" ref={browserFilterRef}>
                  <label className="dark:text-neutral-400 text-neutral-500 text-xs mb-1 block">Tarayıcı</label>
                  <Globe className="absolute left-3 top-[calc(50%+8px)] transform -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none z-10" />
                  <button
                    type="button"
                    onClick={() => {
                      updateBrowserDropdownPosition();
                      setShowBrowserDropdown(!showBrowserDropdown);
                    }}
                    className="w-full dark:bg-white/5 bg-black/5 rounded-xl pl-10 pr-8 py-2 dark:text-white text-left appearance-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 focus:outline-none"
                  >
                    {filterBrowser || 'Hepsi'}
                  </button>
                  {filterBrowser ? (
                    <button
                      onClick={() => {
                        setFilterBrowser('');
                        setCurrentPage(1);
                      }}
                      className="absolute right-3 top-[calc(50%+8px)] -translate-y-1/2 dark:text-neutral-400 text-neutral-500 hover:text-white z-10"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  ) : (
                    <ChevronDown className="absolute right-3 top-[calc(50%+8px)] transform -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none" />
                  )}
                </div>

                {/* Browser Dropdown */}
                {showBrowserDropdown && (
                  <>
                    <div 
                      className="fixed inset-0 z-[9998]" 
                      onClick={() => setShowBrowserDropdown(false)}
                    />
                    <div 
                      className="fixed z-[9999] dark:bg-black/50 bg-white/50 dark:border-white/10 border-black/10 border-2 rounded-xl backdrop-blur-3xl shadow-2xl overflow-y-auto"
                      style={{
                        top: browserDropdownPosition.top,
                        left: browserDropdownPosition.left,
                        width: browserDropdownPosition.width || 200
                      }}
                    >
                      {[
                        { value: '', label: 'Tüm Tarayıcılar', icon: <Globe className="w-4 h-4 text-gray-400" />, color: 'bg-gray-500/20' },
                        { value: 'Chrome', label: 'Chrome', icon: <Chrome className="w-4 h-4 text-blue-400" />, color: 'bg-blue-500/20' },
                        { value: 'Firefox', label: 'Firefox', icon: <Globe className="w-4 h-4 text-orange-400" />, color: 'bg-orange-500/20' },
                        { value: 'Safari', label: 'Safari', icon: <Apple className="w-4 h-4 text-gray-400" />, color: 'bg-gray-500/20' },
                        { value: 'Edge', label: 'Edge', icon: <Globe className="w-4 h-4 text-cyan-400" />, color: 'bg-cyan-500/20' },
                        { value: 'Opera', label: 'Opera', icon: <Globe className="w-4 h-4 text-red-400" />, color: 'bg-red-500/20' },
                      ].map((browser) => (
                        <button
                          key={browser.value}
                          onClick={() => {
                            setFilterBrowser(browser.value);
                            setShowBrowserDropdown(false);
                            setCurrentPage(1);
                          }}
                          className={`w-full px-4 py-2.5 text-left dark:text-white dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all ${
                            filterBrowser === browser.value ? 'dark:bg-white/10 bg-black/10' : ''
                          }`}
                        >
                          <div className={`w-8 h-8 rounded-full ${browser.color} flex items-center justify-center flex-shrink-0`}>
                            {browser.icon}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="dark:text-white text-black font-medium text-sm">{browser.label}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {/* OS Filter */}
                <div className="relative" ref={osFilterRef}>
                  <label className="dark:text-neutral-400 text-neutral-500 text-xs mb-1 block">İşletim Sistemi</label>
                  <Laptop className="absolute left-3 top-[calc(50%+8px)] transform -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none z-10" />
                  <button
                    type="button"
                    onClick={() => {
                      updateOSDropdownPosition();
                      setShowOSDropdown(!showOSDropdown);
                    }}
                    className="w-full dark:bg-white/5 bg-black/5 rounded-xl pl-10 pr-8 py-2 dark:text-white text-left appearance-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 focus:outline-none"
                  >
                    {filterOS || 'Hepsi'}
                  </button>
                  {filterOS ? (
                    <button
                      onClick={() => {
                        setFilterOS('');
                        setCurrentPage(1);
                      }}
                      className="absolute right-3 top-[calc(50%+8px)] -translate-y-1/2 dark:text-neutral-400 text-neutral-500 hover:text-white z-10"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  ) : (
                    <ChevronDown className="absolute right-3 top-[calc(50%+8px)] transform -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none" />
                  )}
                </div>

                {/* OS Dropdown */}
                {showOSDropdown && (
                  <>
                    <div 
                      className="fixed inset-0 z-[9998]" 
                      onClick={() => setShowOSDropdown(false)}
                    />
                    <div 
                      className="fixed z-[9999] dark:bg-black/50 bg-white/50 dark:border-white/10 border-black/10 border-2 rounded-xl backdrop-blur-3xl shadow-2xl overflow-y-auto"
                      style={{
                        top: osDropdownPosition.top,
                        left: osDropdownPosition.left,
                        width: osDropdownPosition.width || 200
                      }}
                    >
                      {[
                        { value: '', label: 'Tüm İşletim Sistemleri', icon: <Laptop className="w-4 h-4 text-gray-400" />, color: 'bg-gray-500/20' },
                        { value: 'Windows', label: 'Windows', icon: <Monitor className="w-4 h-4 text-blue-400" />, color: 'bg-blue-500/20' },
                        { value: 'macOS', label: 'macOS', icon: <Apple className="w-4 h-4 text-gray-400" />, color: 'bg-gray-500/20' },
                        { value: 'Linux', label: 'Linux', icon: <Laptop className="w-4 h-4 text-orange-400" />, color: 'bg-orange-500/20' },
                        { value: 'iOS', label: 'iOS', icon: <Smartphone className="w-4 h-4 text-gray-400" />, color: 'bg-gray-500/20' },
                        { value: 'Android', label: 'Android', icon: <Smartphone className="w-4 h-4 text-green-400" />, color: 'bg-green-500/20' },
                      ].map((os) => (
                        <button
                          key={os.value}
                          onClick={() => {
                            setFilterOS(os.value);
                            setShowOSDropdown(false);
                            setCurrentPage(1);
                          }}
                          className={`w-full px-4 py-2.5 text-left dark:text-white dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all ${
                            filterOS === os.value ? 'dark:bg-white/10 bg-black/10' : ''
                          }`}
                        >
                          <div className={`w-8 h-8 rounded-full ${os.color} flex items-center justify-center flex-shrink-0`}>
                            {os.icon}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="dark:text-white text-black font-medium text-sm">{os.label}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {/* User Status Filter */}
                <div className="relative" ref={statusFilterRef}>
                  <label className="dark:text-neutral-400 text-neutral-500 text-xs mb-1 block">Kullanıcı Durumu</label>
                  <Users className="absolute left-3 top-[calc(50%+8px)] transform -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none z-10" />
                  <button
                    type="button"
                    onClick={() => {
                      updateStatusDropdownPosition();
                      setShowStatusDropdown(!showStatusDropdown);
                    }}
                    className="w-full dark:bg-white/5 bg-black/5 rounded-xl pl-10 pr-8 py-2 dark:text-white text-left appearance-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 focus:outline-none"
                  >
                    {filterStatus === 'registered' && 'Kayıtlı Kullanıcılar'}
                    {filterStatus === 'anonymous' && 'Anonim Ziyaretçiler'}
                    {filterStatus === 'all' && 'Hepsi'}
                  </button>
                  {filterStatus !== 'all' ? (
                    <button
                      onClick={() => {
                        setFilterStatus('all');
                        setCurrentPage(1);
                      }}
                      className="absolute right-3 top-[calc(50%+8px)] -translate-y-1/2 dark:text-neutral-400 text-neutral-500 hover:text-white z-10"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  ) : (
                    <ChevronDown className="absolute right-3 top-[calc(50%+8px)] transform -translate-y-1/2 w-4 h-4 dark:text-neutral-400 text-neutral-500 pointer-events-none" />
                  )}
                </div>

                {/* Status Dropdown */}
                {showStatusDropdown && (
                  <>
                    <div 
                      className="fixed inset-0 z-[9998]" 
                      onClick={() => setShowStatusDropdown(false)}
                    />
                    <div 
                      className="fixed z-[9999] dark:bg-black/50 bg-white/50 dark:border-white/10 border-black/10 border-2 rounded-xl backdrop-blur-3xl shadow-2xl overflow-y-auto"
                      style={{
                        top: statusDropdownPosition.top,
                        left: statusDropdownPosition.left,
                        width: statusDropdownPosition.width || 200
                      }}
                    >
                      {[
                        { value: 'all' as const, label: 'Tümü', icon: <Users className="w-4 h-4 text-gray-400" />, color: 'bg-gray-500/20' },
                        { value: 'registered' as const, label: 'Kayıtlı Kullanıcılar', icon: <User className="w-4 h-4 text-green-400" />, color: 'bg-green-500/20' },
                        { value: 'anonymous' as const, label: 'Anonim Ziyaretçiler', icon: <User className="w-4 h-4 text-orange-400" />, color: 'bg-orange-500/20' },
                      ].map((status) => (
                        <button
                          key={status.value}
                          onClick={() => {
                            setFilterStatus(status.value);
                            setShowStatusDropdown(false);
                            setCurrentPage(1);
                          }}
                          className={`w-full px-4 py-2.5 text-left dark:text-white dark:hover:bg-white/5 hover:bg-black/5 flex items-center gap-3 transition-all ${
                            filterStatus === status.value ? 'dark:bg-white/10 bg-black/10' : ''
                          }`}
                        >
                          <div className={`w-8 h-8 rounded-full ${status.color} flex items-center justify-center flex-shrink-0`}>
                            {status.icon}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="dark:text-white text-black font-medium text-sm">{status.label}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>

              {/* Sort Options */}
              <div className="flex flex-wrap items-center gap-4">
                <span className="dark:text-neutral-400 text-neutral-500 text-sm">Sıralama:</span>
                <div className="flex flex-wrap gap-2">
                  {[
                    { key: 'startTime', label: 'Tarih' },
                    { key: 'duration', label: 'Süre' },
                    { key: 'pageViewCount', label: 'Sayfa Sayısı' },
                    { key: 'eventCount', label: 'Etkinlik' },
                  ].map((option) => (
                    <Button
                      key={option.key}
                      variant="outline"
                      size="sm"
                      onClick={() => handleSort(option.key)}
                      className={`bg-blue-500 text-white rounded-xl border-0  ${
                        sortBy === option.key ? 'dark:bg-blue-500/20 dark:text-blue-400 text-blue-700 bg-blue-200' : ''
                      } hover:scale-105 active:scale-95 active:rounded-3xl transition-all`}
                    >
                      {option.label}
                      {sortBy === option.key && (
                        <ArrowUpDown className={`w-3 h-3 ml-1 ${sortOrder === 'asc' ? 'rotate-180' : ''}`} />
                      )}
                    </Button>
                  ))}
                </div>

                {/* Page Size */}
                <div className="ml-auto flex items-center gap-2">
                  <span className="dark:text-neutral-400 text-neutral-500 text-sm">Sayfa başına:</span>
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                    className="dark:bg-white/5 bg-black/5 rounded-xl px-3 py-2 dark:text-white text-sm"
                  >
                    <option value="10" className="bg-gray-900 text-white">10</option>
                    <option value="20" className="bg-gray-900 text-white">20</option>
                    <option value="50" className="bg-gray-900 text-white">50</option>
                    <option value="100" className="bg-gray-900 text-white">100</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Active Filters Display */}
          {activeFilterCount > 0 && (
            <div className="pt-4 border-t border-white/10">
              <div className="flex items-center justify-between mb-3">
                <span className="dark:text-white text-sm font-medium flex items-center gap-2">
                  <Filter className="w-4 h-4" />
                  Aktif Filtreler ({activeFilterCount})
                </span>
                <Button
                  onClick={clearAllFilters}
                  variant="ghost"
                  size="sm"
                  className="dark:text-red-400 text-red-700 dark:hover:bg-red-500/20 hover:bg-red-200 rounded-xl"
                >
                  <X className="w-4 h-4 mr-1" />
                  Tümünü Temizle
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {searchTerm && (
                  <Badge className="dark:bg-neutral-500/20 dark:text-neutral-400 bg-neutral-200 text-neutral-700 px-3 py-1 gap-2">
                    <Search className="w-3 h-3" />
                    {searchTerm}
                    <button onClick={() => setSearchTerm('')} className="dark:hover:text-white hover:text-black">
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                )}
                {filterDevice && (
                  <Badge className="dark:bg-neutral-500/20 dark:text-neutral-400 bg-neutral-200 text-neutral-700 px-3 py-1 gap-2">
                    <Monitor className="w-3 h-3" />
                    {filterDevice}
                    <button onClick={() => setFilterDevice('')} className="dark:hover:text-white hover:text-black">
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                )}
                {filterBrowser && (
                  <Badge className="dark:bg-neutral-500/20 dark:text-neutral-400 bg-neutral-200 text-neutral-700 px-3 py-1 gap-2">
                    <Globe className="w-3 h-3" />
                    {filterBrowser}
                    <button onClick={() => setFilterBrowser('')} className="dark:hover:text-white hover:text-black">
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                )}
                {filterOS && (
                  <Badge className="dark:bg-neutral-500/20 dark:text-neutral-400 bg-neutral-200 text-neutral-700 px-3 py-1 gap-2">
                    <Laptop className="w-3 h-3" />
                    {filterOS}
                    <button onClick={() => setFilterOS('')} className="dark:hover:text-white hover:text-black">
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                )}
                {filterStatus !== 'all' && (
                  <Badge className="dark:bg-neutral-500/20 dark:text-neutral-400 bg-neutral-200 text-neutral-700 px-3 py-1 gap-2">
                    <Users className="w-3 h-3" />
                    {filterStatus === 'registered' ? 'Kayıtlı' : 'Anonim'}
                    <button onClick={() => setFilterStatus('all')} className="dark:hover:text-white hover:text-black">
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                )}
                {selectedUser && (
                  <Badge className="dark:bg-neutral-500/20 dark:text-neutral-400 bg-neutral-200 text-neutral-700 px-3 py-1 gap-2">
                    <User className="w-3 h-3" />
                    {uniqueUsers.find(u => u.email === selectedUser)?.name || selectedUser}
                    <button onClick={() => setSelectedUser('')} className="dark:hover:text-white hover:text-black">
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                )}
                {(dateFrom || dateTo) && (
                  <Badge className="dark:bg-neutral-500/20 dark:text-neutral-400 bg-neutral-200 text-neutral-700 px-3 py-1 gap-2">
                    <Calendar className="w-3 h-3" />
                    {dateFrom || '∞'} → {dateTo || '∞'}
                    <button onClick={clearDateFilters} className="dark:hover:text-white hover:text-black">
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* View Mode Toggle & Results Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-semibold dark:text-white flex items-center gap-2">
            Session Listesi
          </h2>
          <Badge variant="secondary" className="dark:bg-white/5 bg-black/5 dark:text-neutral-400 text-neutral-500 border-0">
            {data?.total || 0} sonuç
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={viewMode === 'list' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setViewMode('list')}
            className={viewMode === 'list' 
              ? '!bg-blue-500 !text-white hover:scale-105 active:scale-95 transition-all active:rounded-3xl ' 
              : 'dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 hover:scale-105 active:scale-95 transition-all active:rounded-3xl '}
          >
            <List className="w-4 h-4" />
          </Button>
          <Button
            variant={viewMode === 'grid' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setViewMode('grid')}
            className={viewMode === 'grid' 
              ? '!bg-blue-500 !text-white hover:scale-105 active:scale-95 transition-all active:rounded-3xl ' 
              : 'dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 border-2 hover:scale-105 active:scale-95 transition-all active:rounded-3xl '}
          >
            <LayoutGrid className="w-4 h-4" />
          </Button>
        </div>
      </div>
      {/* Sessions List / Grid */}
      {!data?.sessions?.length ? (
        <Card className="bg-white/5 backdrop-blur-sm border border-white/10">
          <CardContent className="py-16">
            <div className="flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-4">
                <AlertCircle className="w-8 h-8 text-white/40" />
              </div>
              <h3 className="text-lg font-medium text-white/80 mb-2">Hiç session bulunamadı</h3>
              <p className="dark:text-neutral-400 text-neutral-500 text-sm max-w-md">
                Seçili filtrelerle eşleşen session bulunmuyor. Filtreleri temizleyip tekrar deneyin.
              </p>
              {activeFilterCount > 0 && (
                <Button
                  onClick={clearAllFilters}
                  variant="outline"
                  size="sm"
                  className="mt-4 bg-white/5 border-white/10 text-white/70 hover:bg-white/10"
                >
                  <X className="w-4 h-4 mr-2" />
                  Filtreleri Temizle
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ) : viewMode === 'grid' ? (
        /* Grid View */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.sessions.map((session) => (
            <Card 
              key={session.id} 
              className={`bg-gradient-to-br from-white/5 to-white/[0.02] backdrop-blur-sm border transition-all hover:scale-[1.02] hover:shadow-xl ${
                isSessionActive(session) 
                  ? 'border-green-500/20 shadow-green-500/10' 
                  : 'border-white/10'
              }`}
            >
              <CardContent className="p-5">
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center overflow-hidden ${
                      session.user 
                        ? 'bg-blue-500/20' 
                        : 'bg-gray-500/20'
                    }`}>
                      {session.user?.image ? (
                        <img 
                          src={session.user.image} 
                          alt={session.user.name || ''} 
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className={`w-6 h-6 ${session.user ? 'text-blue-400' : 'dark:text-neutral-400 text-neutral-500'}`} />
                      )}
                    </div>
                    <div>
                      <p className="text-white font-medium truncate max-w-[150px]">
                        {session.user?.name || 'Anonim'}
                      </p>
                      <p className="dark:text-neutral-400 text-neutral-500 text-xs truncate max-w-[150px]">
                        {session.user?.email || session.ip}
                      </p>
                    </div>
                  </div>
                  {isSessionActive(session) && (
                    <Badge className="bg-green-500/20 text-green-400 border-0 animate-pulse">
                      <Signal className="w-3 h-3 mr-1" />
                      Aktif
                    </Badge>
                  )}
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-3 gap-2 mb-4">
                  <div className="bg-white/5 rounded-lg p-2 text-center">
                    <Timer className="w-4 h-4 text-orange-400 mx-auto mb-1" />
                    <p className="text-white font-semibold text-sm">{formatDuration(session.duration || 0)}</p>
                    <p className="text-white/40 text-xs">Süre</p>
                  </div>
                  <div className="bg-white/5 rounded-lg p-2 text-center">
                    <Eye className="w-4 h-4 text-cyan-400 mx-auto mb-1" />
                    <p className="text-white font-semibold text-sm">{session.pageViewCount}</p>
                    <p className="text-white/40 text-xs">Sayfa</p>
                  </div>
                  <div className="bg-white/5 rounded-lg p-2 text-center">
                    <MousePointer className="w-4 h-4 text-pink-400 mx-auto mb-1" />
                    <p className="text-white font-semibold text-sm">{session.eventCount}</p>
                    <p className="text-white/40 text-xs">Etkinlik</p>
                  </div>
                </div>

                {/* Device Info */}
                <div className="flex items-center gap-2 dark:text-neutral-400 text-neutral-500 text-xs mb-4">
                  <span className="flex items-center gap-1">
                    {getDeviceIcon(session.deviceType)}
                    {session.deviceType}
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    {getBrowserIcon(session.browser)}
                    {session.browser}
                  </span>
                  {session.country && (
                    <>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {session.country}
                      </span>
                    </>
                  )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between pt-3 border-t border-white/10">
                  <span className="text-white/40 text-xs flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {formatRelativeTime(session.startTime)}
                  </span>
                  <Link href={`/admin/analytics/sessions/${session.id}`}>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 h-8 px-3"
                    >
                      Detay
                      <ExternalLink className="w-3 h-3 ml-1" />
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        /* List View */
        <Card className="dark:bg-white/5 bg-black/5 borde-2 dark:border-white/5 border-black/5 overflow-hidden">
          <div className="divide-y dark:divide-white/5 divide-black/5">
            {data.sessions.map((session, index) => (
              <div
                key={session.id}
                className={`p-4 hover:bg-white/5 transition-all ${
                  isSessionActive(session) ? 'bg-green-500/5' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-4">
                  {/* Left Side - User & Session Info */}
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    {/* Row Number */}
                    <div className="dark:text-neutral-400 text-neutral-500 text-sm w-8 text-center hidden lg:block">
                      #{(currentPage - 1) * pageSize + index + 1}
                    </div>

                    {/* User Avatar/Icon */}
                    <div className={`relative w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden ${
                      session.user ? 'dark:bg-blue-500/20 bg-blue-200' : 'dark:bg-gray-500/20 bg-gray-200'
                    }`}>
                      {session.user?.image ? (
                        <img 
                          src={session.user.image} 
                          alt={session.user.name || ''} 
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className={`w-6 h-6 ${session.user ? 'dark:text-blue-400 text-blue-700' : 'dark:text-neutral-400 text-neutral-700'}`} />
                      )}
                      {isSessionActive(session) && (
                        <div className="absolute z-50 -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-gray-900 animate-pulse" />
                      )}
                    </div>

                    {/* Session Details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="dark:text-white font-medium truncate">
                          {session.user?.name || 'Anonim Kullanıcı'}
                        </span>
                      </div>
                      <div className="dark:text-neutral-400 text-neutral-500 text-sm mb-2 truncate">
                        {session.user?.email || `IP: ${session.ip}`}
                      </div>
                      <div className="flex items-center gap-3 dark:text-neutral-400 text-neutral-500 text-xs flex-wrap">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatRelativeTime(session.startTime)}
                        </span>
                        <span className="flex items-center gap-1">
                          {getDeviceIcon(session.deviceType)}
                          {session.deviceType}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right Side - Stats & Actions */}
                  <div className="flex items-center gap-6 flex-shrink-0">
                    {/* Stats */}
                    <div className="hidden md:flex items-center gap-4">
                      <div className="text-center">
                        <div className="flex items-center gap-1 dark:text-violet-400 text-violet-700">
                          <Timer className="w-4 h-4" />
                          <span className="font-semibold">{formatDuration(session.duration || 0)}</span>
                        </div>
                        <div className="dark:text-neutral-400 text-neutral-500 text-xs">Süre</div>
                      </div>
                      <div className="text-center">
                        <div className="flex items-center gap-1 dark:text-blue-400 text-blue-700">
                          <Eye className="w-4 h-4" />
                          <span className="font-semibold">{session.pageViewCount}</span>
                        </div>
                        <div className="dark:text-neutral-400 text-neutral-500 text-xs">Sayfa</div>
                      </div>
                      <div className="text-center">
                        <div className="flex items-center gap-1 dark:text-orange-400 text-orange-700">
                          <MousePointer className="w-4 h-4" />
                          <span className="font-semibold">{session.eventCount}</span>
                        </div>
                        <div className="dark:text-neutral-400 text-neutral-500 text-xs">Etkinlik</div>
                      </div>
                    </div>

                    {/* Session ID */}
                    <div className="hidden lg:block">
                      <div className="dark:bg-white/5 bg-black/5 dark:text-neutral-400 text-neutral-500 text-xs font-mono px-2 py-1 rounded-xl">
                        {session.sessionId.slice(0, 11)}
                      </div>
                    </div>

                    {/* Action Button */}
                    <Link href={`/admin/analytics/sessions/${session.id}`}>
                      <Button
                        variant="default"
                        size="sm"
                        className="rounded-xl dark:bg-white bg-black dark:text-black text-white hover:scale-105 active:scale-95 transition-all active:rounded-3xl dark:hover:bg-white/90 hover:bg-black/90"
                      >
                        <ExternalLink className="w-4 h-4 mr-2" />
                        Detay
                      </Button>
                    </Link>
                  </div>
                </div>

                {/* Mobile Stats - Only show on small screens */}
                <div className="flex md:hidden justify-center items-center gap-4 mt-3 pt-3 border-t-2 dark:border-white/5">
                  <div className="flex items-center gap-1 dark:text-violet-400 text-violet-700 text-sm">
                    <Timer className="w-3 h-3" />
                    {formatDuration(session.duration || 0)}
                  </div>
                  <div className="flex items-center gap-1 dark:text-blue-400 text-blue-700 text-sm">
                    <Eye className="w-3 h-3" />
                    {session.pageViewCount} sayfa
                  </div>
                  <div className="flex items-center gap-1 dark:text-orange-400 text-orange-700 text-sm">
                    <MousePointer className="w-3 h-3" />
                    {session.eventCount} etkinlik
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Advanced Pagination */}
      {data && data.totalPages > 1 && (
        <Card className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5">
          <CardContent className="py-4">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              {/* Page Info */}
              <div className="dark:text-neutral-400 text-neutral-500 text-sm">
                <span className="dark:text-white font-medium">{((currentPage - 1) * pageSize) + 1}</span>
                {' - '}
                <span className="dark:text-white font-medium">{Math.min(currentPage * pageSize, data.total)}</span>
                {' / '}
                <span className="dark:text-white">{data.total}</span>
                {' sonuç gösteriliyor'}
              </div>

              {/* Pagination Controls */}
              <div className="flex items-center gap-2">
                {/* First Page */}
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => setCurrentPage(1)}
                  disabled={currentPage === 1}
                  className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-30 w-9 h-9 p-0"
                >
                  <ChevronsLeft className="w-4 h-4" />
                </Button>

                {/* Previous Page */}
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-30 w-9 h-9 p-0"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                
                {/* Page Numbers */}
                <div className="flex items-center gap-1">
                  {(() => {
                    const pages: (number | string)[] = [];
                    const totalPages = data.totalPages;
                    const current = currentPage;
                    
                    if (totalPages <= 7) {
                      // Show all pages if 7 or fewer
                      for (let i = 1; i <= totalPages; i++) pages.push(i);
                    } else {
                      // Always show first page
                      pages.push(1);
                      
                      if (current > 3) pages.push('...');
                      
                      // Show pages around current
                      for (let i = Math.max(2, current - 1); i <= Math.min(totalPages - 1, current + 1); i++) {
                        pages.push(i);
                      }
                      
                      if (current < totalPages - 2) pages.push('...');
                      
                      // Always show last page
                      pages.push(totalPages);
                    }
                    
                    return pages.map((page, index) => (
                      page === '...' ? (
                        <span key={`ellipsis-${index}`} className="text-white/40 px-2">...</span>
                      ) : (
                        <Button
                          key={page}
                          variant="default"
                          size="sm"
                          onClick={() => setCurrentPage(page as number)}
                          className={page === currentPage 
                            ? "bg-blue-600 text-white hover:scale-105 active:scale-95 active:rounded-3xl transition-all w-9 h-9 p-0" 
                            : "dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all w-9 h-9 p-0"
                          }
                        >
                          {page}
                        </Button>
                      )
                    ));
                  })()}
                </div>

                {/* Next Page */}
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => setCurrentPage(Math.min(data.totalPages, currentPage + 1))}
                  disabled={currentPage === data.totalPages}
                  className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-30 w-9 h-9 p-0"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>

                {/* Last Page */}
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => setCurrentPage(data.totalPages)}
                  disabled={currentPage === data.totalPages}
                  className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-30 w-9 h-9 p-0"
                >
                  <ChevronsRight className="w-4 h-4" />
                </Button>
              </div>

              {/* Quick Jump */}
              <div className="flex items-center gap-2">
                <span className="dark:text-neutral-400 text-neutral-500 text-sm">Sayfaya git:</span>
                <Input
                  type="number"
                  min={1}
                  max={data.totalPages}
                  value={currentPage}
                  onChange={(e) => {
                    const page = parseInt(e.target.value);
                    if (page >= 1 && page <= data.totalPages) {
                      setCurrentPage(page);
                    }
                  }}
                  className="w-16 h-9 dark:bg-white/5 bg-black/5 dark:text-white text-center"
                />
                <span className="dark:text-neutral-400 text-neutral-500 text-sm">/ {data.totalPages}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
