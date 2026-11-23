import { getServerSession, type Session } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";

type AuthedSession = Session & { user: NonNullable<Session["user"]> & { id: string } };

type SessionResult =
  | { error: NextResponse; session: null }
  | { error: null; session: AuthedSession };

/**
 * Geliştirici paneli uçları yalnızca tarayıcı oturumuyla kullanılabilir;
 * API token'ı ile token yönetimi yapılamaz (gateway bu uçları token'a açmaz).
 */
export async function requireBrowserSession(): Promise<SessionResult> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return {
      error: NextResponse.json({ error: "Oturum açmanız gerekiyor.", code: "UNAUTHENTICATED" }, { status: 401 }),
      session: null,
    };
  }
  if (session.user.isBanned) {
    return {
      error: NextResponse.json({ error: "Hesabınız kısıtlanmıştır.", code: "ACCOUNT_RESTRICTED" }, { status: 403 }),
      session: null,
    };
  }
  return { error: null, session: session as AuthedSession };
}

export async function requireAdminSession(): Promise<SessionResult> {
  const result = await requireBrowserSession();
  if (result.error) return result;
  if (!result.session.user.isAdmin) {
    return {
      error: NextResponse.json({ error: "Bu işlem için yönetici yetkisi gerekiyor.", code: "FORBIDDEN" }, { status: 403 }),
      session: null,
    };
  }
  return result;
}
