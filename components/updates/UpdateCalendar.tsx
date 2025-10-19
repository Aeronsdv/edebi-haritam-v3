'use client';

import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface CalendarData {
  calendar: Record<string, any[]>;
  summary: Record<string, number>;
  stats: {
    totalUpdates: number;
    daysWithUpdates: number;
    categories: Record<string, number>;
    pinnedCount: number;
  };
}

interface UpdateCalendarProps {
  onDateSelect: (date: string | null) => void;
  selectedDate: string | null;
}

export function UpdateCalendar({ onDateSelect, selectedDate }: UpdateCalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [calendarData, setCalendarData] = useState<CalendarData | null>(null);
  const [loading, setLoading] = useState(false);

  const monthNames = [
    'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
    'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'
  ];

  const dayNames = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

  useEffect(() => {
    fetchCalendarData();
  }, [currentDate]);

  const fetchCalendarData = async () => {
    setLoading(true);
    try {
      const year = currentDate.getFullYear();
      const month = String(currentDate.getMonth() + 1).padStart(2, '0');
      const response = await fetch(`/api/updates/calendar?month=${year}-${month}`);
      const data = await response.json();
      setCalendarData(data);
    } catch (error) {
      console.error('Takvim verileri yüklenirken hata:', error);
    } finally {
      setLoading(false);
    }
  };

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    
    // Pazartesi'yi hafta başı olarak ayarla (0 = Pazar, 1 = Pazartesi)
    let startDayOfWeek = firstDay.getDay();
    startDayOfWeek = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1;
    
    const daysInMonth = lastDay.getDate();
    
    const days: (Date | null)[] = [];
    
    // Önceki ayın günlerini ekle
    for (let i = 0; i < startDayOfWeek; i++) {
      days.push(null);
    }
    
    // Bu ayın günlerini ekle
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(new Date(year, month, i));
    }
    
    return days;
  };

  const formatDate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const previousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
  };

  const goToToday = () => {
    setCurrentDate(new Date());
    onDateSelect(null);
  };

  const handleDayClick = (date: Date | null) => {
    if (!date) return;
    const dateStr = formatDate(date);
    const updateCount = calendarData?.summary[dateStr] || 0;
    if (updateCount > 0) {
      onDateSelect(selectedDate === dateStr ? null : dateStr);
    }
  };

  const isToday = (date: Date | null) => {
    if (!date) return false;
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  const isSelected = (date: Date | null) => {
    if (!date || !selectedDate) return false;
    return formatDate(date) === selectedDate;
  };

  const days = getDaysInMonth(currentDate);

  return (
    <div className="bg-black/5 dark:bg-white/5 rounded-3xl border-2 dark:border-white/5 border-black/5 shadow-lg p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">
          {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
        </h2>
        <div className="flex items-center gap-2">
          <Button
            variant="default"
            size="sm"
            onClick={goToToday}
            className="text-xs"
          >
            Bugün
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={previousMonth}
            disabled={loading}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={nextMonth}
            disabled={loading}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* İstatistikler */}
      {calendarData && (
        <div className="grid grid-cols-2 gap-4 mb-6 p-4 bg-black/5 dark:bg-white/5 rounded-xl">
          <div>
            <div className="text-sm text-neutral-500 dark:text-neutral-400">
              Toplam Güncelleme
            </div>
            <div className="text-2xl font-bold text-blue-500 dark:text-blue-400">
              {calendarData.stats.totalUpdates}
            </div>
          </div>
          <div>
            <div className="text-sm text-neutral-500 dark:text-neutral-400">
              Aktif Günler
            </div>
            <div className="text-2xl font-bold text-blue-500 dark:text-blue-400">
              {calendarData.stats.daysWithUpdates}
            </div>
          </div>
        </div>
      )}

      {/* Gün isimleri */}
      <div className="grid grid-cols-7 gap-2 mb-2">
        {dayNames.map((day) => (
          <div
            key={day}
            className="text-center text-sm font-semibold text-neutral-500 dark:text-neutral-400 py-2"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Günler */}
      <div className="grid grid-cols-7 gap-2">
        {days.map((date, index) => {
          const dateStr = date ? formatDate(date) : '';
          const updateCount = calendarData?.summary[dateStr] || 0;
          const hasUpdates = updateCount > 0;

          return (
            <button
              key={index}
              onClick={() => handleDayClick(date)}
              disabled={!date || !hasUpdates}
              className={cn(
                'aspect-square rounded-lg text-sm font-medium transition-all relative',
                'dark:hover:bg-white/10 hover:bg-black/10', 
                {
                  'text-neutral-500 dark:text-neutral-400 cursor-not-allowed': !date,
                  'bg-black/5 dark:bg-white/5 text-neutral-900 dark:text-white': date && !hasUpdates,
                  'dark:bg-blue-900/30 dark:hover:bg-blue-900/40 bg-blue-100 hover:bg-blue-200 dark:text-blue-300 text-blue-700 cursor-pointer': date && hasUpdates,
                  'ring-2 ring-blue-500': isSelected(date),
                  'dark:!bg-orange-900/30 dark:hover:!bg-orange-900/40 !bg-orange-100 hover:!bg-orange-200 dark:!text-orange-300 !text-orange-700': isToday(date),
                }
              )}
            >
              {date && (
                <>
                  <span className="block">{date.getDate()}</span>
                  {hasUpdates && (
                    <div className="absolute bottom-1 left-1/2 -translate-x-1/2 flex gap-0.5">
                      {Array.from({ length: Math.min(updateCount, 3) }).map((_, i) => (
                        <div
                          key={i}
                          className={cn('w-1 h-1 rounded-full', isToday(date) ? 'bg-orange-500' : 'bg-blue-500')}
                        />
                      ))}
                    </div>
                  )}
                </>
              )}
            </button>
          );
        })}
      </div>

      {/* Loading overlay */}
      {loading && (
        <div className="absolute inset-0 bg-black/5 dark:bg-white/5 rounded-3xl flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      )}
    </div>
  );
}
