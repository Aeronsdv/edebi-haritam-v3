import { NextRequest, NextResponse } from "next/server";

interface GifItem {
  id: string;
  title: string;
  url: string;
  previewUrl: string;
  width?: number;
  height?: number;
}

// Curated high quality GIF library with categories
const CURATED_GIFS: Record<string, GifItem[]> = {
  edebiyat: [
    {
      id: "lit-1",
      title: "Kitap Okuyan",
      url: "https://media.giphy.com/media/13HgwGsXF0aiGY/giphy.gif",
      previewUrl: "https://media.giphy.com/media/13HgwGsXF0aiGY/200w.gif",
    },
    {
      id: "lit-2",
      title: "Gece Kitap Okuma",
      url: "https://media.giphy.com/media/MDJ9IbxxvDUQM/giphy.gif",
      previewUrl: "https://media.giphy.com/media/MDJ9IbxxvDUQM/200w.gif",
    },
    {
      id: "lit-3",
      title: "Kütüphane",
      url: "https://media.giphy.com/media/3oKIPnAiaMCws8nOsE/giphy.gif",
      previewUrl: "https://media.giphy.com/media/3oKIPnAiaMCws8nOsE/200w.gif",
    },
    {
      id: "lit-4",
      title: "Daktilo Yazma",
      url: "https://media.giphy.com/media/LmN8OYiY4m0X85K0Zz/giphy.gif",
      previewUrl: "https://media.giphy.com/media/LmN8OYiY4m0X85K0Zz/200w.gif",
    },
    {
      id: "lit-5",
      title: "Kahve & Kitap",
      url: "https://media.giphy.com/media/3o85xGocUH8RYoDKKs/giphy.gif",
      previewUrl: "https://media.giphy.com/media/3o85xGocUH8RYoDKKs/200w.gif",
    },
    {
      id: "lit-6",
      title: "Sayfa Çevirme",
      url: "https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/giphy.gif",
      previewUrl: "https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/200w.gif",
    },
  ],
  alkis: [
    {
      id: "cl-1",
      title: "Ayakta Alkış",
      url: "https://media.giphy.com/media/ytTYwIlbD1FBu/giphy.gif",
      previewUrl: "https://media.giphy.com/media/ytTYwIlbD1FBu/200w.gif",
    },
    {
      id: "cl-2",
      title: "Harika Alkış",
      url: "https://media.giphy.com/media/nbvFVPiEiJH6h44Px5/giphy.gif",
      previewUrl: "https://media.giphy.com/media/nbvFVPiEiJH6h44Px5/200w.gif",
    },
    {
      id: "cl-3",
      title: "Büyük Tebrik",
      url: "https://media.giphy.com/media/fnK0jeA8vIh2QLq3IZ/giphy.gif",
      previewUrl: "https://media.giphy.com/media/fnK0jeA8vIh2QLq3IZ/200w.gif",
    },
    {
      id: "cl-4",
      title: "Bravo",
      url: "https://media.giphy.com/media/g9582DNuQppxC/giphy.gif",
      previewUrl: "https://media.giphy.com/media/g9582DNuQppxC/200w.gif",
    },
  ],
  dusunce: [
    {
      id: "th-1",
      title: "Derin Düşünce",
      url: "https://media.giphy.com/media/a5viI92PAF89q/giphy.gif",
      previewUrl: "https://media.giphy.com/media/a5viI92PAF89q/200w.gif",
    },
    {
      id: "th-2",
      title: "Fikir",
      url: "https://media.giphy.com/media/26ufdipQqU2lhNA4g/giphy.gif",
      previewUrl: "https://media.giphy.com/media/26ufdipQqU2lhNA4g/200w.gif",
    },
    {
      id: "th-3",
      title: "Meraklı",
      url: "https://media.giphy.com/media/3o7buirYcmVjcTS13i/giphy.gif",
      previewUrl: "https://media.giphy.com/media/3o7buirYcmVjcTS13i/200w.gif",
    },
    {
      id: "th-4",
      title: "İlham Geldi",
      url: "https://media.giphy.com/media/3o7TKSjRrfIPjeiVyM/giphy.gif",
      previewUrl: "https://media.giphy.com/media/3o7TKSjRrfIPjeiVyM/200w.gif",
    },
  ],
  kutlama: [
    {
      id: "cel-1",
      title: "Konfeti & Kutlama",
      url: "https://media.giphy.com/media/artj92V8o75VPL7AeQ/giphy.gif",
      previewUrl: "https://media.giphy.com/media/artj92V8o75VPL7AeQ/200w.gif",
    },
    {
      id: "cel-2",
      title: "Dans & Sevinç",
      url: "https://media.giphy.com/media/DhstvI455Y0sE/giphy.gif",
      previewUrl: "https://media.giphy.com/media/DhstvI455Y0sE/200w.gif",
    },
    {
      id: "cel-3",
      title: "Kadehler",
      url: "https://media.giphy.com/media/GCLlQnV7dXZ2E/giphy.gif",
      previewUrl: "https://media.giphy.com/media/GCLlQnV7dXZ2E/200w.gif",
    },
  ],
  komik: [
    {
      id: "fun-1",
      title: "Kahkaha",
      url: "https://media.giphy.com/media/10JhviFuU2gWD6/giphy.gif",
      previewUrl: "https://media.giphy.com/media/10JhviFuU2gWD6/200w.gif",
    },
    {
      id: "fun-2",
      title: "Tebessüm",
      url: "https://media.giphy.com/media/l3fQf1OEAq0iri9RC/giphy.gif",
      previewUrl: "https://media.giphy.com/media/l3fQf1OEAq0iri9RC/200w.gif",
    },
    {
      id: "fun-3",
      title: "Şaşkın Kedi",
      url: "https://media.giphy.com/media/mlvseq9yvZhba/giphy.gif",
      previewUrl: "https://media.giphy.com/media/mlvseq9yvZhba/200w.gif",
    },
  ],
  selam: [
    {
      id: "hi-1",
      title: "El Sallama",
      url: "https://media.giphy.com/media/mG1uA7JnuAZqbWV44g/giphy.gif",
      previewUrl: "https://media.giphy.com/media/mG1uA7JnuAZqbWV44g/200w.gif",
    },
    {
      id: "hi-2",
      title: "Hoş Geldiniz",
      url: "https://media.giphy.com/media/dzaUX7CAG0Ihi/giphy.gif",
      previewUrl: "https://media.giphy.com/media/dzaUX7CAG0Ihi/200w.gif",
    },
  ],
};

