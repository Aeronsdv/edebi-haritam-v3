'use client';

import Link from "next/link";
import { useState } from "react";
import { BookEdit } from "./page";

export default function BookEditsClient({ initialEdits }: { initialEdits: BookEdit[] }) {
  const [filter, setFilter] = useState<'all' | 'PENDING' | 'APPROVED' | 'REJECTED'>('all');
  
  const filteredEdits = initialEdits.filter(edit => 
    filter === 'all' ? true : edit.status === filter
  );

  return (
    <div className="container mx-auto p-4 md:p-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <h1 className="text-2xl md:text-3xl font-bold">Eser Düzenleme İstekleri</h1>
        <Link 
          href="/admin/manage/edits/artist" 
          className="bg-blue-600 font-medium text-white px-4 py-2 rounded-xl hover:bg-blue-700"
        >
          Sanatçı Düzenlemeleri
        </Link>
      </div>

      <div className="flex flex-wrap gap-3 mb-6">
        <button
          className={`px-4 py-2 rounded-xl text-sm transition-colors ${
            filter === 'all' ? 'bg-neutral-700' : 'bg-neutral-800 hover:bg-neutral-700'
          }`}
          onClick={() => setFilter('all')}
        >
          Hepsi
        </button>
        <button
          className={`px-4 py-2 rounded-xl text-sm transition-colors ${
            filter === 'PENDING' 
              ? 'bg-yellow-500/25 text-yellow-500' 
              : 'bg-yellow-500/15 text-yellow-600 hover:bg-yellow-500/25'
          }`}
          onClick={() => setFilter('PENDING')}
        >
          Bekleyenler
        </button>
        <button
          className={`px-4 py-2 rounded-xl text-sm transition-colors ${
            filter === 'APPROVED' 
              ? 'bg-green-500/25 text-green-500' 
              : 'bg-green-500/15 text-green-600 hover:bg-green-500/25'
          }`}
          onClick={() => setFilter('APPROVED')}
        >
          Onaylananlar
        </button>
        <button
          className={`px-4 py-2 rounded-xl text-sm transition-colors ${
            filter === 'REJECTED' 
              ? 'bg-red-500/25 text-red-500' 
              : 'bg-red-500/15 text-red-600 hover:bg-red-500/25'
          }`}
          onClick={() => setFilter('REJECTED')}
        >
          Reddedilenler
        </button>
      </div>

      <div className="overflow-x-auto -mx-4 sm:mx-0">
        <div className="inline-block min-w-full align-middle">
          <div className="overflow-hidden border border-neutral-800 rounded-lg">
            <table className="min-w-full divide-y divide-neutral-800">
              <thead className="bg-neutral-900">
                <tr>
                  <th scope="col" className="px-4 py-3 text-left text-xs font-medium sm:px-6">Eser</th>
                  <th scope="col" className="px-4 py-3 text-left text-xs font-medium sm:px-6">Düzenleyen</th>
                  <th scope="col" className="px-4 py-3 text-left text-xs font-medium sm:px-6">Durum</th>
                  <th scope="col" className="px-4 py-3 text-left text-xs font-medium hidden sm:table-cell sm:px-6">Tarih</th>
                  <th scope="col" className="px-4 py-3 text-left text-xs font-medium sm:px-6">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800 bg-neutral-900">
                {filteredEdits.map((edit) => (
                  <tr key={edit.id} className="hover:bg-neutral-800">
                    <td className="whitespace-nowrap px-4 py-4 text-sm sm:px-6">{edit.book.name}</td>
                    <td className="whitespace-nowrap px-4 py-4 text-sm sm:px-6">{edit.user.name}</td>
                    <td className="whitespace-nowrap px-4 py-4 text-sm sm:px-6">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        edit.status === "PENDING" ? "bg-yellow-500/15 text-yellow-600" :
                        edit.status === "APPROVED" ? "bg-green-500/15 text-green-600" :
                        "bg-red-500/15 text-red-600"
                      }`}>
                        {edit.status === "PENDING" ? "Beklemede" :
                         edit.status === "APPROVED" ? "Onaylandı" :
                         "Reddedildi"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-sm hidden sm:table-cell sm:px-6">
                      {new Date(edit.createdAt).toLocaleDateString("tr-TR")}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-sm sm:px-6">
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
      </div>
    </div>
  );
}
