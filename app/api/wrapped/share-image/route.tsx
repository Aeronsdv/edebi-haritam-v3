import { promises as fs } from "fs";
import path from "path";
import { ImageResponse } from "next/og";
import { NextRequest, NextResponse } from "next/server";
import { requireBrowserSession } from "@/lib/api-gateway/session";
import { currentYear, getReadingYear, parseYear } from "@/lib/reading";
import { WEEKDAYS_TR } from "@/lib/reading-shared";
import { getSiteYear } from "@/lib/wrapped-stats";
import { getWrappedMode, isWrappedOpen } from "@/lib/wrapped";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Instagram/WhatsApp hikâye ölçüsü (9:16)
const W = 1080;
const H = 1920;

let assetCache: Promise<{ regular: Buffer; semibold: Buffer; iconDataUri: string | null }> | null = null;
function loadAssets() {
  const dir = path.join(process.cwd(), "lib", "og-fonts");
  const iconPath = path.join(process.cwd(), "public", "icon.png");
  assetCache ??= Promise.all([
    fs.readFile(path.join(dir, "Inter-Regular.woff")),
    fs.readFile(path.join(dir, "Inter-SemiBold.woff")),
    fs.readFile(iconPath)
      .then((buf) => `data:image/png;base64,${buf.toString("base64")}`)
      .catch(() => null),
  ])
    .then(([regular, semibold, iconDataUri]) => ({ regular, semibold, iconDataUri }))
    .catch((err) => {
      assetCache = null;
      throw err;
    });
  return assetCache;
}

const nf = new Intl.NumberFormat("tr-TR");

function duration(minutes: number) {
  if (minutes < 60) return `${nf.format(minutes)} dk`;
  return `${nf.format(Math.floor(minutes / 60))} saat`;
}

