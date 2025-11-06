"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import type { ChangeEvent, FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

type FormState = {
  price: string
  name: string
  surname: string
  email: string
  gsmNumber: string
  identityNumber: string
  address: string
  city: string
  zipCode: string
}

const initialFormState: FormState = {
  price: "10.00",
  name: "Deneme",
  surname: "Kullanıcı",
  email: "deneme@example.com",
  gsmNumber: "+905350000000",
  identityNumber: "74300864791",
  address: "Levent Mah. Karanfil Sok. No:2 Beşiktaş",
  city: "İstanbul",
  zipCode: "34330",
}

export default function IyzicoTestPage() {
  const [formState, setFormState] = useState<FormState>(initialFormState)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [checkoutContent, setCheckoutContent] = useState<string | null>(null)
  const [rawResponse, setRawResponse] = useState<Record<string, unknown> | null>(null)
  const checkoutContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = checkoutContainerRef.current

    if (!container) {
      return
    }

    if (!checkoutContent) {
      container.innerHTML = ""
      return
    }

    container.innerHTML = checkoutContent

    const scriptTags = Array.from(container.querySelectorAll("script"))

    scriptTags.forEach((oldScript) => {
      const newScript = document.createElement("script")
      Array.from(oldScript.attributes).forEach(({ name, value }) => {
        newScript.setAttribute(name, value)
      })
      newScript.text = oldScript.text || ""
      oldScript.parentNode?.replaceChild(newScript, oldScript)
    })
  }, [checkoutContent])

  const handleChange = (field: keyof FormState) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormState((prev) => ({
      ...prev,
      [field]: event.target.value,
    }))
  }

  const handleReset = () => {
    setFormState(initialFormState)
    setCheckoutContent(null)
    setToken(null)
    setRawResponse(null)
    setError(null)
  }

  const basketPreview = useMemo(
    () => ({
      items: [
        {
          name: "Edebi Haritam Test Üyeliği",
          itemType: "VIRTUAL",
          price: formState.price || "0.00",
        },
      ],
    }),
    [formState.price]
  )

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLoading(true)
    setError(null)
    setCheckoutContent(null)
    setToken(null)
    setRawResponse(null)

    try {
      const response = await fetch("/api/test/payments/iyzico/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          price: formState.price,
          paidPrice: formState.price,
          buyer: {
            name: formState.name,
            surname: formState.surname,
            email: formState.email,
            gsmNumber: formState.gsmNumber,
            identityNumber: formState.identityNumber,
            registrationAddress: `${formState.address}, ${formState.zipCode} ${formState.city}`,
            city: formState.city,
            country: "Turkey",
            zipCode: formState.zipCode,
          },
          billingAddress: {
            contactName: `${formState.name} ${formState.surname}`,
            city: formState.city,
            country: "Turkey",
            zipCode: formState.zipCode,
            address: formState.address,
          },
          shippingAddress: {
            contactName: `${formState.name} ${formState.surname}`,
            city: formState.city,
            country: "Turkey",
            zipCode: formState.zipCode,
            address: formState.address,
          },
          basketItems: [
            {
              id: "BI101",
              name: "Edebi Haritam Test Üyeliği",
              category1: "Edebiyat",
              category2: "Üyelik",
              itemType: "VIRTUAL",
              price: formState.price,
            },
          ],
        }),
      })

      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}))
        throw new Error(errorBody.error ?? "Beklenmeyen bir hata oluştu.")
      }

      const data = await response.json()
      setToken(data.token ?? null)
      setCheckoutContent(data.checkoutFormContent ?? null)
      setRawResponse(data.result ?? null)
    } catch (requestError) {
      console.error("Iyzico checkout request error:", requestError)
      setError(requestError instanceof Error ? requestError.message : "Ödeme başlatılırken bir hata oluştu.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-10 md:px-8 lg:py-16">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">Iyzico Test Ödeme Sayfası</h1>
        <p className="max-w-3xl text-sm text-neutral-600 dark:text-neutral-300">
          Bu sayfa, Iyzico üzerinden sandbox ortamında ödeme akışını test etmeniz için hazırlanmıştır. Aşağıdaki alanları
          doldurup &ldquo;Ödeme Formunu Oluştur&rdquo; butonuna tıkladığınızda Iyzico Checkout Formu aşağıda belirecektir.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Ödeme Bilgileri</CardTitle>
            <CardDescription>Sandbox ortamındaki örnek verileri dilerseniz düzenleyebilirsiniz.</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-6" onSubmit={handleSubmit}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="price">Tutar (TRY)</Label>
                  <Input
                    id="price"
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={formState.price}
                    onChange={handleChange("price")}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="identityNumber">TC Kimlik No</Label>
                  <Input
                    id="identityNumber"
                    maxLength={11}
                    required
                    value={formState.identityNumber}
                    onChange={handleChange("identityNumber")}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="name">Ad</Label>
                  <Input id="name" required value={formState.name} onChange={handleChange("name")} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="surname">Soyad</Label>
                  <Input id="surname" required value={formState.surname} onChange={handleChange("surname")} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">E-posta</Label>
                  <Input id="email" type="email" required value={formState.email} onChange={handleChange("email")} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gsmNumber">Telefon</Label>
                  <Input id="gsmNumber" required value={formState.gsmNumber} onChange={handleChange("gsmNumber")} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="city">Şehir</Label>
                  <Input id="city" required value={formState.city} onChange={handleChange("city")} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="zipCode">Posta Kodu</Label>
                  <Input id="zipCode" required value={formState.zipCode} onChange={handleChange("zipCode")} />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Adres</Label>
                <Textarea
                  id="address"
                  rows={3}
                  required
                  value={formState.address}
                  onChange={handleChange("address")}
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" disabled={loading}>
                  {loading ? "Form Oluşturuluyor..." : "Ödeme Formunu Oluştur"}
                </Button>
                <Button type="button" variant="ghost" onClick={handleReset} disabled={loading}>
                  Sıfırla
                </Button>
                {token && (
                  <span className="text-xs text-neutral-500 dark:text-neutral-400">
                    Token: <span className="font-semibold">{token}</span>
                  </span>
                )}
              </div>

              {error && (
                <p className="text-sm font-medium text-red-600 dark:text-red-400">Hata: {error}</p>
              )}
            </form>
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Sandbox Kart Bilgileri</CardTitle>
              <CardDescription>Iyzico tarafından sağlanan test kart örnekleri.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm leading-relaxed">
              <div>
                <p className="font-semibold">Başarılı Ödeme</p>
                <p>Kart No: 5526 8023 0000 0008</p>
                <p>SKT: 12/2030 &nbsp;&nbsp; CVV: 000</p>
              </div>
              <div>
                <p className="font-semibold">3D Secure Yönlendirme</p>
                <p>Kart No: 4603 0000 0000 0000</p>
                <p>SKT: 12/2030 &nbsp;&nbsp; CVV: 000</p>
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Daha fazla test kartı için{" "}
                <a
                  href="https://sandbox-merchant.iyzipay.com/test-cards"
                  className="underline"
                  target="_blank"
                  rel="noreferrer"
                >
                  Iyzico Sandbox kart listesine
                </a>{" "}
                göz atabilirsiniz.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Sepet Önizlemesi</CardTitle>
              <CardDescription>İşleme gönderilecek örnek sepet verisi.</CardDescription>
            </CardHeader>
            <CardContent>
              <pre className="overflow-x-auto rounded-2xl bg-black/5 p-4 text-xs dark:bg-white/5">
                {JSON.stringify(basketPreview, null, 2)}
              </pre>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Iyzico Checkout Formu</CardTitle>
          <CardDescription>
            Ödeme formu burada yüklenecek. Sandbox ortamında formu tamamladıktan sonra callback sonucu sunucu
            loglarında görülebilir.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div
            ref={checkoutContainerRef}
            className="min-h-[420px] rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 p-4 dark:border-neutral-700 dark:bg-neutral-900"
          />
        </CardContent>
      </Card>

      {rawResponse && (
        <Card>
          <CardHeader>
            <CardTitle>Ham API Yanıtı</CardTitle>
            <CardDescription>Checkout formundan dönen teknik detaylar.</CardDescription>
          </CardHeader>
          <CardContent>
            <pre className="overflow-x-auto rounded-2xl bg-black/5 p-4 text-xs dark:bg-white/5">
              {JSON.stringify(rawResponse, null, 2)}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

