import { NextRequest, NextResponse } from "next/server"
import { randomUUID } from "crypto"
import {
  IYZICO_CONSTANTS,
  initializeCheckoutForm,
  type CheckoutFormInitializeResult,
} from "@/lib/test/iyzico"

export const dynamic = "force-dynamic"

function sanitizeAmount(value: unknown, fallback: string) {
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value)
    if (!Number.isNaN(parsed) && parsed > 0) {
      return parsed.toFixed(2)
    }
  }
  if (typeof value === "number" && value > 0) {
    return value.toFixed(2)
  }
  return fallback
}

function mergeAddress(
  incoming: Record<string, unknown> | undefined,
  defaults: Record<string, string>
) {
  if (!incoming) {
    return defaults
  }

  return Object.keys(defaults).reduce<Record<string, string>>((acc, key) => {
    const candidate = incoming[key]
    if (typeof candidate === "string" && candidate.trim()) {
      acc[key] = candidate
    } else {
      acc[key] = defaults[key]
    }
    return acc
  }, {})
}

function mergeBuyer(
  incoming: Record<string, unknown> | undefined,
  defaults: Record<string, string>
) {
  if (!incoming) {
    return defaults
  }

  return Object.keys(defaults).reduce<Record<string, string>>((acc, key) => {
    const candidate = incoming[key]
    if (typeof candidate === "string" && candidate.trim()) {
      acc[key] = candidate
    } else {
      acc[key] = defaults[key]
    }
    return acc
  }, {})
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))

    const price = sanitizeAmount(body.price, "1.00")
    const paidPrice = sanitizeAmount(body.paidPrice, price)
    const conversationId = body.conversationId?.toString() ?? randomUUID()
    const basketId = body.basketId?.toString() ?? `B-${conversationId.slice(0, 8)}`
    const locale =
      typeof body.locale === "string" && body.locale.toLowerCase() === "en"
        ? IYZICO_CONSTANTS.LOCALE.EN
        : IYZICO_CONSTANTS.LOCALE.TR

    const buyerDefaults = {
      id: "BY789",
      name: "Deneme",
      surname: "Kullanıcı",
      gsmNumber: "+905350000000",
      email: "deneme@example.com",
      identityNumber: "74300864791",
      registrationAddress: "Levent Mah. Karanfil Sok. No:2 Beşiktaş",
      city: "İstanbul",
      country: "Turkey",
      zipCode: "34330",
      ip: req.headers.get("x-forwarded-for")?.split(",")[0] ?? "85.34.78.112",
    }

    const addressDefaults = {
      contactName: "Deneme Kullanıcı",
      city: "İstanbul",
      country: "Turkey",
      address: "Levent Mah. Karanfil Sok. No:2 Beşiktaş",
      zipCode: "34330",
    }

    const buyer = mergeBuyer(body.buyer, buyerDefaults)
    const shippingAddress = mergeAddress(body.shippingAddress, addressDefaults)
    const billingAddress = mergeAddress(body.billingAddress, addressDefaults)

    const basketItemsInput = Array.isArray(body.basketItems) ? body.basketItems : []
    const basketItems =
      basketItemsInput.length > 0
        ? basketItemsInput.map((item: Record<string, unknown>, index: number) => ({
            id: item.id?.toString() ?? `BI${index + 101}`,
            name: item.name?.toString() ?? `Ürün ${index + 1}`,
            category1: item.category1?.toString() ?? "Genel",
            category2: item.category2?.toString() ?? "Genel",
            itemType:
              typeof item.itemType === "string" && item.itemType in IYZICO_CONSTANTS.BASKET_ITEM_TYPE
                ? item.itemType
                : IYZICO_CONSTANTS.BASKET_ITEM_TYPE.PHYSICAL,
            price: sanitizeAmount(item.price, (Number(price) / basketItemsInput.length).toFixed(2)),
          }))
        : [
            {
              id: "BI101",
              name: "Edebi Haritam Test Üyeliği",
              category1: "Edebiyat",
              category2: "Üyelik",
              itemType: IYZICO_CONSTANTS.BASKET_ITEM_TYPE.VIRTUAL,
              price,
            },
          ]

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ?? "http://localhost:3000"
    const callbackUrl = process.env.IYZICO_CALLBACK_URL ?? `${baseUrl}/api/test/payments/iyzico/callback`

    const requestPayload = {
      locale,
      conversationId,
      price,
      paidPrice,
      currency: IYZICO_CONSTANTS.CURRENCY.TRY,
      basketId,
      paymentGroup: IYZICO_CONSTANTS.PAYMENT_GROUP.SUBSCRIPTION,
      callbackUrl,
      enabledInstallments: body.enabledInstallments ?? [1, 2, 3, 6, 9],
      buyer,
      shippingAddress,
      billingAddress,
      basketItems,
    }

    const result: CheckoutFormInitializeResult = await initializeCheckoutForm(requestPayload)

    if (!result || result.status !== "success") {
      const errorMessage =
        (result?.errorMessage as string | undefined) ?? "Iyzico ödeme başlatma başarısız oldu."
      return NextResponse.json(
        { error: errorMessage, details: result },
        { status: 400 }
      )
    }

    return NextResponse.json({
      token: result.token,
      checkoutFormContent: result.checkoutFormContent,
      payWithIyzicoPageUrl: result.payWithIyzicoPageUrl,
      result,
    })
  } catch (error) {
    console.error("Iyzico checkout init error:", error)
    return NextResponse.json(
      { error: "Iyzico ödeme başlatılırken bir hata oluştu." },
      { status: 500 }
    )
  }
}

