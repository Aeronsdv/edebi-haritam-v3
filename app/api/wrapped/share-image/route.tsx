import { promises as fs } from "fs";
import path from "path";
import { ImageResponse } from "next/og";
import { NextRequest, NextResponse } from "next/server";
import { requireBrowserSession } from "@/lib/api-gateway/session";
import { currentYear, getReadingYear, parseYear } from "@/lib/reading";
import { getSiteYear } from "@/lib/wrapped-stats";
import { getWrappedMode, isWrappedOpen } from "@/lib/wrapped";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Instagram/WhatsApp hikâyesi boyutu
const W = 1080;
const H = 1920;

let fontCache: Promise<[Buffer, Buffer]> | null = null;
function fonts() {
  const dir = path.join(process.cwd(), "lib", "og-fonts");
  fontCache ??= Promise.all([fs.readFile(path.join(dir, "Inter-Regular.woff")), fs.readFile(path.join(dir, "Inter-SemiBold.woff"))]);
  return fontCache;
}

const nf = new Intl.NumberFormat("tr-TR");

function duration(minutes: number) {
  if (minutes < 60) return `${nf.format(minutes)} dk`;
  return `${nf.format(Math.floor(minutes / 60))} saat`;
}

/**
 * Yıllık özet paylaşım kartı (1080×1920 PNG): GET /api/wrapped/share-image?year=2026
 * Yalnızca kullanıcının kendi özeti üretilir; özet kapalıysa yalnızca adminler (önizleme) alabilir.
 */
export async function GET(request: NextRequest) {
  const auth = await requireBrowserSession();
  if (auth.error) return auth.error;
  const { user } = auth.session;

  const year = parseYear(request.nextUrl.searchParams.get("year") ?? currentYear());
  if (!year) return NextResponse.json({ error: "Geçersiz yıl." }, { status: 400 });
  if (!isWrappedOpen(year, await getWrappedMode()) && !user.isAdmin) {
    return NextResponse.json({ error: "Yıllık özet henüz açılmadı." }, { status: 403 });
  }

  const reading = await getReadingYear(user.id, year);
  const site = await getSiteYear(user.id, year, reading);
  const [regular, semibold] = await fonts();

  const stats = [
    site.minutes > 0 && { value: duration(site.minutes), label: "sitede" },
    { value: nf.format(reading.stats.count), label: "kitap bitirdim" },
    site.artistCount > 0 && { value: nf.format(site.artistCount), label: "sanatçı gezdim" },
    site.activeDays > 0 && { value: nf.format(site.activeDays), label: "aktif gün" },
  ].filter(Boolean) as Array<{ value: string; label: string }>;

  return new ImageResponse(
    (
      // Satori gradyan ve bulanıklık sınıflarını desteklemez: zemin düz mor, üzerinde Wrapped tarzı renkli şekiller
      <div tw="relative flex h-full w-full flex-col overflow-hidden bg-violet-700 px-24 py-28 text-white">
        <div tw="absolute -left-[320px] -top-[320px] h-[1000px] w-[1000px] rounded-full bg-fuchsia-500" />
        <div tw="absolute -right-[360px] -bottom-[360px] h-[1100px] w-[1100px] rounded-full bg-blue-600" />
        <div tw="absolute right-[96px] top-[1000px] h-[160px] w-[160px] rounded-full bg-amber-400" />
        <div tw="relative flex h-full w-full flex-col">
          <div tw="flex items-center justify-between text-[34px] text-white/80">
            <span>Edebî Haritam</span>
            <span>{year}</span>
          </div>

          <div tw="mt-24 flex flex-col">
            {user.name && <span tw="text-[46px] text-white/80">{user.name}</span>}
            <span tw="mt-2 text-[128px] font-semibold leading-none tracking-tight">{year}</span>
            <span tw="text-[104px] font-semibold leading-none tracking-tight">Edebî Yılım</span>
          </div>

          <div tw="mt-16 flex flex-col rounded-[48px] bg-white/15 px-12 py-10">
            <span tw="text-[30px] uppercase tracking-widest text-white/70">Edebî kişilik</span>
            <span tw="mt-3 text-[64px] font-semibold leading-tight">{site.persona.name}</span>
          </div>

          <div tw="mt-12 flex flex-wrap">
            {stats.map((s) => (
              <div key={s.label} tw="mb-10 flex w-1/2 flex-col">
                <span tw="text-[76px] font-semibold leading-none">{s.value}</span>
                <span tw="mt-3 text-[32px] text-white/75">{s.label}</span>
              </div>
            ))}
          </div>

          {site.artists.length > 0 && (
            <div tw="mt-4 flex flex-col">
              <span tw="text-[30px] uppercase tracking-widest text-white/70">En çok gezdiğim sanatçılar</span>
              {site.artists.slice(0, 3).map((a, i) => (
                <div key={a.id} tw="mt-6 flex items-center">
                  <span tw="w-16 text-[54px] font-semibold text-white/60">{i + 1}</span>
                  <span tw="text-[54px] font-semibold">{a.name}</span>
                </div>
              ))}
            </div>
          )}

          <div tw="mt-auto flex items-center justify-between text-[32px] text-white/80">
            <span>edebiharitam.com</span>
            <span>#EdebîYılım</span>
          </div>
        </div>
      </div>
    ),
    {
      width: W,
      height: H,
      fonts: [
        { name: "Inter", data: regular, weight: 400, style: "normal" },
        { name: "Inter", data: semibold, weight: 600, style: "normal" },
      ],
      headers: { "Cache-Control": "private, no-store" },
    }
  );
}
