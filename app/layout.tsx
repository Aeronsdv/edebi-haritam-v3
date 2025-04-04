import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import SessionProviderWrapper from "@/components/SessionProviderWrapper";

import { Montserrat } from "next/font/google";
import "./globals.css";
import  Navbar  from "@/components/navbar";
import Footer from "@/components/footer";

const font = Montserrat({ subsets: ["latin"] });

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);
  
  return (
    <html lang="tr">
      <head>
      <script src="https://unpkg.com/@tailwindcss/browser@4"></script>
      </head>
      <body className={`bg-linear-[120deg,#06070c,#090a0f] ${font.className}`}>
        <div className="fixed top-0 light w-full h-full user-select-none z-[-1] bg-[radial-gradient(ellipse_80%_50%_at_50%-20%,rgba(120,119,198,.3),transparent)]"></div>
        <SessionProviderWrapper>
          <main className="w-full min-h-[screen] flex flex-col lg:px-10 2xl:px-0 text-white">
            <Navbar session={session} />
            {children}
            <Footer />
          </main>
        </SessionProviderWrapper>
      </body>
    </html>
  );
}
