import { prisma } from "@/lib/prisma";
import { Book, Ellipsis, User, Users } from "lucide-react";

export default async function Admin() {

  const users = await prisma.user.findMany();
  const artists = await prisma.artist.findMany();
  const books = await prisma.book.findMany();
  const artistEdits = await prisma.artistEdit.findMany();
  const bookEdits = await prisma.bookEdit.findMany();


  return (
    <div className="pb-24">
      <section id="hero" className="flex mx-auto items-center justify-center max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5">
        <div className="flex flex-col justify-center items-center w-[33%] gap-6">
          {/* Yönetim Paneli */}
          <div className="bg-neutral-900 rounded-3xl p-3 px-4 w-full">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Yönetim Paneli</h2>
              <Ellipsis />
            </div>
            <div className="flex flex-col gap-4">
              {/* Sanatçılar */}
              <span className="flex justify-between items-center">
                <div className="flex items-center">
                  <div className="bg-white/5 p-3.5 rounded-full mr-3">
                    <User />
                  </div>
                  <div>
                    <p className="font-medium">Sanatçılar</p>
                    <p>{artists.length}/100</p>
                  </div>
                </div>
                <a href="/admin/manage/artists" className="font-medium text-sm bg-blue-600 px-3 py-1.5 rounded-xl">Düzenle</a>
              </span>

              {/* Eserler */}
              <span className="flex justify-between items-center">
                <div className="flex items-center">
                  <div className="bg-white/5 p-3.5 rounded-full mr-3">
                    <Book />
                  </div>
                  <div>
                    <p className="font-medium">Eserler</p>
                    <p>{books.length}</p>
                  </div>
                </div>
                <a href="/admin/manage/books" className="font-medium text-sm bg-blue-600 px-3 py-1.5 rounded-xl">Düzenle</a>
              </span>
            </div>
          </div>

          {/* İçerik İstekleri */}
          <div className="bg-neutral-900 rounded-3xl p-3 px-4 w-full">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">İçerik İstekleri</h2>
              <Ellipsis />
            </div>
            <div className="flex flex-col gap-4">
              {/* Sanatçı İçerikleri */}
              <span className="flex justify-between items-center">
                <div className="flex items-center">
                  <div className="bg-white/5 p-3.5 rounded-full mr-3">
                    <User />
                  </div>
                  <div>
                    <p className="font-medium">Sanatçı İçerikleri</p>
                    <p>{artistEdits.length}</p>
                  </div>
                </div>
                <a href="/admin/manage/edits/artist" className="font-medium text-sm bg-white text-black px-3 py-1.5 rounded-xl">İncele</a>
              </span>

              {/* Eser İçerikleri */}
              <span className="flex justify-between items-center">
                <div className="flex items-center">
                  <div className="bg-white/5 p-3.5 rounded-full mr-3">
                    <Book />
                  </div>
                  <div>
                    <p className="font-medium">Eser İçeriklleri</p>
                    <p>{bookEdits.length}</p>
                  </div>
                </div>
                <a href="/admin/manage/edits/book" className="font-medium text-sm bg-white text-black px-3 py-1.5 rounded-xl">İncele</a>
              </span>
            </div>
          </div>

          {/* Diğer */}
          <div className="bg-neutral-900 rounded-3xl p-3 px-4 w-full">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Diğer</h2>
              <Ellipsis />
            </div>
            <div className="flex flex-col gap-4">
              {/* Kullanıcılar */}
              <span className="flex justify-between items-center">
                <div className="flex items-center">
                  <div className="bg-white/5 p-3.5 rounded-full mr-3">
                    <Users />
                  </div>
                  <div>
                    <p className="font-medium">Kullanıcılar</p>
                    <p>{users.length}</p>
                  </div>
                </div>
                <a className="font-medium text-sm bg-white/5 px-3 py-1.5 rounded-xl">Yönet</a>
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