const CATEGORY_SEARCH_TERMS: Record<string, string> = {
  edebiyat: "books reading literature",
  alkis: "applause clapping bravo",
  dusunce: "thinking ponder hmm",
  kutlama: "celebration party confetti",
  komik: "funny laughter LOL",
  selam: "hello wave hi",
};

const ALL_CURATED = Object.values(CURATED_GIFS).flat();

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q")?.trim() || "";
    const category = searchParams.get("category")?.trim().toLowerCase() || "";
    const limit = Math.min(Number(searchParams.get("limit")) || 24, 50);

    const giphyApiKey = process.env.GIPHY_API_KEY?.trim();
    const tenorApiKey = process.env.TENOR_API_KEY?.trim();

    // 1. If Giphy API Key is configured, fetch from Giphy
    if (giphyApiKey) {
      try {
        const searchTerm = query || (category ? CATEGORY_SEARCH_TERMS[category] || category : "");
        const endpoint = searchTerm
          ? `https://api.giphy.com/v1/gifs/search?api_key=${encodeURIComponent(giphyApiKey)}&q=${encodeURIComponent(searchTerm)}&limit=${limit}&rating=g&lang=tr`
          : `https://api.giphy.com/v1/gifs/trending?api_key=${encodeURIComponent(giphyApiKey)}&limit=${limit}&rating=g`;

        const res = await fetch(endpoint, { next: { revalidate: 1800 } });
        if (res.ok) {
          const json = await res.json();
          const items: GifItem[] = (json.data || []).map((item: any) => ({
            id: item.id,
            title: item.title || "GIF",
            url: item.images?.downsized_medium?.url || item.images?.original?.url || item.images?.fixed_height?.url,
            previewUrl: item.images?.fixed_height_small?.url || item.images?.fixed_height?.url || item.images?.preview_gif?.url,
            width: item.images?.fixed_height?.width ? Number(item.images.fixed_height.width) : undefined,
            height: item.images?.fixed_height?.height ? Number(item.images.fixed_height.height) : undefined,
          }));
          if (items.length > 0) {
            return NextResponse.json({ gifs: items, source: "giphy" });
          }
        } else {
          console.warn("Giphy API responded with status:", res.status);
        }
      } catch (err) {
        console.error("Giphy API fetch failed, falling back:", err);
      }
    }

    // 2. If Tenor API Key is configured, fetch from Tenor
    if (tenorApiKey) {
      try {
        const searchTerm = query || (category ? CATEGORY_SEARCH_TERMS[category] || category : "");
        const endpoint = searchTerm
          ? `https://tenor.googleapis.com/v2/search?q=${encodeURIComponent(searchTerm)}&key=${encodeURIComponent(tenorApiKey)}&limit=${limit}&media_filter=gif,tinygif`
          : `https://tenor.googleapis.com/v2/featured?key=${encodeURIComponent(tenorApiKey)}&limit=${limit}&media_filter=gif,tinygif`;

        const res = await fetch(endpoint, { next: { revalidate: 1800 } });
        if (res.ok) {
          const json = await res.json();
          const items: GifItem[] = (json.results || []).map((item: any) => {
            const media = item.media_formats || {};
            return {
              id: item.id,
              title: item.content_description || "GIF",
              url: media.gif?.url || media.mediumgif?.url || media.tinygif?.url,
              previewUrl: media.tinygif?.url || media.gif?.url,
              width: media.tinygif?.dims?.[0],
              height: media.tinygif?.dims?.[1],
            };
          });
          if (items.length > 0) {
            return NextResponse.json({ gifs: items, source: "tenor" });
          }
        }
      } catch (err) {
        console.error("Tenor API fetch failed, falling back:", err);
      }
    }

    // 3. Fallback / Built-in curated search
    if (category && CURATED_GIFS[category]) {
      return NextResponse.json({ gifs: CURATED_GIFS[category], source: "curated" });
    }

    if (query) {
      const q = query.toLowerCase();
      // Match in curated
      const matched = ALL_CURATED.filter((g) => g.title.toLowerCase().includes(q));
      if (matched.length > 0) {
        return NextResponse.json({ gifs: matched.slice(0, limit), source: "curated" });
      }
    }

    return NextResponse.json({ gifs: ALL_CURATED.slice(0, limit), source: "curated" });
  } catch (error) {
    console.error("GIFs route error:", error);
    return NextResponse.json({ gifs: ALL_CURATED, source: "curated" });
  }
}
