import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import SessionProviderWrapper from "@/components/SessionProviderWrapper";
import AnalyticsTracker from "@/components/analytics/AnalyticsTracker";
import LoadingBar from "@/components/LoadingBar";
import type { Metadata } from "next";
import { ThemeProvider } from "@/components/theme-provider";

import { Inter, Fraunces } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/navbar";
import Footer from "@/components/footer";
import BackSpark from "@/components/backSpark";
import { Toaster } from "@/components/ui/toaster";
import WrappedAnnouncer from "@/components/reading/WrappedAnnouncer";

const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter", display: "swap" });
const serif = Fraunces({ subsets: ["latin", "latin-ext"], variable: "--font-serif-display", display: "swap", style: ["normal", "italic"] });

export const metadata: Metadata = {
  title: {
    default: "Edebî Haritam - İstanbul Edebiyatçılar Haritası",
    template: "%s | Edebî Haritam",
  },
  description: "İstanbul'un sokaklarında şairlerin ve yazarların izini sürün. Türk edebiyatının unutulmaz sanatçıları, klasikleşmiş eserleri, edebi rotaları ve interaktif haritası Edebî Haritam'da.",
  keywords: [
    "edebiyat",
    "istanbul",
    "edebiyat haritası",
    "türk edebiyatı",
    "sanatçılar",
    "şairler",
    "yazarlar",
    "kitap",
    "roman",
    "şiir",
    "edebi rotalar",
    "edebi koleksiyonlar",
    "kitap kulüpleri",
    "edebiyat topluluğu",
  ],
  authors: [{ name: "Edebî Haritam" }, { name: "Aent Studio" }],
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
    description: "İstanbul'un sokaklarında şairlerin ve yazarların izini sürün. Türk edebiyatının unutulmaz sanatçıları, eserleri ve edebi rotaları.",
    url: "https://edebiharitam.com",
    siteName: "Edebî Haritam",
    locale: "tr_TR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Edebî Haritam - İstanbul Edebiyatçılar Haritası",
    description: "İstanbul'un sokaklarında şairlerin ve yazarların izini sürün. Türk edebiyatının unutulmaz sanatçıları, eserleri ve edebi rotaları.",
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
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: [
      { url: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

import { Suspense } from "react";
import PostHogProvider from "@/components/analytics/PostHogProvider";
import PostHogPageView from "@/components/analytics/PostHogPageView";
import AdBlockDetector from "@/components/AdBlockDetector";
import CookieConsent from "@/components/CookieConsent";
import { DirectMessageWidget } from "@/components/dm/DirectMessageWidget";
import CommandPalette from "@/components/CommandPalette";
import ScrollToTop from "@/components/ScrollToTop";

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);

  return (
    <html lang="tr" suppressHydrationWarning>
      <body className={`${inter.variable} ${serif.variable} font-sans antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <SessionProviderWrapper session={session}>
            <PostHogProvider>
              <Suspense fallback={null}>
                <PostHogPageView />
              </Suspense>
              <LoadingBar />
              <AnalyticsTracker />
              <AdBlockDetector />
              <CookieConsent />
              <div className="relative min-h-screen flex flex-col bg-background">
                <BackSpark />
                <Navbar session={session} />
                <main className="relative flex-1 pt-4 lg:pt-8">{children}</main>
                <Footer />
              </div>
              <Toaster />
              <WrappedAnnouncer />
              <DirectMessageWidget />
              <CommandPalette />
              <ScrollToTop />
            </PostHogProvider>
          </SessionProviderWrapper>
        </ThemeProvider>
      </body>
    </html>
  );
}



