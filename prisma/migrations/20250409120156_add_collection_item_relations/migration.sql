/*
  Warnings:

  - A unique constraint covering the columns `[collectionId,userId]` on the table `CollectionView` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "CollectionView_collectionId_userId_viewedAt_key";

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_CollectionItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "collectionId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "itemType" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CollectionItem_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "Collection" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CollectionItem_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Book" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CollectionItem_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Artist" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_CollectionItem" ("collectionId", "createdAt", "id", "itemId", "itemType", "note") SELECT "collectionId", "createdAt", "id", "itemId", "itemType", "note" FROM "CollectionItem";
DROP TABLE "CollectionItem";
ALTER TABLE "new_CollectionItem" RENAME TO "CollectionItem";
CREATE UNIQUE INDEX "CollectionItem_collectionId_itemId_itemType_key" ON "CollectionItem"("collectionId", "itemId", "itemType");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "CollectionView_collectionId_userId_key" ON "CollectionView"("collectionId", "userId");
