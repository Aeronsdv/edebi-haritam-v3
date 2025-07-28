'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  Activity,
  MousePointer,
  Timer,
  ExternalLink,
  ArrowLeft,
  Download,
  Share,
  RefreshCw,
  Zap,
  Navigation,
  BarChart3
} from 'lucide-react';
import Link from 'next/link';

interface SessionDetailProps {
  sessionData: {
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
    user?: {
      id: string;
      name?: string;
      email: string;
      image?: string;
      createdAt: Date;
    };
    pageViews: Array<{
      id: string;
      path: string;
      title?: string;
      timestamp: Date;
      duration?: number;
      referrer?: string;
      user?: {
        id: string;
        name?: string;
        email: string;
      };
    }>;
    events: Array<{
      id: string;
      eventType: string;
      eventName: string;
      eventData?: any;
      timestamp: Date;
      user?: {
        id: string;
        name?: string;
        email: string;
      };
    }>;
  };
}

export default function SessionDetailView({ sessionData }: SessionDetailProps) {
  const [activeTab, setActiveTab] = useState('overview');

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
      return `${hours}h ${minutes}m ${remainingSeconds}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${remainingSeconds}s`;
    } else {
      return `${remainingSeconds}s`;
    }
  };

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleString('tr-TR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const getEventIcon = (eventType: string) => {
    switch (eventType.toLowerCase()) {
      case 'click': return <MousePointer className="w-4 h-4" />;
      case 'scroll': return <ArrowLeft className="w-4 h-4 rotate-90" />;
      case 'navigation': return <Navigation className="w-4 h-4" />;
      case 'download': return <Download className="w-4 h-4" />;
      case 'share': return <Share className="w-4 h-4" />;
      default: return <Zap className="w-4 h-4" />;
    }
  };

  const getEventColor = (eventType: string) => {
    switch (eventType.toLowerCase()) {
      case 'click': return 'bg-blue-500/20 text-blue-400';
      case 'scroll': return 'bg-green-500/20 text-green-400';
      case 'navigation': return 'bg-purple-500/20 text-purple-400';
      case 'download': return 'bg-orange-500/20 text-orange-400';
      case 'share': return 'bg-pink-500/20 text-pink-400';
      default: return 'bg-gray-500/20 text-gray-400';
    }
  };

  // Page view'ları zaman sırasına göre grupla
  const timelineEvents = [
    ...sessionData.pageViews.map(pv => ({
      type: 'pageview',
      timestamp: pv.timestamp,
      data: pv
    })),
    ...sessionData.events.map(ev => ({
      type: 'event',
      timestamp: ev.timestamp,
      data: ev
    }))
  ].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  // Session süresini hesapla
  const sessionDuration = sessionData.duration || 
    (sessionData.endTime ? 
      (new Date(sessionData.endTime).getTime() - new Date(sessionData.startTime).getTime()) / 1000 
      : 0);

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <div className="flex items-center gap-4">
        <Link href="/admin/analytics/sessions">
          <Button
            variant="outline"
            size="sm"
            className="bg-white/5 border-white/10 text-white hover:bg-white/10"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Geri Dön
          </Button>
        </Link>
        
        <div className="flex-1" />
        
        <Button
          variant="outline"
          size="sm"
          className="bg-white/5 border-white/10 text-white hover:bg-white/10"
        >
          <Download className="w-4 h-4 mr-2" />
          Rapor İndir
        </Button>
      </div>

      {/* Session Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-white/5 backdrop-blur-sm border border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center">
                <Timer className="w-6 h-6 text-blue-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-white">{formatDuration(sessionDuration)}</div>
                <div className="text-white/60 text-sm">Session Süresi</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-sm border border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center">
                <Eye className="w-6 h-6 text-green-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-white">{sessionData.pageViews.length}</div>
                <div className="text-white/60 text-sm">Sayfa Görüntüleme</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-sm border border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center">
                <MousePointer className="w-6 h-6 text-purple-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-white">{sessionData.events.length}</div>
                <div className="text-white/60 text-sm">Kullanıcı Etkileşimi</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-sm border border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-orange-500/20 rounded-xl flex items-center justify-center">
                {getDeviceIcon(sessionData.deviceType)}
              </div>
              <div>
                <div className="text-lg font-bold text-white">{sessionData.deviceType}</div>
                <div className="text-white/60 text-sm">{sessionData.browser}</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* User Information */}
      <Card className="bg-white/5 backdrop-blur-sm border border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <User className="w-5 h-5" />
            Kullanıcı Bilgileri
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* User Profile */}
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-blue-500/20 rounded-xl flex items-center justify-center">
                {sessionData.user?.image ? (
                  <img 
                    src={sessionData.user.image} 
                    alt={sessionData.user.name || ''} 
                    className="w-full h-full rounded-xl object-cover"
                  />
                ) : (
                  <User className="w-8 h-8 text-blue-400" />
                )}
              </div>
              <div>
                <div className="text-lg font-semibold text-white">
                  {sessionData.user?.name || 'Anonim Kullanıcı'}
                </div>
                <div className="text-white/60">
                  {sessionData.user?.email || `IP: ${sessionData.ip}`}
                </div>
                <div className="flex items-center gap-2 mt-2">
                  {sessionData.user ? (
                    <Badge className="bg-green-500/20 text-green-400">Kayıtlı Kullanıcı</Badge>
                  ) : (
                    <Badge className="bg-gray-500/20 text-gray-400">Anonim</Badge>
                  )}
                  {sessionData.user?.createdAt && (
                    <Badge variant="outline" className="border-white/20 text-white/60">
                      {new Date(sessionData.user.createdAt).toLocaleDateString('tr-TR')} tarihinde kayıt
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            {/* Technical Details */}
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-white/60">Cihaz Türü:</span>
                <span className="text-white flex items-center gap-2">
                  {getDeviceIcon(sessionData.deviceType)}
                  {sessionData.deviceType}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-white/60">Tarayıcı:</span>
                <span className="text-white">{sessionData.browser}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-white/60">İşletim Sistemi:</span>
                <span className="text-white">{sessionData.os}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-white/60">IP Adresi:</span>
                <span className="text-white font-mono">{sessionData.ip}</span>
              </div>
              {sessionData.country && (
                <div className="flex justify-between items-center">
                  <span className="text-white/60">Konum:</span>
                  <span className="text-white flex items-center gap-2">
                    <MapPin className="w-4 h-4" />
                    {sessionData.city ? `${sessionData.city}, ${sessionData.country}` : sessionData.country}
                  </span>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Session Details Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="bg-gray-800 border-gray-700">
          <TabsTrigger value="overview" className="text-gray-300 data-[state=active]:text-white">
            Genel Bakış
          </TabsTrigger>
          <TabsTrigger value="timeline" className="text-gray-300 data-[state=active]:text-white">
            Zaman Çizelgesi
          </TabsTrigger>
          <TabsTrigger value="pages" className="text-gray-300 data-[state=active]:text-white">
            Sayfa Görüntülemeleri
          </TabsTrigger>
          <TabsTrigger value="events" className="text-gray-300 data-[state=active]:text-white">
            Etkinlikler
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Most Visited Pages */}
            <Card className="bg-white/5 backdrop-blur-sm border border-white/10">
              <CardHeader>
                <CardTitle className="text-white">En Çok Ziyaret Edilen Sayfalar</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {Object.entries(
                    sessionData.pageViews.reduce((acc, pv) => {
                      acc[pv.path] = (acc[pv.path] || 0) + 1;
                      return acc;
                    }, {} as Record<string, number>)
                  )
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 5)
                    .map(([path, count]) => (
                      <div key={path} className="flex justify-between items-center p-2 bg-white/5 rounded-lg">
                        <span className="text-white font-mono text-sm">{path}</span>
                        <Badge className="bg-blue-500/20 text-blue-400">{count}</Badge>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>

            {/* Event Summary */}
            <Card className="bg-white/5 backdrop-blur-sm border border-white/10">
              <CardHeader>
                <CardTitle className="text-white">Etkinlik Özeti</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {Object.entries(
                    sessionData.events.reduce((acc, ev) => {
                      acc[ev.eventType] = (acc[ev.eventType] || 0) + 1;
                      return acc;
                    }, {} as Record<string, number>)
                  )
                    .sort((a, b) => b[1] - a[1])
                    .map(([type, count]) => (
                      <div key={type} className="flex justify-between items-center p-2 bg-white/5 rounded-lg">
                        <span className="text-white flex items-center gap-2">
                          {getEventIcon(type)}
                          {type}
                        </span>
                        <Badge className={getEventColor(type)}>{count}</Badge>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="timeline" className="space-y-4">
          <Card className="bg-white/5 backdrop-blur-sm border border-white/10">
            <CardHeader>
              <CardTitle className="text-white">Session Zaman Çizelgesi</CardTitle>
              <CardDescription className="text-white/60">
                Kullanıcının session boyunca gerçekleştirdiği tüm aktiviteler
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {timelineEvents.map((item, index) => (
                  <div key={index} className="flex items-start gap-4 p-3 bg-white/5 rounded-lg">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center bg-white/10 flex-shrink-0">
                      {item.type === 'pageview' ? (
                        <Eye className="w-4 h-4 text-blue-400" />
                      ) : (
                        getEventIcon((item.data as any).eventType)
                      )}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-white font-medium">
                          {item.type === 'pageview' ? 'Sayfa Görüntüleme' : (item.data as any).eventName}
                        </span>
                        <Badge 
                          variant="outline" 
                          className={item.type === 'pageview' 
                            ? 'border-blue-500/50 text-blue-400' 
                            : getEventColor((item.data as any).eventType)
                          }
                        >
                          {item.type === 'pageview' ? 'Page View' : (item.data as any).eventType}
                        </Badge>
                      </div>
                      
                      <div className="text-white/60 text-sm mb-2">
                        {item.type === 'pageview' 
                          ? (item.data as any).path 
                          : (item.data as any).eventData ? JSON.stringify((item.data as any).eventData) : 'No additional data'
                        }
                      </div>
                      
                      <div className="text-white/40 text-xs">
                        {formatTime(item.timestamp)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pages" className="space-y-4">
          <Card className="bg-white/5 backdrop-blur-sm border border-white/10">
            <CardHeader>
              <CardTitle className="text-white">Sayfa Görüntülemeleri</CardTitle>
              <CardDescription className="text-white/60">
                {sessionData.pageViews.length} sayfa görüntüleme kayıtlandı
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {sessionData.pageViews.map((pageView, index) => (
                  <div key={pageView.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                    <div className="flex-1">
                      <div className="text-white font-medium mb-1">
                        {pageView.title || pageView.path}
                      </div>
                      <div className="text-white/60 text-sm font-mono mb-2">
                        {pageView.path}
                      </div>
                      <div className="flex items-center gap-4 text-white/50 text-xs">
                        <span>{formatTime(pageView.timestamp)}</span>
                        {pageView.duration && (
                          <span>Süre: {formatDuration(pageView.duration)}</span>
                        )}
                        {pageView.referrer && (
                          <span>Referrer: {pageView.referrer}</span>
                        )}
                      </div>
                    </div>
                    <Badge variant="outline" className="border-blue-500/50 text-blue-400">
                      #{index + 1}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="events" className="space-y-4">
          <Card className="bg-white/5 backdrop-blur-sm border border-white/10">
            <CardHeader>
              <CardTitle className="text-white">Kullanıcı Etkinlikleri</CardTitle>
              <CardDescription className="text-white/60">
                {sessionData.events.length} etkinlik kayıtlandı
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {sessionData.events.map((event, index) => (
                  <div key={event.id} className="flex items-start gap-3 p-3 bg-white/5 rounded-lg">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${getEventColor(event.eventType)}`}>
                      {getEventIcon(event.eventType)}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-white font-medium">{event.eventName}</span>
                        <Badge className={getEventColor(event.eventType)}>
                          {event.eventType}
                        </Badge>
                      </div>
                      
                      {event.eventData && (
                        <div className="text-white/60 text-sm mb-2 font-mono bg-white/5 p-2 rounded">
                          {JSON.stringify(event.eventData, null, 2)}
                        </div>
                      )}
                      
                      <div className="text-white/40 text-xs">
                        {formatTime(event.timestamp)}
                      </div>
                    </div>
                    
                    <Badge variant="outline" className="border-white/20 text-white/60">
                      #{index + 1}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
