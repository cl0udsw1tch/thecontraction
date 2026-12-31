-- Folders made before there were owners belong to 'unknown' until they are given to somebody
ALTER TABLE "Folder" ADD COLUMN "owner" TEXT NOT NULL DEFAULT 'unknown';
ALTER TABLE "Folder" ALTER COLUMN "owner" DROP DEFAULT;

DROP INDEX "Folder_parentId_name_key";
CREATE UNIQUE INDEX "Folder_owner_parentId_name_key" ON "Folder"("owner", "parentId", "name") NULLS NOT DISTINCT;

-- Only a copy: the next search fills it again
TRUNCATE "PaperText";
ALTER TABLE "PaperText" ADD COLUMN "owner" TEXT NOT NULL;
