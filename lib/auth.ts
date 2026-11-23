import { NextAuthOptions, DefaultSession, getServerSession, type Session } from "next-auth";
import { getGatewayIdentity } from "@/lib/api-gateway/identity";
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
  // Canlı ortamda NEXTAUTH_SECRET zorunlu: tanımlı değilse NextAuth hata verir (koda gömülü anahtar kullanılmaz).
  secret: process.env.NEXTAUTH_SECRET || (process.env.NODE_ENV === "production" ? undefined : "edebi-haritam-dev-only-auth-secret"),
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

/**
 * Oturumu doğrular. İstek API Gateway'den bir API token'ı ile geldiyse
 * (bkz. lib/api-gateway) token sahibinin kimliği oturum gibi döndürülür;
 * token kimliği hiçbir zaman admin yetkisi taşımaz.
 */
export async function verifyUserSession() {
  const identity = await getGatewayIdentity();
  if (identity) {
    const user = await prisma.user.findUnique({
      where: { id: identity.userId },
      select: { id: true, name: true, email: true, image: true, isBanned: true },
    });
    if (!user) {
      return { error: "Oturum açmanız gerekiyor.", status: 401, session: null };
    }
    if (user.isBanned) {
      return { error: "Hesabınız kısıtlanmıştır. Bu işlemi gerçekleştiremezsiniz.", status: 403, session: null };
    }
    const session: Session = {
      user: { ...user, isAdmin: false, isBanned: false },
      expires: new Date(Date.now() + 60_000).toISOString(),
    };
    return { session, error: null, status: 200 };
  }

  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return { error: "Oturum açmanız gerekiyor.", status: 401, session: null };
  }
  if (session.user.isBanned) {
    return { error: "Hesabınız kısıtlanmıştır. Bu işlemi gerçekleştiremezsiniz.", status: 403, session: null };
  }
  return { session, error: null, status: 200 };
}

