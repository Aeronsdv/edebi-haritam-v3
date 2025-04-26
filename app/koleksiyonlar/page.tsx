import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";

export default async function CollectionsPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    return (
      <div className="container mx-auto p-4">
        <h1 className="text-2xl font-bold mb-4">Koleksiyonlar</h1>
        <p>Bu sayfayı görüntülemek için giriş yapmanız gerekmektedir.</p>
      </div>
    );
  }

  const collections = await prisma.collection.findMany({
    where: {
      userId: session.user.id,
    },
    include: {
      _count: {
        select: {
          routes: true,
          artists: true,
          books: true,
        },
      },
    },
  });

  return (
    <div className="pb-24">
      <section id="hero" className="flex flex-col mx-auto items-center justify-center max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 max-2xl:mt-20">
        <h4 className="text-4xl font-semibold text-white text-center mb-4">Koleksiyonlarım</h4>
        <div className="flex justify-between items-center w-full mb-6">
          <div>
            {collections.length === 0 ? (
              <p className="text-neutral-400">Henüz koleksiyon oluşturmadınız.</p>
            ) : (
              <p className="text-neutral-400">Toplam {collections.length} koleksiyon</p>
            )}
          </div>
          <div className="flex gap-2">
            <Button asChild>
              <Link href="/koleksiyonlar/kesfet" className="bg-neutral-900 hover:bg-neutral-800 rounded-xl">Tüm Koleksiyonlar</Link>
            </Button>
            <Button asChild>
              <Link href="/koleksiyonlar/yeni" className="bg-blue-600 rounded-xl">Yeni Koleksiyon</Link>
            </Button> 
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
          {collections.map((collection) => (
            <Card key={collection.id} className="bg-white/5 border-white/5">
              <CardHeader>
                <CardTitle>{collection.title}</CardTitle>
                <CardDescription>{collection.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-4 text-sm text-neutral-400">
                  <span>{collection._count.routes} Rota</span>
                  <span>{collection._count.artists} Sanatçı</span>
                  <span>{collection._count.books} Eser</span>
                </div>
              </CardContent>
              <CardFooter>
                <Button asChild variant="outline" className="w-full font-medium bg-blue-500/15 text-blue-500 border-0 hover:bg-white/5 hover:text-white">
                  <Link href={`/koleksiyonlar/${collection.id}`}>Görüntüle</Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
