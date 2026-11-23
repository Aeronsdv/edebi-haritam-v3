import { getServerSession } from "next-auth";
import type { ActivityAction, ActivityEntityType } from "@prisma/client";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity, requestMeta } from "@/lib/activity-logger";

/**
 * Oturumdaki yöneticinin yaptığı işlemi aktivite loguna yazar.
 * Loglama hiçbir zaman asıl işlemi bozmaz: hata olursa sessizce geçer.
 */
export async function logAdminAction(
  req: Request | null,
  params: {
    action: ActivityAction;
    entityType: ActivityEntityType;
    entityId?: string | null;
    entityName?: string | null;
    metadata?: object;
  }
) {
  try {
    const session = await getServerSession(authOptions);
    let userId = session?.user?.id as string | undefined;
    if (!userId && session?.user?.email) {
      const u = await prisma.user.findUnique({ where: { email: session.user.email }, select: { id: true } });
      userId = u?.id;
    }
    if (!userId) return;
    await logActivity({
      userId,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId ?? undefined,
      entityName: params.entityName ?? undefined,
      isAdmin: true,
      metadata: params.metadata,
      ...requestMeta(req),
    });
  } catch {
    // Log yazılamazsa işlemi engelleme
  }
}
