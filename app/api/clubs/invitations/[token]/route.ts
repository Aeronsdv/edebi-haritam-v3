import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { validateInvitation, acceptInvitation } from "@/lib/club-invitations";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;

    const { token } = await params;
    const validation = await validateInvitation(token, userId);

    if (!validation.valid || !validation.invitation) {
      return NextResponse.json({ error: validation.error || "Geçersiz davet bağlantısı." }, { status: 400 });
    }

    const { club, creator, expiresAt, type } = validation.invitation;

    return NextResponse.json({
      valid: true,
      club,
      creator,
      expiresAt,
      type,
      alreadyMember: validation.alreadyMember,
      isLoggedIn: !!userId
    });
  } catch (error) {
    console.error("Invitation check error:", error);
    return NextResponse.json({ error: "Davet kontrol edilirken hata oluştu." }, { status: 500 });
  }
}

export async function POST(_req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Daveti kabul etmek için giriş yapmalısınız." }, { status: 401 });
    }

    const { token } = await params;
    const member = await acceptInvitation(token, session.user.id);

    return NextResponse.json({ success: true, member });
  } catch (error: any) {
    console.error("Invitation accept error:", error);
    return NextResponse.json({ error: error.message || "Davet kabul edilemedi." }, { status: 400 });
  }
}
