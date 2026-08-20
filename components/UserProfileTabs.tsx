'use client';

import * as React from 'react';
import { Trophy, MessageSquare, MapPin, BookOpen, ChevronDown, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { SlidingTabs, SlidingTabsList, SlidingTabsTrigger } from '@/components/ui/sliding-tabs';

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

  const gridColsClass =
    tabs.length === 6 ? 'grid-cols-6' :
    tabs.length === 5 ? 'grid-cols-5' :
    'grid-cols-4';

  return (
    <div ref={containerRef} className="space-y-8" style={customStyles}>
      {/* MOBILE VIEW: Dropdown Selector */}
      <div className="md:hidden relative" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="w-full flex items-center justify-between px-5 py-4 rounded-3xl dark:bg-white/5 bg-white border-2 dark:border-white/5 border-neutral-200/80 shadow-sm backdrop-blur-md transition-all active:scale-[0.98] text-neutral-800 dark:text-white font-semibold text-base hover:bg-neutral-50 dark:hover:bg-white/10"
          style={themeColor ? { backgroundColor: 'var(--user-theme-bg)', borderColor: 'var(--user-theme-border)' } : undefined}
        >
          <div className="flex items-center gap-3">
            <ActiveIcon 
              className="w-5 h-5" 
              style={{ color: isWhiteOrNearWhite(activeIndicatorColor) ? undefined : activeIndicatorColor }}
            />
            <span>
              {activeTabInfo.label}
              {activeTabInfo.count !== null && ` (${activeTabInfo.count})`}
            </span>
          </div>
          <ChevronDown className={`w-5 h-5 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
        </button>

        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="absolute z-50 w-full mt-2 rounded-3xl dark:bg-neutral-950 bg-white border-2 dark:border-neutral-800 border-neutral-200 shadow-2xl overflow-hidden backdrop-blur-lg"
            >
              <ul className="p-3 space-y-1">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const isSelected = tab.id === activeTab;
                  return (
                    <li key={tab.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab(tab.id);
                          setIsOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-4 py-3.5 rounded-xl text-sm font-medium transition-all ${
                          isSelected
                            ? 'text-white'
                            : 'dark:text-neutral-300 text-neutral-600 hover:bg-black/5 dark:hover:bg-white/5'
                        }`}
                        style={isSelected ? {
                          backgroundColor: activeIndicatorColor,
                          color: getContrastTextColor(activeIndicatorColor)
                        } : undefined}
                      >
                        <div className="flex items-center gap-3">
                          <Icon 
                            className="w-4 h-4" 
                            style={isSelected ? {
                              color: getContrastTextColor(activeIndicatorColor)
                            } : (isWhiteOrNearWhite(activeIndicatorColor) ? undefined : {
                              color: activeIndicatorColor
                            })}
                          />
                          <span>
                            {tab.label}
                            {tab.count !== null && ` (${tab.count})`}
                          </span>
                        </div>
                        {isSelected && (
                          <Check 
                            className="w-4 h-4" 
                            style={{ color: getContrastTextColor(activeIndicatorColor) }}
                          />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* DESKTOP VIEW: Sliding Tabs */}
      <div className="hidden md:block">
        <SlidingTabs defaultValue={activeTab} className="space-y-8" onValueChange={setActiveTab}>
          <SlidingTabsList
            className={`grid w-full ${gridColsClass} dark:bg-white/5 bg-white backdrop-blur-sm border-2 dark:border-white/5 border-neutral-200/80 rounded-3xl p-2 gap-2 overflow-hidden shadow-sm`}
            style={themeColor ? { backgroundColor: 'var(--user-theme-bg)', borderColor: 'var(--user-theme-border)' } : undefined}
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <SlidingTabsTrigger
                  key={tab.id}
                  value={tab.id}
                  className="dark:text-neutral-300 text-neutral-600 transition-all duration-300 ease-out rounded-xl font-medium dark:hover:text-white hover:text-neutral-900 dark:hover:bg-white/5 hover:bg-black/5"
                  onClick={() => setActiveTab(tab.id)}
                  style={activeTab === tab.id ? {
                    color: getContrastTextColor(activeIndicatorColor)
                  } : undefined}
                >
                  <Icon className="w-4 h-4 mr-2 transition-transform duration-300 data-[state=active]:scale-110" />
                  <span className="transition-all duration-300">
                    {tab.label}
                    {tab.count !== null && ` (${tab.count})`}
                  </span>
                </SlidingTabsTrigger>
              );
            })}
          </SlidingTabsList>
        </SlidingTabs>
      </div>

      {/* Active Tab Content */}
      <div className="mt-6">
        {activeTab === 'achievements' && achievementsTab}
        {activeTab === 'literaryIdentity' && literaryIdentityTab}
        {activeTab === 'posts' && postsTab}
        {activeTab === 'routes' && routesTab}
        {activeTab === 'collections' && collectionsTab}
        {activeTab === 'recommendations' && recommendationsTab}
      </div>
    </div>
  );
}
