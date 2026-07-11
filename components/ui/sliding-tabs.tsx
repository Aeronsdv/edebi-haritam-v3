'use client';

import { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface SlidingTabsProps {
  defaultValue: string;
  children: React.ReactNode;
  className?: string;
  onValueChange?: (value: string) => void;
}

interface SlidingTabsListProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

interface SlidingTabsTriggerProps {
  value: string;
  children: React.ReactNode;
  className?: string;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  style?: React.CSSProperties;
}

export function SlidingTabs({ defaultValue, children, className, onValueChange }: SlidingTabsProps) {
  const [activeTab, setActiveTab] = useState(defaultValue);

  const handleValueChange = (val: string) => {
    setActiveTab(val);
    if (onValueChange) {
      onValueChange(val);
    }
  };

  return (
    <Tabs defaultValue={defaultValue} className={className} onValueChange={handleValueChange}>
      {children}
    </Tabs>
  );
}

export function SlidingTabsList({ children, className, style }: SlidingTabsListProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [indicatorStyle, setIndicatorStyle] = useState({});

  useEffect(() => {
    const activeButton = document.querySelector('[data-state="active"]') as HTMLElement;
    if (activeButton) {
      const parent = activeButton.parentElement;
      if (parent) {
        const buttons = Array.from(parent.children);
        const index = buttons.indexOf(activeButton);
        const width = activeButton.offsetWidth;
        const left = activeButton.offsetLeft;
        
        setIndicatorStyle({
          transform: `translateX(${left}px)`,
          width: `${width}px`,
        });
        setActiveIndex(index);
      }
    }
  }, []);

  return (
    <TabsList className={`relative ${className || ''}`} style={style}>
      {/* Sliding background indicator */}
      <div 
        className="absolute inset-y-2 rounded-xl shadow-lg transition-all duration-500 ease-out z-0"
        style={{
          ...indicatorStyle,
          backgroundColor: 'var(--sliding-tabs-indicator-color, #3b82f6)',
        }}
      />
      {children}
    </TabsList>
  );
}

export function SlidingTabsTrigger({ value, children, className, onClick, style }: SlidingTabsTriggerProps) {
  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (onClick) {
      onClick(e);
    }
    setTimeout(() => {
      const activeButton = document.querySelector('[data-state="active"]') as HTMLElement;
      if (activeButton) {
        const parent = activeButton.parentElement;
        if (parent) {
          const left = activeButton.offsetLeft;
          const width = activeButton.offsetWidth;
          const indicator = parent.querySelector('.absolute') as HTMLElement;
          if (indicator) {
            indicator.style.transform = `translateX(${left}px)`;
            indicator.style.width = `${width}px`;
          }
        }
      }
    }, 0);
  };

  return (
    <TabsTrigger 
      value={value} 
      className={`relative z-10 data-[state=active]:!bg-transparent ${className || ''}`}
      onClick={handleClick}
      style={style}
    >
      {children}
    </TabsTrigger>
  );
}

export { TabsContent as SlidingTabsContent };
