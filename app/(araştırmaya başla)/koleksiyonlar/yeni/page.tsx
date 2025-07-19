import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import BackButton from "@/components/BackButton";

async function createCollection(formData: FormData) {
  "use server";
  
  const session = await getServerSession(authOptions);
  if (!session) {
    throw new Error("Oturum bulunamadı");
  }

  const title = formData.get("title") as string;
  const description = formData.get("description") as string;

  if (!title) {
    throw new Error("Başlık gereklidir");
  }

  await prisma.collection.create({
    data: {
      title,
      description,
      userId: session.user.id,
    },
  });

  redirect("/koleksiyonlar");
}

export default async function NewCollectionPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/koleksiyonlar");
  }

  return (
    <div className="container mx-auto p-4">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <BackButton />
          <h1 className="text-2xl font-bold">Yeni Koleksiyon</h1>
        </div>

        <form action={createCollection} className="space-y-4">
          <div className="space-y-2 flex flex-col">
            <label htmlFor="title" className="text-sm font-medium">
              Başlık
            </label>
            <Input
              id="title"
              name="title"
              placeholder="Koleksiyon başlığı"
              required
              maxLength={30}
              className="bg-white/5 border-white/5 text-neutral-400"
            />
          </div>

          <div className="space-y-2 flex flex-col">
            <label htmlFor="description" className="text-sm font-medium">
              Açıklama
            </label>
            <Textarea
              id="description"
              name="description"
              placeholder="Koleksiyon hakkında kısa bir açıklama"
              rows={4}
              maxLength={300}
              required
              className="bg-white/5 border-white/5 text-neutral-400"
            />
          </div>

          <Button type="submit" className="w-full bg-blue-500 hover:bg-white/5">
            Koleksiyon Oluştur
          </Button>
        </form>
      </div>
    </div>
  );
}
