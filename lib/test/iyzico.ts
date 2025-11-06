import Iyzipay from "iyzipay"

type IyzipayCallback = (err: unknown, result: unknown) => void

export type CheckoutFormInitializeResult = {
  status?: string
  errorCode?: string
  errorMessage?: string
  token?: string
  checkoutFormContent?: string
  payWithIyzicoPageUrl?: string
  [key: string]: unknown
}

export type CheckoutFormRetrieveResult = {
  status?: string
  paymentStatus?: string
  errorCode?: string
  errorMessage?: string
  conversationId?: string
  price?: string
  paidPrice?: string
  currency?: string
  iyzicoPaymentStatus?: string
  [key: string]: unknown
}

type IyzipayClient = {
  checkoutFormInitialize: {
    create: (request: Record<string, unknown>, callback: IyzipayCallback) => void
  }
  checkoutForm: {
    retrieve: (request: Record<string, unknown>, callback: IyzipayCallback) => void
  }
}

let iyzipayClient: IyzipayClient | null = null

function createClient(): IyzipayClient {
  const apiKey = "sandbox-lcNd1owArMUDQyhoQ8yQONgslU8fwHIi"
  const secretKey = "sandbox-UK15yOvKPZEm1vFThHujDRcvv5mLyvCf"
  const uri = process.env.IYZICO_URI ?? "https://sandbox-api.iyzipay.com"

  if (!apiKey || !secretKey) {
    throw new Error("Iyzico credentials are not configured. Please set IYZICO_API_KEY and IYZICO_SECRET_KEY.")
  }

  return new Iyzipay({
    apiKey,
    secretKey,
    uri,
  }) as unknown as IyzipayClient
}

export function getIyzipayClient(): IyzipayClient {
  if (!iyzipayClient) {
    iyzipayClient = createClient()
  }
  return iyzipayClient
}

export const IYZICO_CONSTANTS = {
  LOCALE: Iyzipay.LOCALE,
  CURRENCY: Iyzipay.CURRENCY,
  PAYMENT_GROUP: Iyzipay.PAYMENT_GROUP,
  BASKET_ITEM_TYPE: Iyzipay.BASKET_ITEM_TYPE,
}

export async function initializeCheckoutForm(
  request: Record<string, unknown>
): Promise<CheckoutFormInitializeResult> {
  const client = getIyzipayClient()

  return new Promise((resolve, reject) => {
    client.checkoutFormInitialize.create(request, (err, result) => {
      if (err) {
        reject(err)
      } else {
        resolve(result as CheckoutFormInitializeResult)
      }
    })
  })
}

export async function retrieveCheckoutForm(
  token: string,
  locale: string = Iyzipay.LOCALE.TR
): Promise<CheckoutFormRetrieveResult> {
  const client = getIyzipayClient()

  return new Promise((resolve, reject) => {
    client.checkoutForm.retrieve(
      {
        locale,
        token,
      },
      (err, result) => {
        if (err) {
          reject(err)
        } else {
          resolve(result as CheckoutFormRetrieveResult)
        }
      }
    )
  })
}

