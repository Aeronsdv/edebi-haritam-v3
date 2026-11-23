'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';

interface AnalyticsData {
  summary: {
    totalPageViews: number;
    uniqueVisitors: number;
    totalSessions: number;
    avgSessionDuration: number;
    bounceRate: number;
  };
  topPages: { path: string; views: number }[];
  deviceStats: { type: string; count: number }[];
  browserStats: { browser: string; count: number }[];
  dailyStats: { date: string; pageViews: number; sessions: number }[];
  topEvents: { type: string; name: string; count: number }[];
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

export default function AnalyticsDashboard() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState(30);

  useEffect(() => {
    fetchAnalyticsData();
  }, [timeRange]);

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/analytics/dashboard?days=${timeRange}`);
      if (response.ok) {
        const analyticsData = await response.json();
        setData(analyticsData);
      }
    } catch (error) {
      console.error('Failed to fetch analytics data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDuration = (seconds: number) => {
    if (!seconds || seconds === 0) return '0s';
    
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m ${remainingSeconds}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${remainingSeconds}s`;
    } else {
      return `${remainingSeconds}s`;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center p-8">
        <p className="text-gray-400">Analytics verileri yüklenemedi.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Time Range Selector */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-semibold dark:text-white">İstatistikler</h2>
        <div className="flex gap-2">
          {[7, 30, 90].map((days) => (
            <button
              key={days}
              onClick={() => setTimeRange(days)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all active:scale-[0.97] ${
                timeRange === days
                  ? 'bg-blue-500 text-white'
                  : 'dark:bg-white/5 bg-black/5 dark:text-neutral-400 text-neutral-500 hover:dark:bg-white/10 hover:bg-black/10'
              }`}
            >
              Son {days} gün
            </button>
          ))}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="dark:bg-white/[0.04] bg-black/[0.03] border-0 rounded-xl">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium dark:text-neutral-400 text-neutral-500">Toplam Sayfa Görüntüleme</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold dark:text-white">{data.summary.totalPageViews.toLocaleString()}</div>
          </CardContent>
        </Card>

        <Card className="dark:bg-white/[0.04] bg-black/[0.03] border-0 rounded-xl">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium dark:text-neutral-400 text-neutral-500">Benzersiz Ziyaretçi</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold dark:text-white">{data.summary.uniqueVisitors.toLocaleString()}</div>
          </CardContent>
        </Card>

        <Card className="dark:bg-white/[0.04] bg-black/[0.03] border-0 rounded-xl">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium dark:text-neutral-400 text-neutral-500">Toplam Oturum</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold dark:text-white">{data.summary.totalSessions.toLocaleString()}</div>
          </CardContent>
        </Card>

        <Card className="dark:bg-white/[0.04] bg-black/[0.03] border-0 rounded-xl">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium dark:text-neutral-400 text-neutral-500">Ortalama Oturum Süresi</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold dark:text-white">
              {formatDuration(data.summary.avgSessionDuration || 0)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <Tabs defaultValue="overview" className="space-y-4 -mb-4">
        <TabsList className="bg-transparent border-b-0 gap-2 flex flex-wrap">
          <TabsTrigger value="overview" className="active:scale-[0.97] dark:bg-white/5 bg-black/5 transition-all dark:text-neutral-400 text-neutral-500 data-[state=active]:!text-white">Genel Bakış</TabsTrigger>
          <TabsTrigger value="pages" className="active:scale-[0.97] dark:bg-white/5 bg-black/5 transition-all dark:text-neutral-400 text-neutral-500 data-[state=active]:!text-white">Sayfalar</TabsTrigger>
          <TabsTrigger value="events" className="active:scale-[0.97] dark:bg-white/5 bg-black/5 transition-all dark:text-neutral-400 text-neutral-500 data-[state=active]:!text-white">Etkinlikler</TabsTrigger>
          <TabsTrigger value="devices" className="active:scale-[0.97] dark:bg-white/5 bg-black/5 transition-all dark:text-neutral-400 text-neutral-500 data-[state=active]:!text-white">Cihazlar</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <Card className="dark:bg-white/[0.04] bg-black/[0.03] border-0 rounded-xl">
            <CardHeader>
              <CardTitle className="dark:text-white">Günlük Trafik</CardTitle>
              <CardDescription className="dark:text-neutral-400 text-neutral-500">Sayfa görüntüleme ve oturum sayıları</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={data.dailyStats}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="date" stroke="#9CA3AF" />
                  <YAxis stroke="#9CA3AF" />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#1F2937', 
                      border: '1px solid #374151',
                      borderRadius: '8px',
                      color: '#fff'
                    }} 
                  />
                  <Legend />
                  <Line type="monotone" dataKey="pageViews" stroke="#3B82F6" name="Sayfa Görüntüleme" />
                  <Line type="monotone" dataKey="sessions" stroke="#10B981" name="Oturumlar" />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pages" className="space-y-4">
          <Card className="dark:bg-white/[0.04] bg-black/[0.03] border-0 rounded-xl">
            <CardHeader>
              <CardTitle className="dark:text-white">En Popüler Sayfalar</CardTitle>
              <CardDescription className="dark:text-neutral-400 text-neutral-500">En çok ziyaret edilen sayfalar</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={data.topPages.slice(0, 10)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="path" stroke="#9CA3AF" angle={-45} textAnchor="end" height={100} />
                  <YAxis stroke="#9CA3AF" />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#1F2937', 
                      border: '1px solid #374151',
                      borderRadius: '8px',
                      color: '#fff'
                    }} 
                  />
                  <Bar dataKey="views" fill="#3B82F6" name="Görüntüleme" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="dark:bg-white/[0.04] bg-black/[0.03] border-0 rounded-xl">
            <CardHeader>
              <CardTitle className="dark:text-white">Sayfa Listesi</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {data.topPages.slice(0, 15).map((page, index) => (
                  <div key={page.path} className="flex justify-between items-center p-2 rounded hover:dark:bg-white/10 hover:bg-black/10">
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="w-8 h-6 justify-center dark:text-neutral-300 text-neutral-600 dark:border-neutral-600 border-neutral-300">
                        {index + 1}
                      </Badge>
                      <span className="dark:text-neutral-300 text-neutral-600 font-mono text-sm">{page.path}</span>
                    </div>
                    <span className="text-blue-400 font-semibold">{page.views.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="events" className="space-y-4">
          <Card className="dark:bg-white/[0.04] bg-black/[0.03] border-0 rounded-xl">
            <CardHeader>
              <CardTitle className="dark:text-white">En Sık Gerçekleşen Etkinlikler</CardTitle>
              <CardDescription className="dark:text-neutral-400 text-neutral-500">Kullanıcı etkileşimleri</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {data.topEvents.slice(0, 10).map((event, index) => (
                  <div key={`${event.type}-${event.name}`} className="flex justify-between items-center p-3 rounded-lg dark:bg-white/5 bg-black/5">
                    <div>
                      <div className="font-medium dark:text-white">{event.name}</div>
                      <div className="text-sm dark:text-neutral-400 text-neutral-500">{event.type}</div>
                    </div>
                    <Badge variant="secondary" className="bg-blue-600 text-white">
                      {event.count.toLocaleString()}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="devices" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="dark:bg-white/[0.04] bg-black/[0.03] border-0 rounded-xl">
              <CardHeader>
                <CardTitle className="dark:text-white">Cihaz Türleri</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={data.deviceStats}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={(entry: any) => 
                        `${entry.type} ${entry.percent ? (entry.percent * 100).toFixed(0) : 0}%`
                      }
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="count"
                    >
                      {data.deviceStats.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#1F2937', 
                        border: '1px solid #374151',
                        borderRadius: '8px',
                        color: '#fff'
                      }} 
                    />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="dark:bg-white/[0.04] bg-black/[0.03] border-0 rounded-xl">
              <CardHeader>
                <CardTitle className="dark:text-white">Tarayıcılar</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={data.browserStats.slice(0, 5)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="browser" stroke="#9CA3AF" />
                    <YAxis stroke="#9CA3AF" />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#1F2937', 
                        border: '1px solid #374151',
                        borderRadius: '8px',
                        color: '#fff'
                      }} 
                    />
                    <Bar dataKey="count" fill="#10B981" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
