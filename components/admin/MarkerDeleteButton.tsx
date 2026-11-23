"use client";

import { islandAlert } from "@/lib/island";
import { useState } from "react";
import { Trash2 } from "lucide-react";

interface MarkerDeleteButtonProps {
  markerId: string;
  markerTitle: string;
  onDelete: (id: string) => void;
}

export default function MarkerDeleteButton({ 
  markerId, 
  markerTitle, 
  onDelete 
}: MarkerDeleteButtonProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const response = await fetch(`/api/admin/markers/${markerId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Marker silinirken hata oluştu');
      }

      onDelete(markerId);
      setShowConfirm(false);
    } catch (error) {
      console.error('Silme hatası:', error);
      islandAlert('Marker silinirken bir hata oluştu.');
    } finally {
      setIsDeleting(false);
    }
  };

  if (showConfirm) {
    return (
      <div className="flex items-center gap-2">
        <span className="text-sm text-yellow-400">Emin misiniz?</span>
        <button
          onClick={handleDelete}
          disabled={isDeleting}
          className="px-3 py-1 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 disabled:opacity-50"
        >
          {isDeleting ? 'Siliniyor...' : 'Evet'}
        </button>
        <button
          onClick={() => setShowConfirm(false)}
          className="px-3 py-1 bg-gray-600 text-white text-sm rounded-lg hover:bg-gray-700"
        >
          İptal
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={() => setShowConfirm(true)}
      className="p-2 text-red-500 hover:text-red-700 hover:bg-red-500/10 rounded-lg transition-all"
      title={`${markerTitle} marker'ını sil`}
    >
      <Trash2 size={16} />
    </button>
  );
}
