import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

// Base PrismaClient instance to perform check queries without recursion
const basePrisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = basePrisma;
}

const ALLOWED_MODELS_FOR_RESTRICTED = [
  "session",
  "account",
  "user",
  "userstat",
  "userachievement",
  "userdailytask",
  "activitylog",
  "routeview",
  "collectionview",
  "artistview",
  "bookview",
  "analyticssession",
  "analyticspageview",
  "analyticsevent",
  "contact",
  "contactmessage",
  "apiusage",
  "apirequestlog",
];

export const prisma = basePrisma.$extends({
  query: {
    $allModels: {
      async $allOperations({ model, operation, args, query }) {
        const writeOperations = ["create", "update", "delete", "createMany", "updateMany", "deleteMany", "upsert"];
        if (writeOperations.includes(operation)) {
          const modelLower = model.toLowerCase();
          const isOnlyViewsUpdate = operation === "update" && args?.data && typeof args.data === "object" && Object.keys(args.data).length === 1 && "views" in args.data;
          
          if (!ALLOWED_MODELS_FOR_RESTRICTED.includes(modelLower) && !isOnlyViewsUpdate) {
            let sessionToken: string | undefined;
            try {
              const { cookies } = await import("next/headers");
              const cookieStore = await cookies();
              sessionToken = cookieStore.get("next-auth.session-token")?.value 
                || cookieStore.get("__Secure-next-auth.session-token")?.value;
            } catch (e) {
              // Outside request context (e.g. build, seeding, backend scripts)
            }

            if (sessionToken) {
              const sessionRecord = await basePrisma.session.findUnique({
                where: { sessionToken },
                include: { user: true }
              });

              if (sessionRecord?.user?.isBanned) {
                throw new Error("RESTRICTED_USER");
              }
            }
          }
        }
        return query(args);
      }
    }
  }
});

