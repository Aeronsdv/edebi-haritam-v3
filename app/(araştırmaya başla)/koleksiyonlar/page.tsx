"use client";

import { useSession } from "next-auth/react";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Library, Plus, Compass } from "lucide-react";
import { PageShell, PageHero, StickyToolbar, LiveSearch, EmptyState, ErrorState, LoadMoreSentinel, pillBtn } from "@/components/site/kit";
import { CollectionCard, CollectionGridSkeleton, type CollectionCardData } from "@/components/site/CollectionCard";

export default function CollectionsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [collections, setCollections] = useState<CollectionCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState({ page: 1, hasMore: false, totalCount: 0 });
  const reqId = useRef(0);

  const load = useCallback(async (page: number, append: boolean, q: string) => {
    const id = ++reqId.current;
    append ? setLoadingMore(true) : setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ page: String(page), limit: "12" });
      if (q) qs.set("search", q);
      const res = await fetch(`/api/collections?${qs}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      if (id !== reqId.current) return;
      setCollections((prev) => (append ? [...prev, ...data.collections] : data.collections));
      setPagination({ page: data.pagination.page, hasMore: data.pagination.hasMore, totalCount: data.pagination.totalCount });
    } catch {
      if (id === reqId.current) setError("Koleksiyonlar yüklenemedi.");
    } finally {
      if (id === reqId.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, []);

  useEffect(() => {
    if (status === "loading") return;
    if (!session?.user?.id) {
      router.replace("/koleksiyonlar/kesfet");
      return;
    }
    load(1, false, search);
  }, [status, session?.user?.id, search, load, router]);

  return (
    <PageShell>
      <PageHero
        eyebrow="Kişisel"
        title="Koleksiyonlarım"
        meta={!loading && pagination.totalCount ? pagination.totalCount.toLocaleString("tr-TR") : undefined}
        description="Sanatçıları, eserleri ve rotaları kendi temalarınızda toplayın."
      >
        <Link href="/koleksiyonlar/kesfet" className={pillBtn.secondary}>
          <Compass className="size-4" /> Keşfet
        </Link>
        <Link href="/koleksiyonlar/yeni" className={pillBtn.primary}>
          <Plus className="size-4" /> Yeni koleksiyon
        </Link>
      </PageHero>

      {(pagination.totalCount > 6 || search) && (
        <StickyToolbar>
          <LiveSearch value={search} onChange={setSearch} placeholder="Koleksiyonlarımda ara" busy={loading && !!search} />
        </StickyToolbar>
      )}

      {error ? (
        <ErrorState text={error} onRetry={() => load(1, false, search)} />
      ) : status === "loading" || loading ? (
        <CollectionGridSkeleton />
      ) : collections.length === 0 ? (
        <EmptyState
          icon={Library}
          title={search ? "Sonuç yok" : "İlk koleksiyonunuzu oluşturun"}
          text={search ? "Farklı bir kelime deneyin." : "Sevdiğiniz sanatçıları, eserleri ve rotaları bir araya getirip paylaşın."}
          action={
            !search && (
              <Link href="/koleksiyonlar/yeni" className={pillBtn.accent}>
                <Plus className="size-4" /> Koleksiyon oluştur
              </Link>
            )
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((c, i) => (
            <CollectionCard key={c.id} c={c} index={i % 12} href={`/koleksiyonlar/${c.id}/duzenle`} editable />
          ))}
        </div>
      )}

      <LoadMoreSentinel active={pagination.hasMore && !error && !loading} loading={loadingMore} onVisible={() => !loadingMore && load(pagination.page + 1, true, search)} />
    </PageShell>
  );
}
