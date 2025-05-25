"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, useCallback } from "react";
import { Book } from "@prisma/client";
import { Button } from "@/components/ui/button";
import Image from "next/image";

export default function KitapDuzenle() {
  const router = useRouter();
  const params = useParams();
  const bookId = params.id as string; // ID'yi string olarak belirtiyoruz
  const [book, setBook] = useState<Book | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');  const [formData, setFormData] = useState({
    name: "",
    image: "",
    content: "",
    content_info: "",
    content_summary: "",
    content_section: "",
    content_critism: "",
    content_edb: "",
    book_type: "",
    book_date: "",
    isPublished: false,
  });

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      // Geçici URL oluştur ve formData'ya ekle
      const imageUrl = URL.createObjectURL(file);
      setFormData(prev => ({ ...prev, image: imageUrl }));
    }
  };
  const uploadImage = useCallback(async () => {
    if (!imageFile) return;

    setUploadStatus('uploading');
    const formData = new FormData();
    formData.append('image', imageFile);
    formData.append('entityId', bookId);
    formData.append('entityType', 'book');
    formData.append('purpose', 'cover');

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Yükleme başarısız');
      }

      const data = await response.json();
      if (data.success) {
        setFormData(prev => ({ ...prev, image: data.url }));
        setUploadStatus('success');
      } else {
        throw new Error(data.error);
      }
    } catch (error) {
      console.error('Resim yükleme hatası:', error);
      setUploadStatus('error');
    }
  }, [imageFile, bookId]);

  useEffect(() => {
    if (imageFile) {
      uploadImage();
    }
  }, [imageFile, uploadImage]);

  useEffect(() => {
    const fetchBook = async () => {
      const response = await fetch(`/api/book/${params.id}`);
      const data = await response.json();
      setBook(data);      setFormData({
        name: data.name || "",
        image: data.image || "",
        content: data.content || "",
        content_info: data.content_info || "",
        content_summary: data.content_summary || "",
        content_section: data.content_section || "",
        content_critism: data.content_critism || "",
        content_edb: data.content_edb || "",
        book_type: data.book_type || "",
        book_date: data.book_date || "",
        userNotes: "",
        isPublished: data.isPublished || false,
      });
    };
    fetchBook();
  }, [params.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {      
        const response = await fetch(`/api/admin/book/${params.id}/edit`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        router.push("/admin/manage/books");
        router.refresh();
      }
    } catch (error) {
      console.error("Düzenleme hatası:", error);
    }
  };

  if (!book) return <div>Yükleniyor...</div>;

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-4xl font-semibold mb-8 text-center">
        {formData.name ? `${formData.name} Düzenleniyor` : 'Kitap Düzenleniyor'}
      </h1>
      <form onSubmit={handleSubmit}>
        <div className="flex flex-col lg:flex-row gap-8">
          <div className="md:w-1/3 sticky top-8 self-start hidden lg:block">
            <div className='bg-neutral-900 rounded-3xl'>
              <div className="relative h-[500px] w-full mb-4">
                {formData.image ? (
                  <>
                    <Image
                      src={formData.image}
                      alt={formData.name}
                      className="rounded-3xl rounded-b-none object-top object-cover h-full w-full"
                      width={500}
                      height={500}
                    />
                    <div className="absolute inset-0 bg-black/50 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center rounded-3xl rounded-b-none">
                      <label className="cursor-pointer bg-neutral-900/80 hover:bg-neutral-900 px-4 py-2 rounded-xl text-sm">
                        Resmi Değiştir
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageChange}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </>
                ) : (
                  <label className="h-full w-full bg-white/5 flex items-center justify-center rounded-3xl rounded-b-none cursor-pointer hover:bg-white/10 transition-colors">
                    <div className="text-center">
                      <div className="mb-2">Görsel Yükle</div>
                      <div className="text-sm text-neutral-400">JPG, PNG veya GIF (max 5MB)</div>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="hidden"
                    />
                  </label>
                )}
                {uploadStatus === 'uploading' && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-3xl rounded-b-none">
                    <div className="text-center">Yükleniyor...</div>
                  </div>
                )}
              </div>
            </div>
            
            <div className="mb-6 mt-6">
              <div className="bg-neutral-900 rounded-3xl p-4">
                <h2 className="text-xl font-semibold mb-4">Kitap Bilgileri</h2>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-neutral-400">Tür:</span>
                    <input
                      type="text"
                      value={formData.book_type}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({...formData, book_type: e.target.value})}
                      className="w-1/2 p-2 bg-neutral-800 rounded text-right border-none"
                      placeholder="Kitap Türü"
                    />
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-neutral-400">Yayın Tarihi:</span>
                    <input
                      type="text"
                      value={formData.book_date}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({...formData, book_date: e.target.value})}
                      className="w-1/2 p-2 bg-neutral-800 rounded text-right border-none"
                      placeholder="Yayın Tarihi"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* MOBİL VERSİYON HEADER */}
          <div className="lg:hidden max-lg:mt-20">
            <div className="relative h-[500px] w-full">
              {formData.image ? (
                <Image
                  src={formData.image}
                  alt={formData.name}
                  className="object-cover object-top rounded-3xl rounded-b-none h-full w-full"
                  width={500}
                  height={500}
                />
              ) : (
                <div className="h-full w-full bg-white/5 flex items-center justify-center rounded-3xl rounded-b-none">
                  Görsel Yok
                </div>
              )}
            </div>
            <div className="flex justify-between items-center bg-neutral-900 rounded-3xl rounded-t-none p-3">
              <input
                type="text"
                value={formData.name}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({...formData, name: e.target.value})}
                className="text-2xl w-full font-bold text-center bg-transparent border-none"
                placeholder="Kitap Adı"
              />
            </div>
          </div>

          {/* Sağ Panel - Form İçeriği */}
          <div className="lg:w-2/3">            <div className='flex justify-between items-center mb-6 bg-neutral-900 rounded-3xl p-3'>
              <div className="flex items-center gap-4">
                <Button type="submit" className="hover:bg-white/5 px-4 py-3 rounded-xl text-lg font-semibold">
                  Değişiklikleri Kaydet
                </Button>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isPublished}
                    onChange={(e) => setFormData({...formData, isPublished: e.target.checked})}
                    className="w-5 h-5 rounded-lg accent-green-500"
                  />
                  <span>Yayında</span>
                </label>
              </div>
              <Button type="button" variant="outline" onClick={() => router.back()} className="hover:bg-white/5 px-4 py-3 rounded-xl text-lg font-semibold">
                İptal
              </Button>
            </div>

            {/* Mobil kitap bilgileri */}
            <div className="lg:hidden mb-6">
              <div className="bg-neutral-900 rounded-3xl p-4">
                <h2 className="text-xl font-semibold mb-4">Kitap Bilgileri</h2>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-neutral-400">Tür:</span>
                    <input
                      type="text"
                      value={formData.book_type}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({...formData, book_type: e.target.value})}
                      className="w-1/2 p-2 bg-neutral-800 rounded text-right border-none"
                      placeholder="Kitap Türü"
                    />
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-neutral-400">Yayın Tarihi:</span>
                    <input
                      type="text"
                      value={formData.book_date}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({...formData, book_date: e.target.value})}
                      className="w-1/2 p-2 bg-neutral-800 rounded text-right border-none"
                      placeholder="Yayın Tarihi"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-8">
              <div className="bg-neutral-900 rounded-3xl p-6">
                <h2 className="text-2xl font-bold mb-4">İçerik</h2>
                <textarea
                  value={formData.content}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setFormData({...formData, content: e.target.value})}
                  className="w-full p-4 bg-neutral-800 rounded-xl border-none min-h-[200px] text-neutral-200"
                  placeholder="İçerik..."
                />
              </div>

              <div className="bg-neutral-900 rounded-3xl p-6">
                <h2 className="text-2xl font-bold mb-4">Kitap Hakkında</h2>
                <textarea
                  value={formData.content_info}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setFormData({...formData, content_info: e.target.value})}
                  className="w-full p-4 bg-neutral-800 rounded-xl border-none min-h-[200px] text-neutral-200"
                  placeholder="Kitap hakkında bilgi..."
                />
              </div>

              <div className="bg-neutral-900 rounded-3xl p-6">
                <h2 className="text-2xl font-bold mb-4">Özet</h2>
                <textarea
                  value={formData.content_summary}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setFormData({...formData, content_summary: e.target.value})}
                  className="w-full p-4 bg-neutral-800 rounded-xl border-none min-h-[200px] text-neutral-200"
                  placeholder="Kitabın özeti..."
                />
              </div>

              <div className="bg-neutral-900 rounded-3xl p-6">
                <h2 className="text-2xl font-bold mb-4">Bölümler</h2>
                <textarea
                  value={formData.content_section}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setFormData({...formData, content_section: e.target.value})}
                  className="w-full p-4 bg-neutral-800 rounded-xl border-none min-h-[200px] text-neutral-200"
                  placeholder="Kitabın bölümleri..."
                />
              </div>

              <div className="bg-neutral-900 rounded-3xl p-6">
                <h2 className="text-2xl font-bold mb-4">Eleştiriler</h2>
                <textarea
                  value={formData.content_critism}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setFormData({...formData, content_critism: e.target.value})}
                  className="w-full p-4 bg-neutral-800 rounded-xl border-none min-h-[200px] text-neutral-200"
                  placeholder="Kitap eleştirileri..."
                />
              </div>

              <div className="bg-neutral-900 rounded-3xl p-6">
                <h2 className="text-2xl font-bold mb-4">Edebi Değeri</h2>
                <textarea
                  value={formData.content_edb}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setFormData({...formData, content_edb: e.target.value})}
                  className="w-full p-4 bg-neutral-800 rounded-xl border-none min-h-[200px] text-neutral-200"
                  placeholder="Kitabın edebi değeri..."
                />
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
