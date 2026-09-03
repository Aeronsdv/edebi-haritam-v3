import { NextAuthOptions, DefaultSession, getServerSession } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import { AchievementManager } from "@/lib/achievements/manager";

declare module "next-auth" {
  interface Session extends DefaultSession {
    user?: {
      id?: string;
      isAdmin?: boolean;
      isBanned?: boolean;
    } & DefaultSession["user"];
  }
}

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  secret: process.env.NEXTAUTH_SECRET || "edebi-haritam-auth-secret-key-2026",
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
        session.user.isBanned = (user as any).isBanned;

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
    maxAge: 2 * 24 * 60 * 60, // 2 gün (saniye cinsinden)
  },
};

export async function verifyUserSession() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return { error: "Oturum açmanız gerekiyor.", status: 401, session: null };
  }
  if (session.user.isBanned) {
    return { error: "Hesabınız kısıtlanmıştır. Bu işlemi gerçekleştiremezsiniz.", status: 403, session: null };
  }
  return { session, error: null, status: 200 };
}

