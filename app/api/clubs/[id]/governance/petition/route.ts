import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { signPetition } from "@/lib/club-governance";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const body = await req.json();
    const { caseId, reason } = body;

    if (!caseId) {
      return NextResponse.json({ error: "Süreç ID gerekli." }, { status: 400 });
    }

    const result = await signPetition(caseId, session.user.id, reason);

    return NextResponse.json({ success: true, ...result });
  } catch (error: any) {
    console.error("Petition POST error:", error);
    return NextResponse.json({ error: error.message || "İmza verilemedi." }, { status: 400 });
  }
}
