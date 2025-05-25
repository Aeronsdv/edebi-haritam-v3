import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import BackButton from "@/components/BackButton";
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

  redirect(`/koleksiyonlar/${collectionId}/duzenle`);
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

  redirect(`/koleksiyonlar/${collectionId}/duzenle`);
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

  redirect(`/koleksiyonlar/${collectionId}/duzenle`);
}

async function removeRoute(formData: FormData) {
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
        disconnect: { id: routeId }
      }
    }
  });

  redirect(`/koleksiyonlar/${collectionId}/duzenle`);
}

async function removeArtist(formData: FormData) {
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
        disconnect: { id: artistId }
      }
    }
  });

  redirect(`/koleksiyonlar/${collectionId}/duzenle`);
}

async function removeBook(formData: FormData) {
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
        disconnect: { id: bookId }
      }
    }
  });

  redirect(`/koleksiyonlar/${collectionId}/duzenle`);
}

async function deleteCollection(formData: FormData) {
  "use server";
  
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    throw new Error("Oturum bulunamadı");
  }

  const collectionId = formData.get("id") as string;

  const collection = await prisma.collection.findUnique({
    where: { 
      id: collectionId,
      userId: session.user.id 
    }
  });

  if (!collection) {
    throw new Error("Koleksiyon bulunamadı");
  }

  await prisma.collection.delete({
    where: { id: collectionId }
  });

  redirect("/koleksiyonlar");
}

