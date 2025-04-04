import { PrismaClient } from "@prisma/client";

// Prisma Client'ı named export ile dışa aktarıyoruz
export const prisma = new PrismaClient();
