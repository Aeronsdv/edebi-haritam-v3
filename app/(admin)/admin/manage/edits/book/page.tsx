import Link from "next/link";
import { prisma } from "@/lib/prisma";

async function BookEditsPage() {
  const bookEdits = await prisma.bookEdit.findMany({
    include: {
      book: true,
      user: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Eser Düzenleme İstekleri</h1>
        <Link 
          href="/admin/manage/edits/artist" 
          className="bg-blue-600 font-medium text-white px-4 py-2 rounded-xl hover:bg-blue-700"
        >
          Sanatçı Düzenlemeleri
        </Link>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full bg-neutral-900">
          <thead>
            <tr className="bg-neutral-900">
              <th className="px-6 py-3 border-b text-left">Eser</th>
              <th className="px-6 py-3 border-b text-left">Düzenleyen</th>
              <th className="px-6 py-3 border-b text-left">Durum</th>
              <th className="px-6 py-3 border-b text-left">Tarih</th>
              <th className="px-6 py-3 border-b text-left">İşlemler</th>
            </tr>
          </thead>
          <tbody>
            {bookEdits.map((edit) => (
              <tr key={edit.id} className="border-b border-neutral-800 hover:bg-neutral-800">
                <td className="px-6 py-4">{edit.book.name}</td>
                <td className="px-6 py-4">{edit.user.name}</td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded-full text-sm font-medium ${
                    edit.status === "PENDING" ? "bg-yellow-500/15 text-yellow-600" :
                    edit.status === "APPROVED" ? "bg-green-500/15 text-green-600" :
                    "bg-red-500/15 text-red-600"
                  }`}>
                    {edit.status === "PENDING" ? "Beklemede" :
                     edit.status === "APPROVED" ? "Onaylandı" :
                     "Reddedildi"}
                  </span>
                </td>
                <td className="px-6 py-4">
                  {new Date(edit.createdAt).toLocaleDateString("tr-TR")}
                </td>
                <td className="px-6 py-4">
                  <Link 
                    href={`/admin/manage/edits/book/${edit.id}`}
                    className="text-blue-600 hover:text-blue-800"
                  >
                    İncele
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default BookEditsPage;
