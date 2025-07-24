import { prisma } from "@/lib/prisma";
import { Book, Ellipsis, User, Users, MessageSquare, Award, Bell, MapPin, Newspaper, Map, Bookmark } from "lucide-react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);

  // Check if user is authenticated
  if (!session?.user?.email) {
    redirect("/");
  }

  // Check if user has admin rights
  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
  });

  if (!user?.isAdmin) {
    redirect("/");
  }
  const users = await prisma.user.findMany();
  const artists = await prisma.artist.findMany();
  const books = await prisma.book.findMany();
  const markers = await prisma.marker.findMany();
  const routes = await prisma.route.findMany();
  const collections = await prisma.collection.findMany();
  const news = await prisma.news.findMany();
  const artistEdits = await prisma.artistEdit.findMany({
    where: { status: 'PENDING' }
  });
  const bookEdits = await prisma.bookEdit.findMany({
    where: { status: 'PENDING' }
  });
  const openContacts = await prisma.contact.findMany({
    where: { 
      status: { 
        in: ['OPEN', 'IN_PROGRESS'] 
      } 
    }
  });

  return (
    <div className="min-h-screen">
      <div className="max-w-[1920px] mx-auto flex flex-col lg:flex-row">
        {/* Sidebar */}
        <div className="lg:w-[400px] rounded-3xl w-full p-3 bg-white/5 lg:min-h-screen">
          <div className="flex flex-col gap-6">
            {/* Yönetim Paneli */}
            <div className="b rounded-3xl p-3 px-4 w-full">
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
                </span>                {/* Eserler */}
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
                </span>                {/* Badge Yönetimi */}
                <span className="flex justify-between items-center">
                  <div className="flex items-center">
                    <div className="bg-white/5 p-3.5 rounded-full mr-3">
                      <Award />
                    </div>
                    <div>
                      <p className="font-medium">Badge'ler</p>
                      <p>-</p>
                    </div>
                  </div>
                  <Link href="/admin/manage/badges" className="font-medium text-sm bg-blue-600 px-3 py-1.5 rounded-xl">Yönet</Link>
                </span>
                
                {/* Marker Yönetimi */}
                <span className="flex justify-between items-center">
                  <div className="flex items-center">
                    <div className="bg-white/5 p-3.5 rounded-full mr-3">
                      <MapPin />
                    </div>
                    <div>
                      <p className="font-medium">Markerlar</p>
                      <p>{markers.length}</p>
                    </div>
                  </div>
                  <Link href="/admin/manage/markers" className="font-medium text-sm bg-blue-600 px-3 py-1.5 rounded-xl">Yönet</Link>
                </span>

                {/* Rota Yönetimi */}
                <span className="flex justify-between items-center">
                  <div className="flex items-center">
                    <div className="bg-white/5 p-3.5 rounded-full mr-3">
                      <Map />
                    </div>
                    <div>
                      <p className="font-medium">Rotalar</p>
                      <p>{routes.length}</p>
                    </div>
                  </div>
                  <Link href="/admin/manage/routes" className="font-medium text-sm bg-blue-600 px-3 py-1.5 rounded-xl">Yönet</Link>
                </span>

                {/* Koleksiyon Yönetimi */}
                <span className="flex justify-between items-center">
                  <div className="flex items-center">
                    <div className="bg-white/5 p-3.5 rounded-full mr-3">
                      <Bookmark />
                    </div>
                    <div>
                      <p className="font-medium">Koleksiyonlar</p>
                      <p>{collections.length}</p>
                    </div>
                  </div>
                  <Link href="/admin/manage/collections" className="font-medium text-sm bg-blue-600 px-3 py-1.5 rounded-xl">Yönet</Link>
                </span>

                {/* Haber Yönetimi */}
                <span className="flex justify-between items-center">
                  <div className="flex items-center">
                    <div className="bg-white/5 p-3.5 rounded-full mr-3">
                      <Newspaper />
                    </div>
                    <div>
                      <p className="font-medium">Haberler</p>
                      <p>{news.length}</p>
                    </div>
                  </div>
                  <Link href="/admin/manage/news" className="font-medium text-sm bg-blue-600 px-3 py-1.5 rounded-xl">Yönet</Link>
                </span>
              </div>
            </div>

            {/* İçerik İstekleri */}
            <div className="rounded-3xl p-3 px-4 w-full">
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
                  <Link href="/admin/manage/edits/artist" className="font-medium text-sm bg-white text-black px-3 py-1.5 rounded-xl">İncele</Link>
                </span>

                {/* Eser İçerikleri */}
                <span className="flex justify-between items-center">
                  <div className="flex items-center">
                    <div className="bg-white/5 p-3.5 rounded-full mr-3">
                      <Book />
                    </div>
                    <div>
                      <p className="font-medium">Eser İçerikleri</p>
                      <p>{bookEdits.length}</p>
                    </div>
                  </div>
                  <Link href="/admin/manage/edits/book" className="font-medium text-sm bg-white text-black px-3 py-1.5 rounded-xl">İncele</Link>
                </span>
              </div>
            </div>

            {/* Diğer */}
            <div className=" rounded-3xl p-3 px-4 w-full">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">Diğer</h2>
                <Ellipsis />
              </div>
              <div className="flex flex-col gap-4">                  {/* Kullanıcılar */}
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
                  <Link href="/admin/manage/users" className="font-medium text-sm bg-white/5 px-3 py-1.5 rounded-xl">Yönet</Link>
                </span>

                {/* İletişim Mesajları */}
                <span className="flex justify-between items-center">
                  <div className="flex items-center">
                    <div className="bg-white/5 p-3.5 rounded-full mr-3">
                      <MessageSquare />
                    </div>
                    <div>
                      <p className="font-medium">İletişim</p>
                      <p>{openContacts.length}</p>
                    </div>
                  </div>
                  <Link href="/admin/manage/contacts" className="font-medium text-sm bg-white/5 px-3 py-1.5 rounded-xl">Yönet</Link>
                </span>

                {/* Bildirimler */}
                <span className="flex justify-between items-center">
                  <div className="flex items-center">
                    <div className="bg-white/5 p-3.5 rounded-full mr-3">
                      <Bell />
                    </div>
                    <div>
                      <p className="font-medium">Bildirimler</p>
                      <p>-</p>
                    </div>
                  </div>
                  <Link href="/admin/manage/notifications" className="font-medium text-sm bg-white/5 px-3 py-1.5 rounded-xl">Gönder</Link>
                </span>

              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 pl-6">
          {children}
        </div>
      </div>
    </div>
  );
}
