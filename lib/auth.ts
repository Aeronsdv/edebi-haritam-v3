import { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma"; // Prisma'yı içe aktar

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma) as any, // TypeScript uyumluluğu için 'as any' kullan
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  callbacks: {
    session: async ({ session, user }) => {
      if (session?.user) {
        session.user.id = user.id; // Kullanıcı ID'sini session içine ekle
      }
      return session;
    },
  },
  session: {
    strategy: "database",
  },
};