function truncate(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

function sparklePath(cx: number, cy: number, r: number) {
  const inner = Math.round(r * 0.24);
  return `M ${cx} ${cy - r} Q ${cx + inner} ${cy - inner} ${cx + r} ${cy} Q ${cx + inner} ${cy + inner} ${cx} ${cy + r} Q ${cx - inner} ${cy + inner} ${cx - r} ${cy} Q ${cx - inner} ${cy - inner} ${cx} ${cy - r} Z`;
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

  try {
    const reading = await getReadingYear(user.id, year);
    const site = await getSiteYear(user.id, year, reading);
    const { regular, semibold, iconDataUri } = await loadAssets();

    const stats = [
      site.minutes > 0 && { value: duration(site.minutes), label: "sitede" },
      { value: nf.format(reading.stats.count), label: "kitap bitirdim" },
      site.artistCount > 0 && { value: nf.format(site.artistCount), label: "sanatçı gezdim" },
      site.activeDays > 0 && { value: nf.format(site.activeDays), label: "aktif gün" },
    ].filter(Boolean) as Array<{ value: string; label: string }>;

    const topListTitle =
      site.artists.length > 0
        ? "EN ÇOK GEZDİĞİM SANATÇILAR"
        : site.books.length > 0
          ? "EN ÇOK AÇTIĞIM ESERLER"
          : null;
    const topListUnit = site.artists.length > 0 ? "ziyaret" : "kez";
    const topItems = (site.artists.length > 0 ? site.artists : site.books).slice(0, 3);

    const habitParts: string[] = [];
    if (site.topHour !== null) habitParts.push(`Zirve saati ${String(site.topHour).padStart(2, "0")}:00`);
    if (site.topWeekday !== null) habitParts.push(`${WEEKDAYS_TR[site.topWeekday]} günleri`);
    if (site.longestStreak > 1) habitParts.push(`${site.longestStreak} gün seri`);
    else if (reading.stats.pages > 0) habitParts.push(`${nf.format(reading.stats.pages)} sayfa`);

    const badgeText =
      site.topPercent !== null && site.topPercent <= 50
        ? `İlk %${site.topPercent} dilimde`
        : site.longestStreak > 1
          ? `${site.longestStreak} günlük seri`
          : null;

    const image = new ImageResponse(
    (
      <div
        style={{
          width: W,
          height: H,
          display: "flex",
          flexDirection: "column",
          position: "relative",
          overflow: "hidden",
          // Gümüş-gri üstten koyu antrasit-grafit alta doğru yumuşak stüdyo ışığı
          backgroundColor: "#26282C",
          backgroundImage:
            "radial-gradient(circle at 22% 8%, rgba(212, 215, 222, 0.42) 0%, rgba(138, 141, 148, 0.22) 34%, rgba(30, 31, 35, 0) 66%), radial-gradient(circle at 82% 52%, rgba(255, 255, 255, 0.08) 0%, rgba(24, 25, 28, 0) 50%), linear-gradient(162deg, #8B8E94 0%, #585A60 28%, #2B2D32 62%, #17181B 100%)",
          color: "#FFFFFF",
          fontFamily: "Inter",
        }}
      >
        {/* Kenarlarda yanardöner (holografik sedef/krom) sıvı formlar + 4 köşeli beyaz parıltılar */}
        <svg
          width={W}
          height={H}
          viewBox={`0 0 ${W} ${H}`}
          style={{ position: "absolute", top: 0, left: 0 }}
        >
          <defs>
            {/* Yanardöner sedef/krom yüzey gradyanları */}
            <linearGradient id="pearlA" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#A5F3FC" />
              <stop offset="22%" stopColor="#6366F1" />
              <stop offset="48%" stopColor="#E9D5FF" />
              <stop offset="72%" stopColor="#F5B7D2" />
              <stop offset="90%" stopColor="#D1FAE5" />
              <stop offset="100%" stopColor="#FFFFFF" />
            </linearGradient>

            <linearGradient id="pearlB" x1="15%" y1="5%" x2="85%" y2="95%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="24%" stopColor="#D8B4FE" />
              <stop offset="48%" stopColor="#7E6B8F" />
              <stop offset="74%" stopColor="#FBCFE8" />
              <stop offset="92%" stopColor="#A7F3D0" />
              <stop offset="100%" stopColor="#E0F2FE" />
            </linearGradient>

            <linearGradient id="pearlRim" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <stop offset="35%" stopColor="#BAE6FD" stopOpacity="0.85" />
              <stop offset="70%" stopColor="#F5D0FE" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#A7F3D0" stopOpacity="0.9" />
            </linearGradient>

            <radialGradient id="pearlCore" cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
              <stop offset="28%" stopColor="#F3E8FF" stopOpacity="0.62" />
              <stop offset="62%" stopColor="#5B4D6B" stopOpacity="0.58" />
              <stop offset="88%" stopColor="#99F6E4" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.85" />
            </radialGradient>

            <radialGradient id="pearlShadow" cx="55%" cy="62%" r="55%">
              <stop offset="0%" stopColor="#3B2F4A" stopOpacity="0.55" />
              <stop offset="65%" stopColor="#7C5E87" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* 1. Üst Sağ Yanardöner Sıvı Form */}
          <path
            d="M 855 -40 C 825 90, 885 265, 968 355 C 1020 412, 1085 385, 1130 330 L 1130 -40 Z"
            fill="url(#pearlA)"
            stroke="url(#pearlRim)"
            strokeWidth="7"
          />
          <path
            d="M 885 -25 C 865 88, 912 242, 978 318 C 1018 362, 1068 345, 1110 295 L 1110 -25 Z"
            fill="url(#pearlCore)"
          />
          <path
            d="M 920 120 C 945 78, 1002 68, 1040 112 C 1062 140, 1045 225, 995 258 C 948 288, 898 165, 920 120 Z"
            fill="url(#pearlShadow)"
          />
          <path
            d="M 882 40 C 874 128, 902 225, 956 298"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="6"
            strokeLinecap="round"
            strokeOpacity="0.72"
          />

          {/* 2. Sol Üst-Orta Yanardöner Sıvı Form */}
          <path
            d="M -35 168 C 72 195, 162 325, 198 438 C 232 544, 178 632, 82 642 C 25 648, -12 652, -35 662 Z"
            fill="url(#pearlB)"
            stroke="url(#pearlRim)"
            strokeWidth="7"
          />
          <path
            d="M -25 202 C 58 228, 134 340, 166 442 C 194 528, 152 602, 74 612 C 26 618, -4 622, -25 630 Z"
            fill="url(#pearlCore)"
          />
          <path
            d="M 22 330 C 66 348, 115 415, 122 485 C 128 538, 72 568, 22 542 C -12 524, -14 314, 22 330 Z"
            fill="url(#pearlShadow)"
          />
          <path
            d="M 8 222 C 62 260, 118 345, 148 432"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="8"
            strokeLinecap="round"
            strokeOpacity="0.82"
          />

          {/* 3. Sağ Alt-Orta Yanardöner Sıvı Form */}
          <path
            d="M 1115 1170 C 1012 1142, 896 1168, 868 1258 C 844 1338, 916 1412, 922 1498 C 928 1582, 985 1658, 1085 1648 L 1115 1640 Z"
            fill="url(#pearlB)"
            stroke="url(#pearlRim)"
            strokeWidth="7"
          />
          <path
            d="M 1098 1196 C 1014 1175, 920 1198, 898 1272 C 878 1338, 940 1405, 946 1484 C 952 1554, 1000 1618, 1084 1612 L 1098 1606 Z"
            fill="url(#pearlCore)"
          />
          <path
            d="M 946 1282 C 986 1256, 1046 1286, 1054 1358 C 1062 1425, 1030 1528, 984 1524 C 942 1520, 912 1304, 946 1282 Z"
            fill="url(#pearlShadow)"
          />
          <path
            d="M 910 1252 C 935 1210, 996 1194, 1056 1208"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="7"
            strokeLinecap="round"
            strokeOpacity="0.78"
          />

          {/* 4. Sol Alt Köşe Yanardöner Sıvı Form */}
          <path
            d="M -30 1730 C 46 1746, 100 1796, 178 1824 C 242 1846, 276 1890, 270 1955 L -30 1955 Z"
            fill="url(#pearlA)"
            stroke="url(#pearlRim)"
            strokeWidth="7"
          />
          <path
            d="M -20 1756 C 40 1770, 88 1814, 158 1840 C 212 1858, 242 1898, 238 1948 L -20 1948 Z"
            fill="url(#pearlCore)"
          />
          <path
            d="M 8 1776 C 54 1796, 98 1836, 156 1856"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="6"
            strokeLinecap="round"
            strokeOpacity="0.8"
          />

          {/* Referanstaki gibi zarif 4 köşeli beyaz parıltılar (kart kenarlarından uzak boş alanlarda) */}
          <path d={sparklePath(252, 186, 22)} fill="#FFFFFF" opacity="0.95" />
          <path d={sparklePath(936, 442, 22)} fill="#FFFFFF" opacity="0.92" />
          <path d={sparklePath(156, 1615, 20)} fill="#FFFFFF" opacity="0.9" />
          <path d={sparklePath(918, 1715, 20)} fill="#FFFFFF" opacity="0.9" />
        </svg>

        {/* Ana İçerik Katmanı */}
        <div
          style={{
            position: "relative",
            display: "flex",
            flexDirection: "column",
            width: "100%",
            height: "100%",
            padding: "76px 84px 68px",
          }}
        >
          {/* Üst Bar */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center" }}>
              {iconDataUri ? (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 48,
                    height: 48,
                    borderRadius: 14,
                    backgroundColor: "rgba(255,255,255,0.14)",
                    border: "1px solid rgba(255,255,255,0.28)",
                    marginRight: 16,
                    overflow: "hidden",
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={iconDataUri} alt="" width={34} height={34} style={{ borderRadius: 8 }} />
                </div>
              ) : null}
              <span
                style={{
                  fontSize: 28,
                  fontWeight: 600,
                  letterSpacing: "0.08em",
                  color: "#FFFFFF",
                }}
              >
                #EDEBÎYILIM
              </span>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                borderRadius: 999,
                backgroundColor: "rgba(18, 19, 23, 0.42)",
                border: "1px solid rgba(255,255,255,0.24)",
                padding: "9px 22px",
                fontSize: 23,
                fontWeight: 600,
                letterSpacing: "0.06em",
                color: "rgba(255,255,255,0.92)",
              }}
            >
              {year} ÖZET
            </div>
          </div>

          {/* Başlık */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", marginTop: 72 }}>
            {user.name && (
              <span style={{ fontSize: 34, fontWeight: 400, color: "rgba(255,255,255,0.82)", letterSpacing: "0.01em" }}>
                {truncate(user.name, 28)}
              </span>
            )}
            <span
              style={{
                marginTop: 10,
                fontSize: 124,
                fontWeight: 600,
                lineHeight: 0.94,
                letterSpacing: "-0.05em",
                color: "#FFFFFF",
              }}
            >
              {year}
            </span>
            <span
              style={{
                marginTop: 8,
                fontSize: 84,
                fontWeight: 600,
                lineHeight: 1.02,
                letterSpacing: "-0.035em",
                color: "#FFFFFF",
              }}
            >
              Edebî Yılım
            </span>
          </div>

          {/* Merkez Cam Panel (Referanstaki merkez odak hissi) */}
          <div
            style={{
              marginTop: 48,
              display: "flex",
              flexDirection: "column",
              borderRadius: 42,
              padding: "36px 38px",
              backgroundColor: "rgba(20, 21, 26, 0.58)",
              backgroundImage:
                "linear-gradient(155deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.04) 48%, rgba(20,21,26,0.52) 100%)",
              border: "2px solid rgba(255,255,255,0.28)",
              boxShadow: "0 28px 70px rgba(0, 0, 0, 0.42)",
            }}
          >
            {/* Edebî Kişilik */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                borderRadius: 28,
                padding: "30px 32px",
                backgroundColor: "rgba(255,255,255,0.07)",
                backgroundImage:
                  "linear-gradient(135deg, rgba(233, 213, 255, 0.16) 0%, rgba(251, 207, 232, 0.11) 50%, rgba(167, 243, 208, 0.12) 100%)",
                border: "1px solid rgba(255,255,255,0.2)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span
                  style={{
                    fontSize: 21,
                    fontWeight: 600,
                    letterSpacing: "0.14em",
                    color: "#F3E8FF",
                  }}
                >
                  EDEBÎ KİŞİLİK
                </span>

                {badgeText && (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      borderRadius: 999,
                      backgroundColor: "rgba(255,255,255,0.16)",
                      border: "1px solid rgba(255,255,255,0.25)",
                      padding: "6px 18px",
                      fontSize: 20,
                      fontWeight: 600,
                      color: "#FFFFFF",
                    }}
                  >
                    {badgeText}
                  </div>
                )}
              </div>

              <span
                style={{
                  marginTop: 16,
                  fontSize: 52,
                  fontWeight: 600,
                  lineHeight: 1.12,
                  letterSpacing: "-0.03em",
                  color: "#FFFFFF",
                }}
              >
                {site.persona.name}
              </span>

              <span
                style={{
                  marginTop: 12,
                  fontSize: 24,
                  fontWeight: 400,
                  lineHeight: 1.42,
                  color: "rgba(255,255,255,0.78)",
                }}
              >
                {truncate(site.persona.text, 136)}
              </span>
            </div>

            {/* 2×2 İstatistikler */}
            <div
              style={{
                marginTop: 24,
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
              }}
            >
              {stats.map((s, idx) => {
                const isFullRow = stats.length === 1 || (stats.length === 3 && idx === 2);
                return (
                  <div
                    key={s.label}
                    style={{
                      width: isFullRow ? "100%" : 404,
                      marginBottom: 20,
                      display: "flex",
                      flexDirection: "column",
                      borderRadius: 24,
                      padding: "26px 28px",
                      backgroundColor: "rgba(255,255,255,0.06)",
                      border: "1px solid rgba(255,255,255,0.14)",
                    }}
                  >
                    <span
                      style={{
                        fontSize: 60,
                        fontWeight: 600,
                        lineHeight: 1.0,
                        letterSpacing: "-0.04em",
                        color: "#FFFFFF",
                      }}
                    >
                      {s.value}
                    </span>
                    <span
                      style={{
                        marginTop: 10,
                        fontSize: 25,
                        fontWeight: 400,
                        color: "rgba(255,255,255,0.68)",
                      }}
                    >
                      {s.label}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* En Çok Gezilen Sanatçılar / Açılan Eserler */}
            {topListTitle && topItems.length > 0 && (
              <div
                style={{
                  marginTop: 4,
                  display: "flex",
                  flexDirection: "column",
                  borderRadius: 26,
                  padding: "26px 30px",
                  backgroundColor: "rgba(255,255,255,0.05)",
                  border: "1px solid rgba(255,255,255,0.14)",
                }}
              >
                <span
                  style={{
                    fontSize: 20,
                    fontWeight: 600,
                    letterSpacing: "0.13em",
                    color: "rgba(255,255,255,0.62)",
                    marginBottom: 10,
                  }}
                >
                  {topListTitle}
                </span>

                {topItems.map((item, i) => (
                  <div
                    key={item.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      paddingTop: 16,
                      paddingBottom: i === topItems.length - 1 ? 2 : 16,
                      borderBottom: i === topItems.length - 1 ? "none" : "1px solid rgba(255,255,255,0.1)",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center" }}>
                      <span
                        style={{
                          width: 44,
                          fontSize: 32,
                          fontWeight: 600,
                          color: i === 0 ? "#F3E8FF" : "rgba(255,255,255,0.44)",
                        }}
                      >
                        {i + 1}
                      </span>
                      <span
                        style={{
                          fontSize: i === 0 ? 37 : 34,
                          fontWeight: 600,
                          letterSpacing: "-0.02em",
                          color: "#FFFFFF",
                        }}
                      >
                        {truncate(item.name, 22)}
                      </span>
                    </div>

                    <span
                      style={{
                        fontSize: 22,
                        fontWeight: 400,
                        color: "rgba(255,255,255,0.58)",
                      }}
                    >
                      {nf.format(item.count)} {topListUnit}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Alt Bilgi & İmza */}
          <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", alignItems: "center" }}>
            {habitParts.length > 0 && (
              <span
                style={{
                  marginBottom: 24,
                  fontSize: 23,
                  fontWeight: 400,
                  color: "rgba(255,255,255,0.68)",
                }}
              >
                {habitParts.join("  ·  ")}
              </span>
            )}

            <div
              style={{
                width: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                paddingTop: 22,
                borderTop: "1px solid rgba(255,255,255,0.14)",
                fontSize: 27,
                fontWeight: 600,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  borderRadius: 999,
                  backgroundColor: "rgba(18, 19, 23, 0.56)",
                  border: "1px solid rgba(255,255,255,0.16)",
                  padding: "8px 22px",
                  color: "rgba(255,255,255,0.92)",
                }}
              >
                edebiharitam.com
              </div>
              <span style={{ color: "#FFFFFF", letterSpacing: "0.06em" }}>{year} ÖZET</span>
            </div>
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

    const png = await image.arrayBuffer();
    return new NextResponse(png, {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Content-Length": String(png.byteLength),
        "Content-Disposition": `inline; filename="edebi-yilim-${year}.png"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    console.error("[wrapped/share-image] görsel oluşturma hatası:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Görsel oluşturulurken sunucu hatası oluştu." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
