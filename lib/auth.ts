import { NextAuthOptions, DefaultSession } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import { AchievementManager } from "@/lib/achievements/manager";

declare module "next-auth" {
  interface Session extends DefaultSession {
    user?: {
      id?: string;
      isAdmin?: boolean;
    } & DefaultSession["user"];
  }
}

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  callbacks: {
    session: async ({ session, user }) => {
      if (session.user) {
        session.user.id = user.id;
        session.user.isAdmin = (user as any).isAdmin;

        // Track login streak and beta tester status
        // We fire and forget this to not block the session response
        try {
          AchievementManager.trackEvent(user.id, 'LOGIN_STREAK');
          AchievementManager.trackEvent(user.id, 'SPECIAL');
        } catch (error) {
          console.error("Error tracking login achievements:", error);
        }
      }
      return session;
    },
  },
  session: {
    strategy: "database",
    maxAge: 1 * 24 * 60 * 60, // 1 gün (saniye cinsinden)
  },
};