export default async function CollectionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect("/koleksiyonlar");
  }

  const { id } = await params;

  const collection = await prisma.collection.findUnique({
    where: {
      id,
      userId: session.user.id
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
    <div className="pb-24">
      <section id="hero" className="flex flex-col mx-auto items-center justify-center max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 max-2xl:mt-20">
        <div className="w-full">        <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <BackButton />
              <h4 className="text-4xl font-semibold text-white">{collection.title}</h4>
            </div>
          </div>

          <Tabs defaultValue="details" className="w-full">
            <div className="flex items-center justify-between mb-4">
              <TabsList className="bg-white/5 p-2 rounded-3xl border-2 border-white/5">
                <TabsTrigger value="details" className="data-[state=active]:bg-blue-600 text-white data-[state=active]:text-white">Detaylar</TabsTrigger>
                <TabsTrigger value="routes" className="data-[state=active]:bg-blue-600 text-white data-[state=active]:text-white ">Rotalar</TabsTrigger>
                <TabsTrigger value="artists" className="data-[state=active]:bg-blue-600 text-white data-[state=active]:text-white ">Sanatçılar</TabsTrigger>
                <TabsTrigger value="books" className="data-[state=active]:bg-blue-600 text-white data-[state=active]:text-white ">Eserler</TabsTrigger>
              </TabsList>
              <form action={deleteCollection}>
                <input type="hidden" name="id" value={collection.id} />
                <Button className="bg-red-500/15 text-red-500 hover:bg-red-600 hover:text-white font-medium border-2 border-red-500/15 rounded-3xl">Koleksiyonu Sil</Button>
              </form>
            </div>

            <TabsContent value="details" className="mt-4">
              <Card className="bg-white/5 border-2 border-white/5">
                <CardHeader>
                  <CardTitle>Koleksiyon Detayları</CardTitle>
                  <CardDescription>Koleksiyon bilgilerini düzenleyin</CardDescription>
                </CardHeader>
                <CardContent>
                  <form action={updateCollection} className="space-y-4">
                    <input type="hidden" name="id" value={collection.id} />
                    <div className="space-y-2 flex flex-col">
                      <label htmlFor="title" className="text-sm font-medium text-white">
                        Başlık
                      </label>
                      <Input
                        id="title"
                        name="title"
                        defaultValue={collection.title}
                        required
                        maxLength={30}
                        className="bg-white/5 text-neutral-400"
                      />
                    </div>

                    <div className="space-y-2 flex flex-col">
                      <label htmlFor="description" className="text-sm font-medium text-white">
                        Açıklama
                      </label>
                      <Textarea
                        id="description"
                        name="description"
                        defaultValue={collection.description || ""}
                        rows={4}
                        maxLength={300}
                        className="bg-white/5 text-neutral-400"
                      />
                    </div>

                    <Button type="submit" className="bg-blue-600 hover:bg-blue-700">Güncelle</Button>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="routes" className="mt-4">
              <Card className="bg-white/5 border-white/5">
                <CardHeader>
                  <CardTitle>Rotalar</CardTitle>
                  <CardDescription>Koleksiyondaki rotalar</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {collection.routes.length > 0 ? (
                      <div className="grid gap-4">                      
                        {collection.routes.map((route) => (
                          <div key={route.id} className="flex items-center justify-between p-4 bg-white/5 rounded-xl border-0">
                            <div className="flex flex-col">
                              <span className="text-white font-medium">{route.title}</span>
                              <span className="text-neutral-400 font-medium">{route.description}</span>
                            </div>

                            <div className="flex gap-2">
                              <form action={removeRoute}>
                                <input type="hidden" name="collectionId" value={collection.id} />
                                <input type="hidden" name="routeId" value={route.id} />
                                <Button className="bg-red-500/15 text-red-600 hover:bg-red-500 hover:text-white font-medium">Sil</Button>
                              </form>
                            </div>
                          </div>                      
                        ))}
                      </div>
                    ) : (
                      <p className="text-neutral-400">Henüz rota eklenmemiş</p>
                    )}

                    {availableRoutes.length > 0 && (
                      <form action={addRoute} className="border-t-2 border-white/5 pt-4 mt-4">
                        <input type="hidden" name="collectionId" value={collection.id} />
                        <div className="flex gap-2">
                          <select name="routeId" className="flex h-10 w-full rounded-md text-white bg-white/5 border-white/5 px-3 py-2 text-sm">
                            <option value="" className="text-white bg-neutral-800">Rota seçin...</option>
                            {availableRoutes.map((route) => (
                              <option className="text-white bg-neutral-800" key={route.id} value={route.id}>
                                {route.title}
                              </option>
                            ))}
                          </select>
                          <Button type="submit" className="bg-blue-600 hover:bg-blue-700">Ekle</Button>
                        </div>
                      </form>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="artists" className="mt-4">
              <Card className="bg-white/5 border-white/5">
                <CardHeader>
                  <CardTitle>Sanatçılar</CardTitle>
                  <CardDescription>Koleksiyondaki sanatçılar</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {collection.artists.length > 0 ? (
                      <div className="grid gap-4">
                        {collection.artists.map((artist) => (
                          <div key={artist.id} className="flex items-center justify-between p-4 bg-white/5 rounded-xl border-0">
                            <span className="text-white font-medium">{artist.name}</span>
                            <div className="flex gap-2">
                              <form action={removeArtist}>
                                <input type="hidden" name="collectionId" value={collection.id} />
                                <input type="hidden" name="artistId" value={artist.id} />
                                <Button className="bg-red-500/15 text-red-600 hover:bg-red-500 hover:text-white font-medium">Sil</Button>
                              </form>
                            </div>
                          </div>                      
                        ))}
                      </div>
                    ) : (
                      <p className="text-neutral-400">Henüz sanatçı eklenmemiş</p>
                    )}

                    {availableArtists.length > 0 && (
                      <form action={addArtist} className="border-t-2 border-white/5 pt-4 mt-4">
                        <input type="hidden" name="collectionId" value={collection.id} />
                        <div className="flex gap-2">
                          <select name="artistId" className="flex h-10 w-full rounded-md text-white bg-white/5 border-white/5 px-3 py-2 text-sm">
                            <option className="text-white bg-neutral-800" value="">Sanatçı seçin...</option>
                            {availableArtists.map((artist) => (
                              <option key={artist.id} value={artist.id} className="text-white bg-neutral-800">
                                {artist.name}
                              </option>
                            ))}
                          </select>
                          <Button type="submit" className="bg-blue-600 hover:bg-blue-700">Ekle</Button>
                        </div>
                      </form>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="books" className="mt-4">
              <Card className="bg-white/5 border-white/5">
                <CardHeader>
                  <CardTitle>Eserler</CardTitle>
                  <CardDescription>Koleksiyondaki eserler</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {collection.books.length > 0 ? (
                      <div className="grid gap-4">
                        {collection.books.map((book) => (
                          <div key={book.id} className="flex items-center justify-between p-4 bg-white/5 rounded-xl border-0">
                            <span className="text-white font-medium">{book.name}</span>
                            <div className="flex gap-2">
                              <form action={removeBook}>
                                <input type="hidden" name="collectionId" value={collection.id} />
                                <input type="hidden" name="bookId" value={book.id} />
                                <Button className="bg-red-500/15 text-red-600 hover:bg-red-500 hover:text-white font-medium">Sil</Button>
                              </form>
                            </div>
                          </div>                      
                        ))}
                      </div>
                    ) : (
                      <p className="text-neutral-400">Henüz eser eklenmemiş</p>
                    )}

                    {availableBooks.length > 0 && (
                      <form action={addBook} className="border-t-2 border-white/5 pt-4 mt-4">
                        <input type="hidden" name="collectionId" value={collection.id} />
                        <div className="flex gap-2">
                          <select name="bookId" className="flex h-10 w-full rounded-md text-white bg-white/5 border-white/5 px-3 py-2 text-sm">
                            <option value="" className="text-white bg-neutral-800">Eser seçin...</option>
                            {availableBooks.map((book) => (                              
                              <option key={book.id} value={book.id} className="text-white bg-neutral-800">
                                {book.name}
                              </option>
                            ))}
                          </select>
                          <Button type="submit" className="bg-blue-600 hover:bg-blue-700">Ekle</Button>
                        </div>
                      </form>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </section>
    </div>
  );
}