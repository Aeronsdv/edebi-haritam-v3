'use client';

import { useState, useEffect } from 'react';
import { UpdateCalendar } from '@/components/updates/UpdateCalendar';
import { UpdateList } from '@/components/updates/UpdateList'
import { Calendar, List, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function GuncellemelerPage() {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<'calendar' | 'list'>('calendar');

  // Sayfa yüklenirken cari ayın filtresini kur
  useEffect(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    // Ay filtresini başlat (opsiyonel - sadece listeyi filtrele)
    // selectedDate null kalabilir, UpdateList bileşeni ay parametresi ile filtrelenir
  }, []);

  return (
    <div className="pb-24">
      {/* Hero Section */}
      <section className="flex flex-col mx-auto justify-between max-w-[98.6rem] min-h-[30vh] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5">
        {/* Header */}
        <div className="text-center mb-12 mt-10">
          <h1 className="text-5xl max-md:text-4xl font-bold dark:text-white text-neutral-900 mb-3">
           Güncellemeler
          </h1>
          <p className="dark:text-neutral-400 text-neutral-500 text-lg max-w-2xl mx-auto">
            yeni özellikleri ve düzeltmeleri buradan takip edebilirsiniz.
          </p>
        </div>

        {/* Mobil görünüm seçici */}
        <div className="lg:hidden mb-6 flex gap-2 justify-center">
          <Button
            variant={mobileView === 'calendar' ? 'default' : 'outline'}
            onClick={() => setMobileView('calendar')}
            className="flex-1 max-w-xs"
          >
            <Calendar className="h-4 w-4 mr-2" />
            Takvim
          </Button>
          <Button
            variant={mobileView === 'list' ? 'default' : 'outline'}
            onClick={() => setMobileView('list')}
            className="flex-1 max-w-xs"
          >
            <List className="h-4 w-4 mr-2" />
            Liste
          </Button>
        </div>

        {/* Desktop: Yan yana layout */}
        <div className="hidden lg:grid lg:grid-cols-12 lg:gap-8">
          {/* Takvim - Sol taraf */}
          <div className="lg:col-span-5 xl:col-span-4">
            <div className="sticky top-4">
              <UpdateCalendar
                onDateSelect={setSelectedDate}
                selectedDate={selectedDate}
              />
            </div>
          </div>

          {/* Liste - Sağ taraf */}
          <div className="lg:col-span-7 xl:col-span-8">
            <div className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl p-6">
              <div className="flex items-center gap-3 mb-6">
                <h2 className="text-2xl font-bold text-neutral-900 dark:text-white">
                  {selectedDate ? (
                    <>
                      {new Date(selectedDate).toLocaleDateString('tr-TR', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric'
                      })}
                    </>
                  ) : (
                    <>
                      {(() => {
                        const now = new Date();
                        const month = now.toLocaleDateString('tr-TR', { month: 'long' });
                        const year = now.getFullYear();
                        return `${month}, ${year}`;
                      })()}
                    </>
                  )}
                </h2>
              </div>
              <UpdateList selectedDate={selectedDate} filterByCurrentMonth={true} />
            </div>
          </div>
        </div>

        {/* Mobile: Tek sütun layout */}
        <div className="lg:hidden">
          {mobileView === 'calendar' ? (
            <UpdateCalendar
              onDateSelect={(date) => {
                setSelectedDate(date);
                if (date) setMobileView('list');
              }}
              selectedDate={selectedDate}
            />
          ) : (
            <div className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <Sparkles className="w-5 h-5 text-blue-500" />
                  <h2 className="text-xl font-bold text-neutral-900 dark:text-white">
                    {selectedDate ? (
                      <>
                        {new Date(selectedDate).toLocaleDateString('tr-TR', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric'
                        })}
                      </>
                    ) : (
                      <>
                        {(() => {
                          const now = new Date();
                          const month = now.toLocaleDateString('tr-TR', { month: 'long' });
                          const year = now.getFullYear();
                          return `${month}, ${year}`;
                        })()}
                      </>
                    )}
                  </h2>
                </div>
                {selectedDate && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSelectedDate(null);
                      setMobileView('calendar');
                    }}
                  >
                    Geri
                  </Button>
                )}
              </div>
              <UpdateList selectedDate={selectedDate} filterByCurrentMonth={true} />
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
