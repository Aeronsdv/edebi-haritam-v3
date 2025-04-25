import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import BackButton from "@/components/BackButton";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

async function updateCollection(formData: FormData) {
  "use server";
  
  const session = await getServerSession(authOptions);
  if (!session) {
    throw new Error("Oturum bulunamadı");
  }

  const id = formData.get("id") as string;
  const title = formData.get("title") as string;
  const description = formData.get("description") as string;

  if (!title) {
    throw new Error("Başlık gereklidir");
  }

  await prisma.collection.update({
    where: { id },
    data: { title, description },
  });

  redirect(`/koleksiyonlar`);
}

async function addRoute(formData: FormData) {
  "use server";
  
  const session = await getServerSession(authOptions);
  if (!session) {
    throw new Error("Oturum bulunamadı");
  }

  const collectionId = formData.get("collectionId") as string;
  const routeId = formData.get("routeId") as string;

  await prisma.collection.update({
    where: { id: collectionId },
    data: {
      routes: {
        connect: { id: routeId }
      }
    }
  });

  redirect(`/koleksiyonlar/${collectionId}`);
}

async function addArtist(formData: FormData) {
  "use server";
  
  const session = await getServerSession(authOptions);
  if (!session) {
    throw new Error("Oturum bulunamadı");
  }

  const collectionId = formData.get("collectionId") as string;
  const artistId = formData.get("artistId") as string;

  await prisma.collection.update({
    where: { id: collectionId },
    data: {
      artists: {
        connect: { id: artistId }
      }
    }
  });

  redirect(`/koleksiyonlar/${collectionId}`);
}

async function addBook(formData: FormData) {
  "use server";
  
  const session = await getServerSession(authOptions);
  if (!session) {
    throw new Error("Oturum bulunamadı");
  }

  const collectionId = formData.get("collectionId") as string;
  const bookId = formData.get("bookId") as string;

  await prisma.collection.update({
    where: { id: collectionId },
    data: {
      books: {
        connect: { id: bookId }
      }
    }
  });

  redirect(`/koleksiyonlar/${collectionId}`);
}

export default async function CollectionPage({
  params,
}: {
  params: { id: string };
}) {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/koleksiyonlar");
  }

  const collection = await prisma.collection.findUnique({
    where: {
      id: params.id,
      userId: session.user.id,
    },
    include: {
      routes: true,
      artists: true,
      books: true,
    },
  });

  if (!collection) {
    notFound();
  }

  // Koleksiyona eklenebilecek öğeleri getir
  const availableRoutes = await prisma.route.findMany({
    where: {
      NOT: {
        collections: {
          some: {
            id: collection.id
          }
        }
      }
    }
  });

  const availableArtists = await prisma.artist.findMany({
    where: {
      NOT: {
        collections: {
          some: {
            id: collection.id
          }
        }
      }
    }
  });

  const availableBooks = await prisma.book.findMany({
    where: {
      NOT: {
        collections: {
          some: {
            id: collection.id
          }
        }
      }
    }
  });

  return (
    <div className="container mx-auto p-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <BackButton />
          <h1 className="text-2xl font-bold">{collection.title}</h1>
        </div>

        <Tabs defaultValue="details">
          <TabsList className="w-full justify-start">
            <TabsTrigger value="details">Detaylar</TabsTrigger>
            <TabsTrigger value="routes">Rotalar</TabsTrigger>
            <TabsTrigger value="artists">Sanatçılar</TabsTrigger>
            <TabsTrigger value="books">Eserler</TabsTrigger>
          </TabsList>

          <TabsContent value="details" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Koleksiyon Detayları</CardTitle>
                <CardDescription>Koleksiyon bilgilerini düzenleyin</CardDescription>
              </CardHeader>
              <CardContent>
                <form action={updateCollection} className="space-y-4">
                  <input type="hidden" name="id" value={collection.id} />
                  <div className="space-y-2">
                    <label htmlFor="title" className="text-sm font-medium">
                      Başlık
                    </label>
                    <Input
                      id="title"
                      name="title"
                      defaultValue={collection.title}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="description" className="text-sm font-medium">
                      Açıklama
                    </label>
                    <Textarea
                      id="description"
                      name="description"
                      defaultValue={collection.description || ""}
                      rows={4}
                    />
                  </div>

                  <Button type="submit">Güncelle</Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="routes" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Rotalar</CardTitle>
                <CardDescription>Koleksiyondaki rotalar</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {collection.routes.length > 0 ? (
                    <div className="grid gap-4">
                      {collection.routes.map((route) => (
                        <div key={route.id} className="flex items-center justify-between p-4 border rounded-lg">
                          <span>{route.title}</span>
                          <Button asChild variant="outline" size="sm">
                            <Link href={`/harita/rotalar/${route.id}`}>Görüntüle</Link>
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground">Henüz rota eklenmemiş</p>
                  )}

                  {availableRoutes.length > 0 && (
                    <form action={addRoute} className="border-t pt-4 mt-4">
                      <input type="hidden" name="collectionId" value={collection.id} />
                      <div className="flex gap-2">
                        <select name="routeId" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
                          <option value="">Rota seçin...</option>
                          {availableRoutes.map((route) => (
                            <option key={route.id} value={route.id}>
                              {route.title}
                            </option>
                          ))}
                        </select>
                        <Button type="submit">Ekle</Button>
                      </div>
                    </form>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="artists" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Sanatçılar</CardTitle>
                <CardDescription>Koleksiyondaki sanatçılar</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {collection.artists.length > 0 ? (
                    <div className="grid gap-4">
                      {collection.artists.map((artist) => (
                        <div key={artist.id} className="flex items-center justify-between p-4 border rounded-lg">
                          <span>{artist.name}</span>
                          <Button asChild variant="outline" size="sm">
                            <Link href={`/sanatci/${artist.id}`}>Görüntüle</Link>
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground">Henüz sanatçı eklenmemiş</p>
                  )}

                  {availableArtists.length > 0 && (
                    <form action={addArtist} className="border-t pt-4 mt-4">
                      <input type="hidden" name="collectionId" value={collection.id} />
                      <div className="flex gap-2">
                        <select name="artistId" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
                          <option value="">Sanatçı seçin...</option>
                          {availableArtists.map((artist) => (
                            <option key={artist.id} value={artist.id}>
                              {artist.name}
                            </option>
                          ))}
                        </select>
                        <Button type="submit">Ekle</Button>
                      </div>
                    </form>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="books" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Eserler</CardTitle>
                <CardDescription>Koleksiyondaki eserler</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {collection.books.length > 0 ? (
                    <div className="grid gap-4">
                      {collection.books.map((book) => (
                        <div key={book.id} className="flex items-center justify-between p-4 border rounded-lg">
                          <span>{book.title}</span>
                          <Button asChild variant="outline" size="sm">
                            <Link href={`/eser/${book.id}`}>Görüntüle</Link>
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground">Henüz eser eklenmemiş</p>
                  )}

                  {availableBooks.length > 0 && (
                    <form action={addBook} className="border-t pt-4 mt-4">
                      <input type="hidden" name="collectionId" value={collection.id} />
                      <div className="flex gap-2">
                        <select name="bookId" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
                          <option value="">Eser seçin...</option>
                          {availableBooks.map((book) => (
                            <option key={book.id} value={book.id}>
                              {book.title}
                            </option>
                          ))}
                        </select>
                        <Button type="submit">Ekle</Button>
                      </div>
                    </form>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
