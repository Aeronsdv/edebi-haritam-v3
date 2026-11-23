"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Library, Plus, FolderHeart } from "lucide-react";
import { PageShell, PageHero, StickyToolbar, LiveSearch, Segmented, EmptyState, ErrorState, LoadMoreSentinel, pillBtn } from "@/components/site/kit";
import { CollectionCard, CollectionGridSkeleton, type CollectionCardData } from "@/components/site/CollectionCard";

type SortOption = "popular" | "newest" | "a-z";

const SORTS: { value: SortOption; label: string }[] = [
  { value: "popular", label: "Popüler" },
  { value: "newest", label: "Yeni" },
  { value: "a-z", label: "A–Z" },
];

interface PaginationData {
  total: number;
  currentPage: number;
  hasMore: boolean;
}

export default function PopularCollections() {
  const { data: session } = useSession();
  const [collections, setCollections] = useState<CollectionCardData[]>([]);
  const [pagination, setPagination] = useState<PaginationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("popular");
  const reqId = useRef(0);

  const load = useCallback(async (page: number, append: boolean, q: string, sort: SortOption) => {
    const id = ++reqId.current;
    append ? setLoadingMore(true) : setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ page: String(page), limit: "12", sort });
      if (q) qs.set("search", q);
      const res = await fetch(`/api/collections/popular?${qs}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      if (id !== reqId.current) return;
      setCollections((prev) => (append ? [...prev, ...(data.collections ?? [])] : data.collections ?? []));
      setPagination(data.pagination ?? null);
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
    load(1, false, search, sortBy);
  }, [search, sortBy, load]);

  return (
    <PageShell>
      <PageHero
        eyebrow="Topluluk"
        title="Koleksiyonlar"
        meta={pagination ? pagination.total.toLocaleString("tr-TR") : undefined}
        description="Okurların hazırladığı temalı listeler: bir dönemin şairleri, bir semtin yazarları, bir rafın romanları."
      >
        {session?.user && (
          <Link href="/koleksiyonlar" className={pillBtn.secondary}>
            <FolderHeart className="size-4" /> Koleksiyonlarım
          </Link>
        )}
        <Link href={session?.user ? "/koleksiyonlar/yeni" : "/api/auth/signin"} className={pillBtn.primary}>
          <Plus className="size-4" /> Oluştur
        </Link>
      </PageHero>

      <StickyToolbar>
        <LiveSearch value={search} onChange={setSearch} placeholder="Koleksiyon ara" busy={loading && !!search} />
        <Segmented layoutId="col-sort" value={sortBy} onChange={setSortBy} options={SORTS} />
      </StickyToolbar>

      {error ? (
        <ErrorState text={error} onRetry={() => load(1, false, search, sortBy)} />
      ) : loading ? (
        <CollectionGridSkeleton />
      ) : collections.length === 0 ? (
        <EmptyState icon={Library} title={search ? "Sonuç yok" : "Henüz koleksiyon yok"} text={search ? "Farklı bir kelime deneyin." : "İlk koleksiyonu siz oluşturun."} />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((c, i) => (
            <CollectionCard key={c.id} c={c} index={i % 12} href={`/koleksiyonlar/${c.id}`} />
          ))}
        </div>
      )}

      <LoadMoreSentinel
        active={!!pagination?.hasMore && !error && !loading}
        loading={loadingMore}
        onVisible={() => pagination && !loadingMore && load(pagination.currentPage + 1, true, search, sortBy)}
      />
    </PageShell>
  );
}
