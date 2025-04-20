import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function EditBookPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  
  if (!session?.user) {
    redirect("/api/auth/signin");
  }

  const book = await prisma.book.findUnique({
    where: { id: params.id },
  });

  if (!book) {
    redirect("/eserler");
  }

  return (
    <div className="container mx-auto p-4">      
    <h1 className="text-2xl font-bold mb-4">Eser Düzenle: {book.name}</h1>
      <form action={`/api/book/${params.id}/edit`} method="POST" className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Bölüm İçeriği</label>
          <textarea 
            name="content_section" 
            defaultValue={book.content_section || ""}
            className="w-full p-2 border rounded h-32" 
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Eleştiri İçeriği</label>
          <textarea 
            name="content_critism" 
            defaultValue={book.content_critism || ""}
            className="w-full p-2 border rounded h-32" 
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Edebi İçerik</label>
          <textarea 
            name="content_edb" 
            defaultValue={book.content_edb || ""}
            className="w-full p-2 border rounded h-32" 
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">İçerik</label>
          <textarea 
            name="content" 
            defaultValue={book.content || ""}
            className="w-full p-2 border rounded h-32" 
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Bilgi</label>
          <textarea 
            name="content_info" 
            defaultValue={book.content_info || ""}
            className="w-full p-2 border rounded h-32" 
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Özet</label>
          <textarea 
            name="content_summary" 
            defaultValue={book.content_summary || ""}
            className="w-full p-2 border rounded h-32" 
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Kitap Türü</label>
          <input 
            type="text" 
            name="book_type" 
            defaultValue={book.book_type || ""}
            className="w-full p-2 border rounded" 
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Yayın Tarihi</label>
          <input 
            type="text" 
            name="book_date" 
            defaultValue={book.book_date || ""}
            className="w-full p-2 border rounded" 
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Kullanıcı Notları</label>
          <textarea 
            name="userNotes" 
            className="w-full p-2 border rounded h-24" 
            placeholder="Yaptığınız değişiklikler hakkında notlar..."
          />
        </div>
        <button 
          type="submit"
          className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
        >
          Değişiklikleri Gönder
        </button>
      </form>
    </div>
  );
}
