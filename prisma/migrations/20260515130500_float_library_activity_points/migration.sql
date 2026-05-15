-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_UserStat" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "score" REAL NOT NULL DEFAULT 0,
    "achievementScore" INTEGER NOT NULL DEFAULT 0,
    "viewedArtists" INTEGER NOT NULL DEFAULT 0,
    "viewedBooks" INTEGER NOT NULL DEFAULT 0,
    "viewedRoutes" INTEGER NOT NULL DEFAULT 0,
    "viewedCollections" INTEGER NOT NULL DEFAULT 0,
    "createdRoutes" INTEGER NOT NULL DEFAULT 0,
    "createdCollections" INTEGER NOT NULL DEFAULT 0,
    "loginStreak" INTEGER NOT NULL DEFAULT 0,
    "lastLoginDate" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "UserStat_id_fkey" FOREIGN KEY ("id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_UserStat" ("achievementScore", "createdAt", "createdCollections", "createdRoutes", "id", "lastLoginDate", "loginStreak", "score", "updatedAt", "viewedArtists", "viewedBooks", "viewedCollections", "viewedRoutes") SELECT "achievementScore", "createdAt", "createdCollections", "createdRoutes", "id", "lastLoginDate", "loginStreak", "score", "updatedAt", "viewedArtists", "viewedBooks", "viewedCollections", "viewedRoutes" FROM "UserStat";
DROP TABLE "UserStat";
ALTER TABLE "new_UserStat" RENAME TO "UserStat";
CREATE TABLE "new_ClubMember" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clubId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'MEMBER',
    "points" REAL NOT NULL DEFAULT 0,
    "joinedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ClubMember_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ClubMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_ClubMember" ("clubId", "id", "joinedAt", "points", "role", "userId") SELECT "clubId", "id", "joinedAt", "points", "role", "userId" FROM "ClubMember";
DROP TABLE "ClubMember";
ALTER TABLE "new_ClubMember" RENAME TO "ClubMember";
CREATE UNIQUE INDEX "ClubMember_clubId_userId_key" ON "ClubMember"("clubId", "userId");
CREATE INDEX "ClubMember_clubId_idx" ON "ClubMember"("clubId");
CREATE INDEX "ClubMember_userId_idx" ON "ClubMember"("userId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
