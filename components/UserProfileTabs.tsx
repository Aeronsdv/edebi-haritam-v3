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
  postsCount: number;
  routesCount: number;
  collectionsCount: number;
  themeColor?: string | null;
  buttonColor?: string | null;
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

  const tabs = [
    { id: 'achievements', label: 'Başarımlar', icon: Trophy, count: null },
    { id: 'posts', label: 'Gönderiler', icon: MessageSquare, count: postsCount },
    { id: 'routes', label: 'Rotalar', icon: MapPin, count: routesCount },
    { id: 'collections', label: 'Koleksiyonlar', icon: BookOpen, count: collectionsCount },
  ];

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
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab');
      if (tabParam) {
        setActiveTab(tabParam);
        setTimeout(() => {
          if (containerRef.current) {
            containerRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 300);
      }
    }
  }, []);

  const customStyles = {
    ...(themeColor && {
      '--user-theme-bg': hexToRgba(themeColor, 0.1),
      '--user-theme-border': hexToRgba(themeColor, 0.2),
    }),
    ...(buttonColor && {
      '--sliding-tabs-indicator-color': buttonColor,
    }),
  } as React.CSSProperties;

  return (
    <div ref={containerRef} className="space-y-8" style={customStyles}>
      {/* MOBILE VIEW: Dropdown Selector */}
      <div className="md:hidden relative" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="w-full flex items-center justify-between px-5 py-4 rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-md transition-all active:scale-[0.98] text-neutral-800 dark:text-white font-semibold text-base"
          style={themeColor ? { backgroundColor: 'var(--user-theme-bg)', borderColor: 'var(--user-theme-border)' } : undefined}
        >
          <div className="flex items-center gap-3">
            <ActiveIcon 
              className="w-5 h-5" 
              style={buttonColor ? { color: buttonColor } : { color: '#3b82f6' }}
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
                          backgroundColor: buttonColor || '#2563eb',
                          color: getContrastTextColor(buttonColor || '#2563eb')
                        } : undefined}
                      >
                        <div className="flex items-center gap-3">
                          <Icon 
                            className="w-4 h-4" 
                            style={isSelected ? {
                              color: getContrastTextColor(buttonColor || '#2563eb')
                            } : {
                              color: buttonColor || '#9ca3af'
                            }}
                          />
                          <span>
                            {tab.label}
                            {tab.count !== null && ` (${tab.count})`}
                          </span>
                        </div>
                        {isSelected && (
                          <Check 
                            className="w-4 h-4" 
                            style={{ color: getContrastTextColor(buttonColor || '#2563eb') }}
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
            className="grid w-full grid-cols-4 dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-2 gap-2 overflow-hidden"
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
                    color: getContrastTextColor(buttonColor || '#3b82f6')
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
        {activeTab === 'posts' && postsTab}
        {activeTab === 'routes' && routesTab}
        {activeTab === 'collections' && collectionsTab}
      </div>
    </div>
  );
}
