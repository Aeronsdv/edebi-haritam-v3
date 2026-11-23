import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { PageShell } from "@/components/site/kit";
import ReadingClient from "@/components/reading/ReadingClient";
import ReadingSignIn from "@/components/reading/ReadingSignIn";
import { currentYear, parseYear } from "@/lib/reading";
import { getWrappedMode, isWrappedOpen } from "@/lib/wrapped";

export const metadata: Metadata = {
  title: "Okuma hedefim",
  description: "Yıllık okuma hedefini koy, bitirdiğin kitapları kaydet ve yıl sonu okuma özetini gör.",
  robots: { index: false, follow: false },
};

export default async function ReadingPage({ searchParams }: { searchParams: Promise<{ yil?: string }> }) {
  const session = await getServerSession(authOptions);
  const { yil } = await searchParams;
  const wrappedMode = await getWrappedMode();
  const thisYear = currentYear();
  return (
    <PageShell className="max-w-6xl">
      {session?.user?.id ? <ReadingClient initialYear={parseYear(yil) ?? thisYear} currentWrappedOpen={isWrappedOpen(thisYear, wrappedMode)} /> : <ReadingSignIn />}
    </PageShell>
  );
}
