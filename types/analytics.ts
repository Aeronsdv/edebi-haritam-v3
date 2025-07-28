// Analytics related types

export interface AnalyticsSession {
  id: string;
  sessionId: string;
  userId?: string;
  userAgent?: string;
  deviceType: 'DESKTOP' | 'MOBILE' | 'TABLET' | 'UNKNOWN';
  browser?: string;
  os?: string;
  ip?: string;
  country?: string;
  city?: string;
  startTime: Date;
  endTime?: Date;
  duration?: number;
  pageViewCount: number;
  isActive: boolean;
}

export interface AnalyticsPageView {
  id: string;
  sessionId: string;
  userId?: string;
  path: string;
  title?: string;
  referrer?: string;
  duration?: number;
  timestamp: Date;
  exitPage: boolean;
}

export interface AnalyticsEvent {
  id: string;
  sessionId: string;
  userId?: string;
  eventType: 'PAGE_VIEW' | 'CLICK' | 'FORM_SUBMIT' | 'SCROLL' | 'DOWNLOAD' | 'SEARCH' | 'LOGIN' | 'LOGOUT' | 'NAVIGATION' | 'CONVERSION';
  eventName: string;
  path: string;
  element?: string;
  elementText?: string;
  data?: any;
  timestamp: Date;
}

export interface AnalyticsMetric {
  id: string;
  date: Date;
  totalPageViews: number;
  uniqueVisitors: number;
  totalSessions: number;
  avgSessionDuration: number;
  bounceRate: number;
  newUsers: number;
  returningUsers: number;
  topPages?: { path: string; views: number }[];
  topEvents?: { type: string; name: string; count: number }[];
  deviceStats?: Record<string, number>;
  browserStats?: Record<string, number>;
  countryStats?: Record<string, number>;
}

export interface AnalyticsDashboardData {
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

export interface AnalyticsTrackingData {
  sessionId: string;
  userId?: string;
  path: string;
  title?: string;
  userAgent?: string;
  deviceType?: string;
  browser?: string;
  os?: string;
  ip?: string;
  referrer?: string;
  timestamp: string;
}

export interface AnalyticsEventData {
  sessionId: string;
  userId?: string;
  eventType: string;
  eventName: string;
  path: string;
  element?: string;
  elementText?: string;
  additionalData?: any;
}
