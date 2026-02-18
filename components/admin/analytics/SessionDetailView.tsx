'use client';

import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Clock,
  User,
  Monitor,
  Smartphone,
  Tablet,
  MapPin,
  Eye,
  MousePointer,
  ArrowLeft,
  Zap,
  Navigation,
  Download,
  Share,
  Globe,
} from 'lucide-react';
import Link from 'next/link';

interface SessionDetailProps {
  sessionData: {
    id: string;
    sessionId: string;
    userId?: string | null;
    startTime: Date;
    endTime?: Date | null;
    duration?: number | null;
    deviceType: string | null;
    browser: string | null;
    os: string | null;
    ip: string | null;
    userAgent: string | null;
    country?: string | null;
    city?: string | null;
    user?: {
      id: string;
      name?: string | null;
      email: string | null;
      image?: string | null;
      createdAt: Date;
    } | null;
    pageViews: Array<{
      id: string;
      path: string;
      title?: string | null;
      timestamp: Date;
      duration?: number | null;
      referrer?: string | null;
      [key: string]: any;
    }>;
    events: Array<{
      id: string;
      eventType: string;
      eventName: string;
      eventData?: any;
      timestamp: Date;
      [key: string]: any;
    }>;
  };
}

type TabKey = 'timeline' | 'pages' | 'events';

