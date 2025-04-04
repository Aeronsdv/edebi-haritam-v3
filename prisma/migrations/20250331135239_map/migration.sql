/*
  Warnings:

  - The primary key for the `Marker` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `createdById` on the `Marker` table. All the data in the column will be lost.
  - You are about to drop the column `imageUrl` on the `Marker` table. All the data in the column will be lost.
  - You are about to drop the column `type` on the `Marker` table. All the data in the column will be lost.
  - You are about to drop the column `endMarkerId` on the `Route` table. All the data in the column will be lost.
  - You are about to drop the column `name` on the `Route` table. All the data in the column will be lost.
  - You are about to drop the column `startMarkerId` on the `Route` table. All the data in the column will be lost.
  - Added the required column `category` to the `Marker` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `Marker` table without a default value. This is not possible if the table is not empty.
  - Added the required column `title` to the `Route` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `Route` table without a default value. This is not possible if the table is not empty.

*/
-- CreateTable
CREATE TABLE "_RouteToMarkers" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,
    CONSTRAINT "_RouteToMarkers_A_fkey" FOREIGN KEY ("A") REFERENCES "Marker" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "_RouteToMarkers_B_fkey" FOREIGN KEY ("B") REFERENCES "Route" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Marker" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "lat" REAL NOT NULL,
    "lng" REAL NOT NULL,
    "category" TEXT NOT NULL,
    "image" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Marker" ("createdAt", "description", "id", "lat", "lng", "title") SELECT "createdAt", "description", "id", "lat", "lng", "title" FROM "Marker";
DROP TABLE "Marker";
ALTER TABLE "new_Marker" RENAME TO "Marker";
CREATE TABLE "new_Route" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "userId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Route_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Route" ("createdAt", "id", "userId") SELECT "createdAt", "id", "userId" FROM "Route";
DROP TABLE "Route";
ALTER TABLE "new_Route" RENAME TO "Route";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "_RouteToMarkers_AB_unique" ON "_RouteToMarkers"("A", "B");

-- CreateIndex
CREATE INDEX "_RouteToMarkers_B_index" ON "_RouteToMarkers"("B");
