-- CreateTable
CREATE TABLE "ArtistWait" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "id_name" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "image" TEXT,
    "gallery" JSONB,
    "content_tr" TEXT,
    "content_en" TEXT,
    "content_edb" TEXT,
    "content_edb_en" TEXT,
    "map" JSONB,
    "source" JSONB,
    "createdAt" DATETIME NOT NULL,
    "updatedAt" DATETIME NOT NULL,
    "updateUser" JSONB,
    "isPublished" BOOLEAN NOT NULL DEFAULT false
);

-- CreateTable
CREATE TABLE "BookWait" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "id_name" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "image" TEXT,
    "content" TEXT,
    "content_info" TEXT,
    "content_summary" TEXT,
    "content_section" TEXT,
    "content_critism" TEXT,
    "content_edb" TEXT,
    "book_type" TEXT,
    "book_writer" TEXT,
    "book_writer_id" TEXT,
    "book_date" TEXT,
    "createdAt" DATETIME NOT NULL,
    "updatedAt" DATETIME NOT NULL,
    "updateUser" JSONB,
    "isPublished" BOOLEAN NOT NULL DEFAULT false
);
