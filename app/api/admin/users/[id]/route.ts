import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logAdminAction } from '@/lib/admin-log';

// Admin kullanıcı işlemleri: PATCH /api/admin/users/[id]  { action: "ban" | "admin" | "verify" }
// (Eskiden üç ayrı rotaydı: toggle-ban, toggle-admin, toggle-verified. Kurallar aynen korunmuştur.)

type Action = 'ban' | 'admin' | 'verify';

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
    }

    const adminUser = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true, isAdmin: true },
    });
    if (!adminUser?.isAdmin) {
      return NextResponse.json({ error: 'Bu işlem için admin yetkisi gerekli' }, { status: 403 });
    }

    const { id: userId } = await context.params;
    const body = await request.json().catch(() => ({}));
    const action = body?.action as Action;
    if (!['ban', 'admin', 'verify'].includes(action)) {
      return NextResponse.json({ error: 'Geçersiz işlem. action: "ban" | "admin" | "verify"' }, { status: 400 });
    }

    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, isAdmin: true, isBanned: true, verified: true },
    });
    if (!target) {
      return NextResponse.json({ error: 'Kullanıcı bulunamadı' }, { status: 404 });
    }

    // --- Yasakla / yasağı kaldır ---
    if (action === 'ban') {
      // Admin kullanıcıları yasaklanamaz
      if (target.isAdmin) {
        return NextResponse.json({ error: 'Admin yetkisi olan kullanıcılar yasaklanamaz.' }, { status: 400 });
      }
      const updated = await prisma.user.update({
        where: { id: userId },
        data: { isBanned: !target.isBanned },
        select: { id: true, name: true, email: true, isBanned: true },
      });
      await logAdminAction(request, {
        action: updated.isBanned ? 'ADMIN_USER_BAN' : 'ADMIN_USER_UNBAN',
        entityType: 'USER',
        entityId: updated.id,
        entityName: updated.name ?? updated.email,
      });
      return NextResponse.json({ user: updated, action: updated.isBanned ? 'banned' : 'unbanned' });
    }

    // --- Admin yap / adminliği kaldır ---
    if (action === 'admin') {
      // Kendi admin yetkisini değiştiremez
      if (userId === adminUser.id) {
        return NextResponse.json({ error: 'Kendi admin yetkinizi değiştiremezsiniz.' }, { status: 400 });
      }
      // Yasaklı kullanıcılar admin olamaz
      if (target.isBanned && !target.isAdmin) {
        return NextResponse.json({ error: 'Yasaklı kullanıcılar admin yapılamaz.' }, { status: 400 });
      }
      const updated = await prisma.user.update({
        where: { id: userId },
        data: {
          isAdmin: !target.isAdmin,
          // Admin yapılırken yasak kaldırılır
          isBanned: target.isAdmin ? target.isBanned : false,
        },
        select: { id: true, name: true, email: true, isAdmin: true, isBanned: true },
      });
      await logAdminAction(request, {
        action: updated.isAdmin ? 'ADMIN_USER_GRANT_ADMIN' : 'ADMIN_USER_REVOKE_ADMIN',
        entityType: 'USER',
        entityId: updated.id,
        entityName: updated.name ?? updated.email,
      });
      return NextResponse.json({ user: updated, action: updated.isAdmin ? 'promoted' : 'demoted' });
    }

    // --- Doğrula / doğrulamayı kaldır ---
    const updated = await prisma.user.update({
      where: { id: userId },
      data: { verified: !target.verified },
      select: { id: true, name: true, email: true, verified: true },
    });
    await logAdminAction(request, {
      action: updated.verified ? 'ADMIN_USER_VERIFY' : 'ADMIN_USER_UNVERIFY',
      entityType: 'USER',
      entityId: updated.id,
      entityName: updated.name ?? updated.email,
    });
    return NextResponse.json({ success: true, user: { id: updated.id, verified: updated.verified } });
  } catch (error) {
    console.error('Admin user PATCH error:', error);
    return NextResponse.json({ error: 'Bir hata oluştu' }, { status: 500 });
  }
}
