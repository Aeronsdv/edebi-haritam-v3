import { NextRequest, NextResponse } from "next/server"
import {
  IYZICO_CONSTANTS,
  retrieveCheckoutForm,
  type CheckoutFormRetrieveResult,
} from "@/lib/test/iyzico"

export const dynamic = "force-dynamic"

function renderHtmlResponse({
  title,
  message,
  redirectUrl,
  seconds = 5,
}: {
  title: string
  message: string
  redirectUrl: string
  seconds?: number
}) {
  const safeRedirectUrl = redirectUrl.replace(/"/g, "&quot;")

  return `<!DOCTYPE html>
<html lang="tr">
  <head>
    <meta charset="utf-8" />
    <title>${title}</title>
    <meta
      http-equiv="refresh"
      content="${seconds};url=${safeRedirectUrl}"
    />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      :root {
        color-scheme: light dark;
      }
      body {
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        min-height: 100vh;
        margin: 0;
        display: grid;
        place-items: center;
        background: #f6f6f6;
      }
      .card {
        max-width: 32rem;
        padding: 3rem 2.5rem;
        border-radius: 1.5rem;
        background: #ffffff;
        box-shadow: 0 20px 50px -25px rgba(15, 23, 42, 0.35);
        text-align: center;
      }
      h1 {
        font-size: clamp(2rem, 4vw, 2.6rem);
        margin-bottom: 1rem;
        color: #111827;
      }
      p {
        font-size: 1rem;
        color: #4b5563;
        line-height: 1.65;
        margin-bottom: 2rem;
      }
      .redirect {
        font-size: 0.9rem;
        color: #6b7280;
      }
      a {
        color: #2563eb;
        text-decoration: none;
      }
      @media (prefers-color-scheme: dark) {
        body {
          background: #020617;
        }
        .card {
          background: #0f172a;
          box-shadow: 0 20px 40px -20px rgba(148, 163, 184, 0.35);
        }
        h1 {
          color: #f8fafc;
        }
        p {
          color: #cbd5f5;
        }
        .redirect {
          color: #94a3b8;
        }
        a {
          color: #60a5fa;
        }
      }
    </style>
  </head>
  <body>
    <main class="card">
      <h1>${title}</h1>
      <p>${message}</p>
      <p class="redirect">
        ${seconds} saniye içinde otomatik olarak yönlendirileceksiniz.
        Eğer yönlendirme gerçekleşmezse <a href="${safeRedirectUrl}">buraya tıklayın</a>.
      </p>
    </main>
    <script>
      setTimeout(function () {
        window.location.href = "${safeRedirectUrl}";
      }, ${seconds} * 1000);
    </script>
  </body>
</html>`
}

async function extractToken(req: NextRequest) {
  const contentType = req.headers.get("content-type") ?? ""

  if (contentType.includes("application/json")) {
    const data = await req.json().catch(() => null)
    if (data && typeof data.token === "string") {
      return data.token
    }
  }

  if (contentType.includes("application/x-www-form-urlencoded")) {
    const formData = await req.formData()
    const token = formData.get("token")
    if (typeof token === "string") {
      return token
    }
  }

  const textBody = await req.text().catch(() => "")
  const tokenMatch = textBody.match(/token=([^&\s]+)/)
  if (tokenMatch?.[1]) {
    return decodeURIComponent(tokenMatch[1])
  }

  return null
}

export async function POST(req: NextRequest) {
  try {
    const token = await extractToken(req)

    if (!token) {
      return NextResponse.json({ error: "Iyzico token bulunamadı." }, { status: 400 })
    }

    const result: CheckoutFormRetrieveResult = await retrieveCheckoutForm(
      token,
      IYZICO_CONSTANTS.LOCALE.TR
    )

    if (!result || result.status !== "success") {
      const accept = req.headers.get("accept") ?? ""
      const wantsJson = accept.includes("application/json")

      if (wantsJson) {
        return NextResponse.json(
          { error: result?.errorMessage ?? "Ödeme doğrulanamadı.", details: result },
          { status: 400 }
        )
      }

      const baseUrl =
        process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ?? "http://localhost:3000"
      const html = renderHtmlResponse({
        title: "Ödeme Başarısız",
        message:
          "Maalesef ödemeniz doğrulanamadı. Lütfen tekrar deneyin veya destek ekibiyle iletişime geçin.",
        redirectUrl: `${baseUrl}/test`,
        seconds: 8,
      })

      return new NextResponse(html, {
        status: 400,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
        },
      })
    }

    const accept = req.headers.get("accept") ?? ""
    const wantsJson = accept.includes("application/json")

    if (wantsJson) {
      return NextResponse.json({
        success: true,
        result,
      })
    }

    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ?? "http://localhost:3000"
    const html = renderHtmlResponse({
      title: "Teşekkürler!",
      message: "Ödemeniz başarıyla tamamlandı. Edebi Haritam ailesine hoş geldiniz.",
      redirectUrl: `${baseUrl}/test`,
      seconds: 6,
    })

    return new NextResponse(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
      },
    })
  } catch (error) {
    console.error("Iyzico callback error:", error)
    return NextResponse.json(
      { error: "Iyzico callback işlenirken bir hata oluştu." },
      { status: 500 }
    )
  }
}

