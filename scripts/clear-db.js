const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  console.log("Checking tables in database...");
  
  // Get all table names in SQLite except internal sqlite tables and migration tracking table
  const tables = await prisma.$queryRawUnsafe(`
    SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_prisma_migrations';
  `);

  console.log(`Found ${tables.length} tables in total.`);

  // Disable foreign keys check for bulk deletion
  await prisma.$executeRawUnsafe("PRAGMA foreign_keys = OFF;");

  let clearedCount = 0;
  for (const row of tables) {
    const tableName = row.name;
    // Skip User table
    if (tableName === "User" || tableName === "user") {
      console.log(`[SKIP] Preserving table: ${tableName}`);
      continue;
    }

    const countBeforeResult = await prisma.$queryRawUnsafe(`SELECT COUNT(*) as count FROM "${tableName}";`);
    const countBefore = countBeforeResult[0]?.count ?? 0;

    await prisma.$executeRawUnsafe(`DELETE FROM "${tableName}";`);
    console.log(`[CLEARED] Table '${tableName}' (${countBefore} records removed)`);
    clearedCount++;
  }

  // Re-enable foreign keys
  await prisma.$executeRawUnsafe("PRAGMA foreign_keys = ON;");

  // Vacuum SQLite database file
  console.log("Optimizing database storage (VACUUM)...");
  await prisma.$executeRawUnsafe("VACUUM;");

  const userCountResult = await prisma.$queryRawUnsafe(`SELECT COUNT(*) as count FROM "User";`);
  const userCount = userCountResult[0]?.count ?? 0;

  console.log("==========================================");
  console.log(`SUCCESS: Cleared ${clearedCount} tables.`);
  console.log(`User table preserved with ${userCount} users.`);
  console.log("==========================================");
}

main()
  .catch((e) => {
    console.error("Error clearing database:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
