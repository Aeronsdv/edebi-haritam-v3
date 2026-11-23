"use client";

import { islandAlert } from "@/lib/island";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus, X } from "lucide-react";

export default function BadgeManageActions() {
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    color: 'bg-blue-500',
    textColor: 'text-blue-500'
  });

  const colorOptions = [
    { bg: 'bg-blue-500/15', text: 'text-blue-500', name: 'Mavi' },
    { bg: 'bg-green-500/15', text: 'text-green-500', name: 'Yeşil' },
    { bg: 'bg-red-500/15', text: 'text-red-500', name: 'Kırmızı' },
    { bg: 'bg-yellow-500/15', text: 'text-yellow-500', name: 'Sarı' },
    { bg: 'bg-blue-500/15', text: 'text-blue-500', name: 'Mor' },
    { bg: 'bg-pink-500/15', text: 'text-pink-500', name: 'Pembe' },
    { bg: 'bg-blue-500/15', text: 'text-blue-500', name: 'İndigo' },
    { bg: 'bg-gray-500/15', text: 'text-gray-500', name: 'Gri' },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      islandAlert('Badge adı gereklidir');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/admin/badges', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        setShowModal(false);
        setFormData({ name: '', description: '', color: 'bg-blue-500', textColor: 'text-white' });
        window.location.reload();
      } else {
        const data = await response.json();
        islandAlert(data.error || 'Bir hata oluştu');
      }
    } catch (error) {
      console.error('Error:', error);
      islandAlert('Bir hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button
        onClick={() => setShowModal(true)}
        className="bg-blue-600 hover:bg-blue-500"
      >
        <Plus className="w-4 h-4 mr-2" />
        Badge Ekle
      </Button>

      {/* Badge Ekleme Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto" onClick={() => setShowModal(false)}>
          <div className="bg-neutral-800 rounded-2xl p-6 max-w-md w-full mx-auto max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Yeni Badge Ekle</h3>
              <Button
                onClick={() => setShowModal(false)}
                size="sm"
                variant="ghost"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Badge Adı *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-neutral-700 border border-neutral-600 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Örn: Aktif Üye"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Açıklama
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-neutral-700 border border-neutral-600 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Badge açıklaması..."
                  rows={3}
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Renk
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {colorOptions.map((option) => (
                    <button
                      key={option.bg}
                      type="button"
                      onClick={() => setFormData({ 
                        ...formData, 
                        color: option.bg,
                        textColor: option.text 
                      })}
                      className={`${option.bg} ${option.text} p-2 rounded text-xs font-medium border transition-colors ${
                        formData.color === option.bg 
                          ? 'border-white' 
                          : 'border-transparent'
                      }`}
                    >
                      {option.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-neutral-700 p-3 rounded-lg">
                <label className="block text-sm font-medium mb-2">
                  Önizleme
                </label>
                <div className={`${formData.color} ${formData.textColor} px-3 py-1 rounded text-sm w-fit`}>
                  {formData.name || 'Badge Adı'}
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  type="button"
                  onClick={() => setShowModal(false)}
                  variant="outline"
                  className="flex-1 border-neutral-600"
                  disabled={loading}
                >
                  İptal
                </Button>
                <Button
                  type="submit"
                  className="flex-1 bg-blue-600 hover:bg-blue-500"
                  disabled={loading}
                >
                  {loading ? 'Ekleniyor...' : 'Badge Ekle'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
