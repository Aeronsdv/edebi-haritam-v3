'use client';

import * as React from 'react';
import { Trophy, MessageSquare, MapPin, BookOpen, ChevronDown, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';


interface UserProfileTabsProps {
  achievementsTab: React.ReactNode;
  postsTab: React.ReactNode;
  routesTab: React.ReactNode;
  collectionsTab: React.ReactNode;
  recommendationsTab?: React.ReactNode;
  literaryIdentityTab?: React.ReactNode;
  postsCount: number;
  routesCount: number;
  collectionsCount: number;
  themeColor?: string | null;
  buttonColor?: string | null;
}

// Helper to check if a color is white or near white (YIQ threshold >= 240)
function isWhiteOrNearWhite(hex: string | null | undefined) {
  if (!hex) return false;
  const cleanHex = hex.trim().toLowerCase();
  if (cleanHex === '#ffffff' || cleanHex === '#fff' || cleanHex === '#f8fafc' || cleanHex === '#f1f5f9' || cleanHex === '#f3f4f6') {
    return true;
  }
  let r = 0, g = 0, b = 0;
  if (cleanHex.length === 4) {
    r = parseInt(cleanHex[1] + cleanHex[1], 16);
    g = parseInt(cleanHex[2] + cleanHex[2], 16);
    b = parseInt(cleanHex[3] + cleanHex[3], 16);
  } else if (cleanHex.length === 7) {
    r = parseInt(cleanHex.slice(1, 3), 16);
    g = parseInt(cleanHex.slice(3, 5), 16);
    b = parseInt(cleanHex.slice(5, 7), 16);
  }
  const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
  return yiq >= 240;
}

// Helper to determine text contrast (black/white) based on background hex color
function getContrastTextColor(hex: string) {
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

// Helper to convert hex color to rgba for glassmorphism
function hexToRgba(hex: string, alpha: number) {
  if (!hex) return '';
  const r = parseInt(hex.slice(1, 3), 16) || 0;
  const g = parseInt(hex.slice(3, 5), 16) || 0;
  const b = parseInt(hex.slice(5, 7), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function UserProfileTabs({
  achievementsTab,
  postsTab,
  routesTab,
  collectionsTab,
  recommendationsTab,
  literaryIdentityTab,
  postsCount,
  routesCount,
  collectionsCount,
  themeColor,
  buttonColor
}: UserProfileTabsProps) {
  const [activeTab, setActiveTab] = React.useState('achievements');
  const [isOpen, setIsOpen] = React.useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);

  const tabs: { id: string; label: string; icon: any; count: number | null }[] = [
    { id: 'achievements', label: 'Başarımlar', icon: Trophy, count: null },
  ];

  if (literaryIdentityTab) {
    const { Sparkles } = require('lucide-react');
    tabs.push({ id: 'literaryIdentity', label: 'Edebi Kimlik', icon: Sparkles, count: null });
  }

  tabs.push(
    { id: 'posts', label: 'Gönderiler', icon: MessageSquare, count: postsCount },
    { id: 'routes', label: 'Rotalar', icon: MapPin, count: routesCount },
    { id: 'collections', label: 'Koleksiyonlar', icon: BookOpen, count: collectionsCount }
  );

  if (recommendationsTab) {
    const { Brain } = require('lucide-react');
    tabs.push({ id: 'recommendations', label: 'AI Önerileri', icon: Brain, count: null });
  }

  const activeTabInfo = tabs.find(t => t.id === activeTab) || tabs[0];
  const ActiveIcon = activeTabInfo.icon;

  // Close dropdown when clicking outside
  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Check URL search parameters to auto-scroll and switch to specific tab (e.g. ?tab=posts)
  React.useEffect(() => {
    let timer: NodeJS.Timeout;
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab');
      if (tabParam) {
        setActiveTab(tabParam);
        timer = setTimeout(() => {
          if (containerRef.current) {
            containerRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 300);
      }
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, []);
  const activeIndicatorColor = buttonColor || '#2563eb';

  const customStyles = {
    ...(themeColor && {
      '--user-theme-bg': isWhiteOrNearWhite(themeColor) ? 'rgba(0, 0, 0, 0.02)' : hexToRgba(themeColor, 0.1),
      '--user-theme-border': isWhiteOrNearWhite(themeColor) ? 'rgba(0, 0, 0, 0.08)' : hexToRgba(themeColor, 0.2),
    }),
    ...(buttonColor && {
      '--sliding-tabs-indicator-color': activeIndicatorColor,
    }),
  } as React.CSSProperties;

  const userAccent = buttonColor || null;

  return (
    <div ref={containerRef} className="scroll-mt-24" style={customStyles}>
      {/* Sekmeler: tüm ekranlarda yatay kaydırılır, üstte sabit kalır */}
      <div className="sticky top-[4.75rem] z-30 mb-8 lg:top-[5rem]">
        <div
          className="no-scrollbar inline-flex max-w-full gap-1 overflow-x-auto rounded-[18px] border border-black/[0.06] bg-white/80 p-1 shadow-[0_8px_30px_rgba(0,0,0,0.05)] backdrop-blur-xl backdrop-saturate-[1.8] dark:border-white/[0.07] dark:bg-neutral-900/75"
          role="tablist"
          // Kullanıcının profilinde seçtiği kart rengi (serbest renk)
          style={themeColor ? { backgroundColor: isWhiteOrNearWhite(themeColor) ? undefined : hexToRgba(themeColor, 0.18), borderColor: 'var(--user-theme-border)' } : undefined}
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex h-10 shrink-0 items-center gap-2 rounded-[14px] px-4 text-[14px] font-medium transition-colors ${active ? 'text-white dark:text-neutral-900' : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'}`}
              >
                {active && (
                  <motion.span
                    layoutId="profile-tab"
                    transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                    className="absolute inset-0 rounded-[14px] bg-neutral-900 dark:bg-white"
                    // Kullanıcının profilinde seçtiği düğme rengi (serbest renk)
                    style={userAccent ? { backgroundColor: userAccent } : undefined}
                  />
                )}
                <span className="relative flex items-center gap-2" style={active && userAccent ? { color: getContrastTextColor(userAccent) } : undefined}>
                  <Icon className="size-4" />
                  {tab.label}
                  {tab.count !== null && <span className={active ? 'opacity-70' : 'text-neutral-400'}>{tab.count}</span>}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}>
          {activeTab === 'achievements' && achievementsTab}
          {activeTab === 'literaryIdentity' && literaryIdentityTab}
          {activeTab === 'posts' && postsTab}
          {activeTab === 'routes' && routesTab}
          {activeTab === 'collections' && collectionsTab}
          {activeTab === 'recommendations' && recommendationsTab}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
