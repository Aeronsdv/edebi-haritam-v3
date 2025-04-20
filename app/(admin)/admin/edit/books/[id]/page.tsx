"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Book } from "@prisma/client";
import { Button } from "@/components/ui/button";

export default function KitapDuzenle() {
  const router = useRouter();
  const params = useParams();
  const [book, setBook] = useState<Book | null>(null);
  const [formData, setFormData] = useState({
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
    userNotes: "",
  });

  useEffect(() => {
    const fetchBook = async () => {
      const response = await fetch(`/api/book/${params.id}`);
      const data = await response.json();
      setBook(data);
      setFormData({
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
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sol Panel - Kitap Görseli ve Temel Bilgiler */}
        <div className="md:w-1/3 sticky top-8 self-start">
          <div className='bg-neutral-900 rounded-3xl'>
            <div className="relative h-[500px] w-full mb-4">
              {formData.image ? (
                <img
                  src={formData.image}
                  alt={formData.name}
                  className="rounded-3xl rounded-b-none object-top object-cover h-full w-full"
                />
              ) : (
                <div className="h-full w-full bg-white/5 flex items-center justify-center rounded-3xl rounded-b-none">
                  Görsel Yok
                </div>
              )}
            </div>
            <input
              type="text"
              value={formData.image}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({...formData, image: e.target.value})}
              className="w-full p-2 bg-neutral-800 border-none rounded-none text-sm"
              placeholder="Kapak Görseli URL"
            />
            <input
              type="text"
              value={formData.name}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({...formData, name: e.target.value})}
              className="text-2xl font-bold mb-4 text-center pb-4 w-full bg-transparent border-none"
              placeholder="Kitap Adı"
            />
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

        {/* Sağ Panel - Form İçeriği */}
        <div className="lg:w-2/3">
          <form onSubmit={handleSubmit} className="space-y-8">
            <div className='flex justify-between items-center mb-6 bg-neutral-900 rounded-3xl p-3'>
              <Button type="submit" className="hover:bg-white/5 px-4 py-3 rounded-xl text-lg font-semibold">
                Değişiklikleri Kaydet
              </Button>
              <Button type="button" variant="outline" onClick={() => router.back()} className="hover:bg-white/5 px-4 py-3 rounded-xl text-lg font-semibold">
                İptal
              </Button>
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

              <div className="bg-neutral-900 rounded-3xl p-6">
                <h2 className="text-2xl font-bold mb-4">Düzenleme Notları</h2>
                <textarea
                  value={formData.userNotes}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setFormData({...formData, userNotes: e.target.value})}
                  className="w-full p-4 bg-neutral-800 rounded-xl border-none min-h-[100px] text-neutral-200"
                  placeholder="Yaptığınız değişiklikleri açıklayın..."
                />
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
