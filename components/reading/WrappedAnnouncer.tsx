"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast, useToast } from "@/components/ui/use-toast";
import { WrappedStoryOverlay, storySeenKey, type WrappedStoryData } from "./WrappedStory";

const ANNOUNCED_KEY = (year: number) => `eh-wrapped-announced-${year}`;

function remember(key: string) {
  try {
    localStorage.setItem(key, "1");
  } catch {
    /* depolama kapalı */
  }
}

function seen(key: string) {
  try {
    return !!localStorage.getItem(key);
  } catch {
    return false;
  }
}

/**
 * Yıllık özet açıldığında giriş yapmış kullanıcıya renkli, süresiz bir ada bildirimi gösterir.
 * Bildirime dokununca hikâye bulunulan sayfada açılır; hikâye bitince özet sayfasına yönlendirir.
 * Kullanıcı bildirimi kapatır veya hikâyeyi açarsa bir daha gösterilmez.
 */
export default function WrappedAnnouncer() {
  const { status } = useSession();
  const router = useRouter();
  const pathname = usePathname() || "/";
  const { toasts } = useToast();
  const checked = React.useRef(false);
  const [announced, setAnnounced] = React.useState<{ year: number; toastId: string } | null>(null);
  const [story, setStory] = React.useState<WrappedStoryData | null>(null);
  const [open, setOpen] = React.useState(false);

  const openStoryRef = React.useRef<(year: number) => void>(() => {});
  const show = React.useCallback(
    (year: number) =>
      toast({
        variant: "wrapped",
        title: `${year} Edebî Yılın hazır ✨`,
        description: "Hikâyeni izlemek için dokun.",
        duration: Infinity,
        onClick: () => openStoryRef.current(year),
      }).id,
    []
  );

  const openStory = React.useCallback(async (year: number) => {
    remember(ANNOUNCED_KEY(year));
    remember(storySeenKey(year));
    try {
      // Geçici bir ağ/sunucu hatasında bir kez daha dene
      let r = await fetch(`/api/wrapped/story?year=${year}`, { cache: "no-store" }).catch(() => null);
      if (!r?.ok) r = await fetch(`/api/wrapped/story?year=${year}`, { cache: "no-store" });
      if (!r.ok) throw new Error();
      setStory(await r.json());
      setOpen(true);
    } catch {
      // Hikâye yüklenemezse doğrudan özet sayfasına git
      router.push(`/okuma/ozet/${year}`);
    }
  }, [router]);

  React.useEffect(() => {
    if (status !== "authenticated" || checked.current) return;
    // Özet sayfasında veya yönetim panelinde duyuru gösterme
    if (pathname.startsWith("/okuma/ozet") || pathname.startsWith("/admin")) return;
    checked.current = true;

    const timer = setTimeout(async () => {
      try {
        const r = await fetch("/api/wrapped", { cache: "no-store" });
        if (!r.ok) return;
        const { year, open: isOpen } = (await r.json()) as { year: number; open: boolean };
        if (!isOpen || seen(ANNOUNCED_KEY(year))) return;
        setAnnounced({ year, toastId: show(year) });
      } catch {
        /* duyuru isteğe bağlı; sessizce geç */
      }
    }, 2000);
    return () => clearTimeout(timer);
  }, [status, pathname, show]);

  React.useEffect(() => {
    openStoryRef.current = (year) => void openStory(year);
  }, [openStory]);

  React.useEffect(() => {
    if (!announced) return;
    const t = toasts.find((x) => x.id === announced.toastId);
    // Kullanıcı kapattı (veya dokunup hikâyeyi açtı): bir daha gösterme
    if (t && t.open === false) {
      remember(ANNOUNCED_KEY(announced.year));
      setAnnounced(null);
      return;
    }
    // Başka bir bildirim yerini aldıysa (ada tek bildirim gösterir), o kapanınca yeniden göster
    if (!t && !toasts.some((x) => x.open !== false)) {
      setAnnounced({ year: announced.year, toastId: show(announced.year) });
    }
  }, [toasts, announced, show]);

  const close = React.useCallback(() => setOpen(false), []);
  const finish = React.useCallback(() => {
    setOpen(false);
    if (story) router.push(`/okuma/ozet/${story.year}`);
  }, [router, story]);

  return story ? <WrappedStoryOverlay data={story} open={open} onClose={close} onFinish={finish} /> : null;
}
