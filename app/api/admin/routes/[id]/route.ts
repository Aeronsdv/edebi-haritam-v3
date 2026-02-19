import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity-logger";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    if (!user?.isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { title, description } = await req.json();

    if (!title || typeof title !== "string") {
      return NextResponse.json({ error: "Geçerli bir başlık gerekli" }, { status: 400 });
    }

    const route = await prisma.route.update({
      where: { id },
      data: {
        title: title.trim(),
        description: description?.trim() || null,
        updatedAt: new Date(),
      },
    });

    // Log activity
    await logActivity({
      userId: user.id,
      action: "ADMIN_ROUTE_EDIT",
      entityType: "ROUTE",
      entityId: route.id,
      entityName: route.title,
      isAdmin: true,
    });

    return NextResponse.json(route);
  } catch (error) {
    console.error("Route update error:", error);
    return NextResponse.json(
      { error: "Rota güncellenirken hata oluştu" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: routeId } = await params;
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    if (!user?.isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Önce rotanın var olup olmadığını kontrol et
    const existingRoute = await prisma.route.findUnique({
      where: { id: routeId },
      include: {
        _count: {
          select: {
            markers: true,
            routeViews: true,
            collections: true,
          },
        },
      },
    });

    if (!existingRoute) {
      return NextResponse.json({ error: "Rota bulunamadı" }, { status: 404 });
    }

    // Rotayı ve ilişkili verileri transaction içinde sil
    await prisma.$transaction(async (tx) => {
      // 1. Route'un varlığını kontrol et ve ilişkili verileri getir
      const route = await tx.route.findUnique({
        where: { id: routeId },
        include: {
          collections: true,
          markers: true,
        },
      });

      if (!route) {
        throw new Error("Rota bulunamadı");
      }

      // 2. RouteView'ları sil
      await tx.routeView.deleteMany({
        where: { routeId },
      });

      // 3. Collection'lardan route'u çıkar
      for (const collection of route.collections) {
        await tx.collection.update({
          where: { id: collection.id },
          data: {
            routes: {
              disconnect: { id: routeId },
            },
          },
        });
      }

      // 4. Marker'lardan route'u çıkar
      for (const marker of route.markers) {
        await tx.marker.update({
          where: { id: marker.id },
          data: {
            routes: {
              disconnect: { id: routeId },
            },
          },
        });
      }

      // 5. Son olarak rotayı sil
      await tx.route.delete({
        where: { id: routeId },
      });

      return route;
    });

    // Log activity
    await logActivity({
      userId: user.id,
      action: "ADMIN_ROUTE_DELETE",
      entityType: "ROUTE",
      entityId: routeId,
      entityName: existingRoute.title,
      isAdmin: true,
    });

    return NextResponse.json({ 
      message: "Rota başarıyla silindi",
      deletedRoute: existingRoute 
    });
  } catch (error) {
    console.error("Route delete error:", error);
    return NextResponse.json(
      { error: "Rota silinirken hata oluştu" },
      { status: 500 }
    );
  }
}
