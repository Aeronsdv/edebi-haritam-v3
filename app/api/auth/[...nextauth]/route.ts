import NextAuth from "next-auth";
import { authOptions } from "@/lib/auth";
import { NextRequest } from "next/server";

const handler = async (req: NextRequest, ctx: any) => {
  // Gelen isteğin host bilgisine göre NEXTAUTH_URL'i dinamik olarak güncelle
  // Bu sayede hem localhost:3000'de hem de canlı domainde redirect ve cookie çakışması yaşanmaz
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const proto = req.headers.get("x-forwarded-proto") || (host?.includes("localhost") ? "http" : "https");
  if (host) {
    process.env.NEXTAUTH_URL = `${proto}://${host}`;
  }
  return (NextAuth as any)(req, ctx, authOptions);
};

export { handler as GET, handler as POST };
