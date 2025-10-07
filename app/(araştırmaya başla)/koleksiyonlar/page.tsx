"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CircleAlert } from "lucide-react";

interface Collection {
  id: string;
  title: string;
  description: string;
  _count: {
    routes: number;
    artists: number;
    books: number;
  };
}

export default function CollectionsPage() {
  const { data: session, status } = useSession();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "loading") return;
    
    if (!session?.user?.id) {
      redirect("/koleksiyonlar/kesfet");
      return;
    }

    fetchCollections();
  }, [session, status]);

  const fetchCollections = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/collections");
      
      if (!response.ok) {
        throw new Error("Koleksiyonlar yüklenemedi");
      }
      
      const data = await response.json();
      setCollections(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bir hata oluştu");
    } finally {
      setLoading(false);
    }
  };

  if (status === "loading" || loading) {
    return (
      <div className="pb-24">
        <section id="hero" className="flex flex-col mx-auto items-center justify-center max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 max-2xl:mt-20">
          <h4 className="text-4xl font-semibold dark:text-white text-center mb-4">Koleksiyonlarım</h4>
          <div className="flex justify-center items-center w-full h-64">
            <p className="dark:text-neutral-400 text-neutral-500">Yükleniyor...</p>
          </div>
        </section>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-5 lg:-mt-20">
        <div className="bg-red-500/15 border-2 border-red-500/15 text-red-500 px-4 py-3 rounded-xl text-medium flex items-center gap-1">
          <CircleAlert size={20} />
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="pb-24">
      <section id="hero" className="flex flex-col mx-auto items-center justify-center max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 max-2xl:mt-20">
        <h4 className="text-4xl font-semibold dark:text-white text-center mb-4">Koleksiyonlarım</h4>
        <div className="flex justify-between items-center w-full mb-6">
          <div>
            {collections.length === 0 ? (
              <p className="dark:text-neutral-400 text-neutral-500">Henüz koleksiyon oluşturmadınız.</p>
            ) : (
              <p className="dark:text-neutral-400 text-neutral-500">Toplam {collections.length} koleksiyon</p>
            )}
          </div>
          <div className="flex gap-2">
            <Button asChild>
              <Link href="/koleksiyonlar/kesfet" className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl">Tüm Koleksiyonlar</Link>
            </Button>
            <Button asChild>
              <Link href="/koleksiyonlar/yeni" className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl">Yeni Koleksiyon</Link>
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
          {collections.map((collection) => (
            <Card key={collection.id} className="dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5">
              <CardHeader>
                <CardTitle>{collection.title}</CardTitle>
                <CardDescription>{collection.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-4 text-sm dark:text-neutral-400 text-neutral-500">
                  <span>{collection._count.routes} Rota</span>
                  <span>{collection._count.artists} Sanatçı</span>
                  <span>{collection._count.books} Eser</span>
                </div>
              </CardContent>
              <CardFooter>
                <Button asChild variant="outline" className="w-full font-medium bg-blue-500/15 text-blue-500 border-0 dark:hover:bg-white/5 hover:bg-black/5 dark:hover:text-white">
                  <Link href={`/koleksiyonlar/${collection.id}/duzenle`}>Görüntüle</Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
