import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import ApiDocs from "@/components/developer/ApiDocs";
import { DeveloperHeader } from "@/components/developer/ui";

export const metadata: Metadata = {
  title: "Doküman",
  description: "Edebî Haritam API'si: uçlar, kod örnekleri, OpenAPI şeması ve canlı deneme alanı.",
};

// Herkese açık: giriş yapmadan okunabilir.
export default async function DeveloperDocsPage() {
  const session = await getServerSession(authOptions);
  return (
    <>
      <DeveloperHeader
        title="API dokümanı"
        description="Harita işaretleri, sanatçılar, eserler, rotalar ve koleksiyonlar için REST API. Bir anahtarla birkaç dakikada başlayın."
      />
      <ApiDocs signedIn={!!session?.user?.id} />
    </>
  );
}
