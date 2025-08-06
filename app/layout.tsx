import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import SessionProviderWrapper from "@/components/SessionProviderWrapper";
import AnalyticsTracker from "@/components/analytics/AnalyticsTracker";
import LoadingBar from "@/components/LoadingBar";
import type { Metadata } from "next";

import { Montserrat } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/navbar";
import Footer from "@/components/footer";
import BackSpark from "@/components/backSpark";
import { Toaster } from "@/components/ui/toaster";

const font = Montserrat({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Edebî Haritam - İstanbul Edebiyatçılar Haritası",
  description: "İstanbul'un büyülü dokusundan ilham alarak literatüre imza atmış sanatçılarımızın bulunduğu en keyifli ortam Edebi Haritam.",
  keywords: ["edebiyat", "istanbul", "sanatçı", "kitap", "şiir", "roman", "türk edebiyatı"],
  authors: [{ name: "Edebî Haritam Team" }],
  creator: "Edebî Haritam",
  publisher: "Edebî Haritam",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL("https://edebiharitam.com"),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Edebî Haritam - İstanbul Edebiyatçılar Haritası",
    description: "İstanbul'un büyülü dokusundan ilham alarak literatüre imza atmış sanatçılarımızın bulunduğu en keyifli ortam.",
    url: "https://edebiharitam.com",
    siteName: "Edebî Haritam",
    locale: "tr_TR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Edebî Haritam - İstanbul Edebiyatçılar Haritası",
    description: "İstanbul'un büyülü dokusundan ilham alarak literatüre imza atmış sanatçılarımızın bulunduğu en keyifli ortam.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: "google-site-verification-code",
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);
  
  return (
    <html lang="tr">
      <head>
        <meta name="theme-color" content="#06070c" />
        <meta name="msapplication-navbutton-color" content="#06070c" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
      </head>
      <body className={`bg-linear-[120deg,#06070c,#090a0f] ${font.className}`}>
        <LoadingBar />
        <BackSpark />
        <SessionProviderWrapper>
          <AnalyticsTracker />
          <main className="w-full min-h-[screen] flex flex-col lg:px-10 2xl:px-0 text-white">
            <Navbar session={session} />
            {children}
            <Footer />
            <Toaster />
          </main>
        </SessionProviderWrapper>
      </body>
    </html>
  );
}
