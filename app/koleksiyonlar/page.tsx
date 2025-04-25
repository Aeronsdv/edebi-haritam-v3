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
    <div className="container mx-auto p-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Koleksiyonlarım</h1>
        <Button asChild>
          <Link href="/koleksiyonlar/yeni">Yeni Koleksiyon</Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {collections.map((collection) => (
          <Card key={collection.id}>
            <CardHeader>
              <CardTitle>{collection.title}</CardTitle>
              <CardDescription>{collection.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex gap-4 text-sm text-muted-foreground">
                <span>{collection._count.routes} Rota</span>
                <span>{collection._count.artists} Sanatçı</span>
                <span>{collection._count.books} Eser</span>
              </div>
            </CardContent>
            <CardFooter>
              <Button asChild variant="outline" className="w-full">
                <Link href={`/koleksiyonlar/${collection.id}`}>Görüntüle</Link>
              </Button>
            </CardFooter>
          </Card>
        ))}

        {collections.length === 0 && (
          <div className="col-span-full text-center py-10 text-muted-foreground">
            Henüz koleksiyon oluşturmadınız.
          </div>
        )}
      </div>
    </div>
  );
}