export default function SessionDetailView({ sessionData }: SessionDetailProps) {
  const [activeTab, setActiveTab] = useState<TabKey>('timeline');

  const getDeviceIcon = (deviceType: string | null) => {
    switch (deviceType?.toLowerCase()) {
      case 'mobile': return <Smartphone className="w-4 h-4" />;
      case 'tablet': return <Tablet className="w-4 h-4" />;
      default: return <Monitor className="w-4 h-4" />;
    }
  };

  const formatDuration = (seconds: number) => {
    if (!seconds || seconds === 0) return '0sn';
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    if (hours > 0) return `${hours}sa ${minutes}dk ${remainingSeconds}sn`;
    if (minutes > 0) return `${minutes}dk ${remainingSeconds}sn`;
    return `${remainingSeconds}sn`;
  };

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleString('tr-TR', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const formatTimeShort = (date: Date) => {
    return new Date(date).toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const getEventIcon = (eventType: string, size = 'w-3.5 h-3.5') => {
    switch (eventType.toLowerCase()) {
      case 'click': return <MousePointer className={size} />;
      case 'navigation': return <Navigation className={size} />;
      case 'download': return <Download className={size} />;
      case 'share': return <Share className={size} />;
      default: return <Zap className={size} />;
    }
  };

  // Renk sistemi: blue, violet, orange, neutral
  const getEventColor = (eventType: string) => {
    switch (eventType.toLowerCase()) {
      case 'click':
        return {
          dot: 'dark:bg-blue-400 bg-blue-500',
          icon: 'dark:text-blue-400 text-blue-600',
          badge: 'dark:bg-blue-500/15 bg-blue-100 dark:text-blue-400 text-blue-700',
          iconBg: 'dark:bg-blue-500/15 bg-blue-100',
        };
      case 'navigation':
        return {
          dot: 'dark:bg-violet-400 bg-violet-500',
          icon: 'dark:text-violet-400 text-violet-600',
          badge: 'dark:bg-violet-500/15 bg-violet-100 dark:text-violet-400 text-violet-700',
          iconBg: 'dark:bg-violet-500/15 bg-violet-100',
        };
      case 'scroll':
      case 'depth':
        return {
          dot: 'dark:bg-orange-400 bg-orange-500',
          icon: 'dark:text-orange-400 text-orange-600',
          badge: 'dark:bg-orange-500/15 bg-orange-100 dark:text-orange-400 text-orange-700',
          iconBg: 'dark:bg-orange-500/15 bg-orange-100',
        };
      case 'download':
      case 'share':
        return {
          dot: 'dark:bg-violet-400 bg-violet-500',
          icon: 'dark:text-violet-400 text-violet-600',
          badge: 'dark:bg-violet-500/15 bg-violet-100 dark:text-violet-400 text-violet-700',
          iconBg: 'dark:bg-violet-500/15 bg-violet-100',
        };
      default:
        return {
          dot: 'dark:bg-neutral-400 bg-neutral-500',
          icon: 'dark:text-neutral-400 text-neutral-500',
          badge: 'dark:bg-neutral-500/15 bg-neutral-200 dark:text-neutral-400 text-neutral-600',
          iconBg: 'dark:bg-neutral-500/15 bg-neutral-200',
        };
    }
  };

  const sessionDuration = sessionData.duration ||
    (sessionData.endTime
      ? (new Date(sessionData.endTime).getTime() - new Date(sessionData.startTime).getTime()) / 1000
      : 0);

  const timelineEvents = [
    ...sessionData.pageViews.map(pv => ({ type: 'pageview' as const, timestamp: pv.timestamp, data: pv })),
    ...sessionData.events.map(ev => ({ type: 'event' as const, timestamp: ev.timestamp, data: ev }))
  ].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  const topPages = Object.entries(
    sessionData.pageViews.reduce((acc, pv) => {
      acc[pv.path] = (acc[pv.path] || 0) + 1;
      return acc;
    }, {} as Record<string, number>)
  ).sort((a, b) => b[1] - a[1]).slice(0, 5);

  const tabs: { key: TabKey; label: string; count: number }[] = [
    { key: 'timeline', label: 'Zaman Cizelgesi', count: timelineEvents.length },
    { key: 'pages', label: 'Sayfalar', count: sessionData.pageViews.length },
    { key: 'events', label: 'Etkinlikler', count: sessionData.events.length },
  ];

  return (
    <div className="space-y-2.5">
      {/* Top bar */}
      <div className="flex items-center justify-between">
        <Link href="/admin/analytics/sessions">
          <Button
            variant="default"
            size="sm"
            className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 dark:text-white dark:hover:bg-white/10 hover:bg-black/10 transition-all rounded-xl hover:scale-105 active:scale-95 active:rounded-3xl gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Oturumlara Don
          </Button>
        </Link>
        <span className="dark:text-neutral-500 text-neutral-400 text-sm font-mono">
          {sessionData.sessionId.slice(0, 12)}
        </span>
      </div>

      {/* User + Stats + Device — all in one card */}
      <div className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl p-4">
        {/* Row 1: User + stats */}
        <div className="flex items-center gap-3 max-md:flex-col max-md:items-start">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="w-9 h-9 rounded-xl dark:bg-white/10 bg-black/10 flex items-center justify-center flex-shrink-0 overflow-hidden">
              {sessionData.user?.image ? (
                <img
                  src={sessionData.user.image}
                  alt={sessionData.user.name || ''}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-4 h-4 dark:text-neutral-400 text-neutral-500" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-semibold dark:text-white text-base truncate">
                  {sessionData.user?.name || 'Anonim Kullanici'}
                </span>
                {sessionData.user ? (
                  <Badge className="dark:bg-emerald-500/20 bg-emerald-100 dark:text-emerald-400 text-emerald-700 text-xs border-0 px-1.5 py-0">
                    Kayıtlı
                  </Badge>
                ) : (
                  <Badge className="dark:bg-neutral-500/20 bg-neutral-200 dark:text-neutral-400 text-neutral-600 text-xs border-0 px-1.5 py-0">
                    Anonim
                  </Badge>
                )}
              </div>
              <div className="dark:text-neutral-400 text-neutral-500 text-sm truncate">
                {sessionData.user?.email || `IP: ${sessionData.ip}`}
              </div>
            </div>
          </div>

          {/* Stats inline */}
          <div className="flex items-center gap-4 flex-shrink-0 max-md:ml-12">
            <div className="text-center">
              <div className="text-lg font-semibold dark:text-white leading-tight">{formatDuration(sessionDuration)}</div>
              <div className="dark:text-neutral-500 text-neutral-400 text-xs">Sure</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-semibold dark:text-white leading-tight">{sessionData.pageViews.length}</div>
              <div className="dark:text-neutral-500 text-neutral-400 text-xs">Sayfa</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-semibold dark:text-white leading-tight">{sessionData.events.length}</div>
              <div className="dark:text-neutral-500 text-neutral-400 text-xs">Etkilesim</div>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="dark:bg-white/5 bg-black/5 h-px my-3" />

        {/* Row 2: Device + time info inline */}
        <div className="flex items-center gap-x-5 gap-y-1.5 flex-wrap text-sm">
          <span className="flex items-center gap-1.5 dark:text-neutral-400 text-neutral-500">
            {getDeviceIcon(sessionData.deviceType)}
            <span className="dark:text-neutral-300 text-neutral-600">{sessionData.deviceType}</span>
          </span>
          <span className="flex items-center gap-1.5 dark:text-neutral-400 text-neutral-500">
            <Globe className="w-3 h-3" />
            <span className="dark:text-neutral-300 text-neutral-600">{sessionData.browser}</span>
          </span>
          <span className="flex items-center gap-1.5 dark:text-neutral-400 text-neutral-500">
            <Monitor className="w-3 h-3" />
            <span className="dark:text-neutral-300 text-neutral-600">{sessionData.os}</span>
          </span>
          {(sessionData.country || sessionData.city) && (
            <span className="flex items-center gap-1.5 dark:text-neutral-400 text-neutral-500">
              <MapPin className="w-3 h-3" />
              <span className="dark:text-neutral-300 text-neutral-600">
                {sessionData.city ? `${sessionData.city}, ${sessionData.country}` : sessionData.country}
              </span>
            </span>
          )}
          <span className="flex items-center gap-1.5 dark:text-neutral-400 text-neutral-500 ml-auto max-md:ml-0">
            <Clock className="w-3 h-3" />
            <span className="dark:text-neutral-300 text-neutral-600">{formatTime(sessionData.startTime)}</span>
            {sessionData.endTime && (
              <>
                <span className="dark:text-neutral-600 text-neutral-300">—</span>
                <span className="dark:text-neutral-300 text-neutral-600">{formatTime(sessionData.endTime)}</span>
              </>
            )}
          </span>
        </div>
      </div>

      {/* Top pages — compact inline */}
      {topPages.length > 0 && (
        <div className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-2xl px-4 py-3">
          <div className="flex items-center gap-3 mb-2">
            <span className="dark:text-neutral-400 text-neutral-500 text-sm font-medium">En cok ziyaret edilen</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {topPages.map(([path, count]) => (
              <span key={path} className="inline-flex items-center gap-1.5 dark:bg-white/5 bg-black/5 rounded-lg px-2.5 py-1 text-sm">
                <span className="dark:text-neutral-300 text-neutral-600 font-mono truncate max-w-[200px]">{path}</span>
                <span className="dark:text-neutral-500 text-neutral-400">{count}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl overflow-hidden">
        {/* Tab headers */}
        <div className="flex gap-1 p-2">
          {tabs.map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex-1 py-2 px-3 text-sm font-medium rounded-xl transition-all ${
                activeTab === tab.key
                  ? 'dark:bg-white/5 bg-black/5 dark:text-white text-black'
                  : 'dark:text-neutral-500 text-neutral-400 dark:hover:text-neutral-300 hover:text-neutral-600 dark:hover:bg-white/5 hover:bg-black/5'
              }`}
            >
              {tab.label}
              <span className={`ml-1.5 text-xs ${
                activeTab === tab.key
                  ? 'dark:text-neutral-400 text-neutral-500'
                  : 'dark:text-neutral-600 text-neutral-300'
              }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="px-4 pb-4 max-h-[650px] overflow-y-auto scrollbar-thin scrollbar-thumb-neutral-700 scrollbar-track-transparent">
          {/* Timeline */}
          {activeTab === 'timeline' && (
            <div>
              {timelineEvents.length === 0 ? (
                <div className="text-center py-12 dark:text-neutral-500 text-neutral-400 text-base">
                  Henuz kayit yok
                </div>
              ) : (
                timelineEvents.map((item, index) => {
                  const isPageView = item.type === 'pageview';
                  const eventType = !isPageView ? (item.data as any).eventType : '';
                  const colors = !isPageView ? getEventColor(eventType) : null;
                  const isLast = index === timelineEvents.length - 1;

                  return (
                    <div key={index} className="flex items-stretch gap-3">
                      {/* Time */}
                      <span className="dark:text-neutral-500 text-neutral-400 text-sm font-mono w-16 flex-shrink-0 pt-3 text-right">
                        {formatTimeShort(item.timestamp)}
                      </span>

                      {/* Dot + line */}
                      <div className="flex flex-col items-center flex-shrink-0 w-3">
                        <div className={`w-2.5 h-2.5 rounded-full mt-3.5 flex-shrink-0 ${
                          isPageView
                            ? 'dark:bg-blue-400 bg-blue-500'
                            : colors!.dot
                        }`} />
                        {!isLast && (
                          <div className="w-px flex-1 dark:bg-white/10 bg-black/10 my-1" />
                        )}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0 py-2">
                          {isPageView ? (
                            <>
                              <div className="flex items-center gap-2">
                                <Eye className="w-4 h-4 dark:text-blue-400 text-blue-500 flex-shrink-0" />
                                <span className="dark:text-white text-base font-medium truncate">
                                  {(item.data as any).title || (item.data as any).path}
                                </span>
                              </div>
                              {(item.data as any).title && (
                                <div className="dark:text-neutral-500 text-neutral-400 text-sm font-mono mt-0.5 ml-6 truncate">
                                  {(item.data as any).path}
                                </div>
                              )}
                            </>
                          ) : (
                            <>
                              <div className="flex items-center gap-2">
                                <span className={colors!.icon}>{getEventIcon(eventType)}</span>
                                <span className="dark:text-white text-base font-medium truncate">
                                  {(item.data as any).eventName}
                                </span>
                              </div>
                              <div className="dark:text-neutral-500 text-neutral-400 text-sm mt-0.5 ml-6">
                                {eventType}
                              </div>
                              {(item.data as any).eventData && (
                                <div className="dark:text-neutral-500 text-neutral-400 text-sm font-mono mt-1 ml-6 dark:bg-white/5 bg-black/5 rounded-lg px-2.5 py-1.5 max-w-md">
                                  {JSON.stringify((item.data as any).eventData)}
                                </div>
                              )}
                            </>
                          )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* Pages */}
          {activeTab === 'pages' && (
            <div className="space-y-1">
              {sessionData.pageViews.length === 0 ? (
                <div className="text-center py-12 dark:text-neutral-500 text-neutral-400 text-base">
                  Sayfa goruntulemesi yok
                </div>
              ) : (
                sessionData.pageViews.map((pv, index) => (
                  <div key={pv.id} className="flex items-center gap-3 py-2.5 px-3 rounded-xl dark:hover:bg-white/5 hover:bg-black/5 transition-colors">
                    <span className="dark:text-neutral-600 text-neutral-300 text-sm font-mono w-5 text-right flex-shrink-0">
                      {index + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="dark:text-white text-base font-medium truncate">
                        {pv.title || pv.path}
                      </div>
                      {pv.title && (
                        <div className="dark:text-neutral-500 text-neutral-400 text-sm font-mono truncate mt-0.5">
                          {pv.path}
                        </div>
                      )}
                    </div>
                    {pv.duration != null && pv.duration > 0 && (
                      <span className="dark:text-neutral-500 text-neutral-400 text-sm flex-shrink-0">
                        {formatDuration(pv.duration)}
                      </span>
                    )}
                    <span className="dark:text-neutral-500 text-neutral-400 text-sm font-mono flex-shrink-0">
                      {formatTimeShort(pv.timestamp)}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Events */}
          {activeTab === 'events' && (
            <div className="space-y-1">
              {sessionData.events.length === 0 ? (
                <div className="text-center py-12 dark:text-neutral-500 text-neutral-400 text-base">
                  Etkinlik kaydi yok
                </div>
              ) : (
                sessionData.events.map((event) => {
                  const colors = getEventColor(event.eventType);
                  return (
                    <div key={event.id} className="flex items-center gap-3 py-2.5 px-3 rounded-xl dark:hover:bg-white/5 hover:bg-black/5 transition-colors">
                      <div className={`w-7 h-7 rounded-lg ${colors.iconBg} flex items-center justify-center flex-shrink-0`}>
                        <span className={colors.icon}>{getEventIcon(event.eventType)}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="dark:text-white text-base font-medium truncate block">{event.eventName}</span>
                        {event.eventData && (
                          <div className="dark:text-neutral-500 text-neutral-400 text-sm font-mono mt-1 dark:bg-white/5 bg-black/5 rounded-lg px-2.5 py-1.5">
                            {JSON.stringify(event.eventData)}
                          </div>
                        )}
                      </div>
                      <Badge className={`${colors.badge} text-xs border-0 px-1.5 py-0 flex-shrink-0`}>
                        {event.eventType}
                      </Badge>
                      <span className="dark:text-neutral-500 text-neutral-400 text-sm font-mono flex-shrink-0">
                        {formatTimeShort(event.timestamp)}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
