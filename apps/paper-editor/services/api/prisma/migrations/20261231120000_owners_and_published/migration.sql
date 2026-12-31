-- Papers made before there were owners belong to 'unknown' until they are given to somebody
ALTER TABLE "Paper" ADD COLUMN "owner" TEXT NOT NULL DEFAULT 'unknown';
ALTER TABLE "Paper" ALTER COLUMN "owner" DROP DEFAULT;

ALTER TABLE "Paper" ADD COLUMN "publishedDocument" JSON, ADD COLUMN "publishedRevision" INTEGER;

CREATE INDEX "Paper_owner_idx" ON "Paper"("owner");
