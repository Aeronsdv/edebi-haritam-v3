import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Geliştirici API'si", template: "%s | Geliştirici API'si" },
  description: "Edebî Haritam verilerine API anahtarıyla erişin.",
};

// Doküman sayfası herkese açıktır; anahtar ve plan sayfaları kendi içinde oturum ister (DeveloperGate).
export default function DeveloperLayout({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto w-full max-w-5xl px-5 pb-28 lg:px-6">{children}</div>;
}
