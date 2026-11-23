import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import ApiKeysClient from "@/components/developer/ApiKeysClient";
import DeveloperGate from "@/components/developer/DeveloperGate";
import { Card, DeveloperHeader, secondaryButton } from "@/components/developer/ui";

export const metadata: Metadata = {
  title: "API anahtarları",
  robots: { index: false, follow: false },
};

export default function DeveloperPage() {
  return (
    <DeveloperGate>
      <DeveloperHeader
        title="API anahtarları"
        description="Edebî Haritam verilerine kendi uygulamanızdan erişmek için anahtar oluşturun. Anahtarlar planınızın kotasını ortak kullanır."
      />
      <ApiKeysClient />
      <Card className="mt-6 flex items-center gap-4 max-sm:flex-col max-sm:items-start">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
          <BookOpen size={20} />
        </div>
        <div className="flex-1">
          <h2 className="font-semibold text-neutral-900 dark:text-white">Doküman ve deneme alanı</h2>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">Tüm uçlar, kod örnekleri, OpenAPI şeması ve anahtarınızla canlı istek deneme.</p>
        </div>
        <Link href="/gelistirici/dokuman" className={secondaryButton}>Dokümana git</Link>
      </Card>
    </DeveloperGate>
  );
}
