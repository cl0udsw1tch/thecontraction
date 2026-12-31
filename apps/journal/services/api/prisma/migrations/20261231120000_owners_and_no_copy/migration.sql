-- The published text moves to the paper editor's database, which this migration can't reach. Copies of articles that aren't
-- published are of no use, but one that readers see must not be lost.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM "Article" WHERE "isPublished" AND "document" IS NOT NULL) THEN
    RAISE EXCEPTION 'Take the published articles down first, and publish them again after this migration';
  END IF;
END $$;
ALTER TABLE "Article" DROP COLUMN "document", DROP COLUMN "revision";

-- What was written before there were owners belongs to 'unknown' until it is given to somebody
ALTER TABLE "Article" ADD COLUMN "owner" TEXT NOT NULL DEFAULT 'unknown';
ALTER TABLE "Article" ALTER COLUMN "owner" DROP DEFAULT;
ALTER TABLE "Solution" ADD COLUMN "owner" TEXT NOT NULL DEFAULT 'unknown';
ALTER TABLE "Solution" ALTER COLUMN "owner" DROP DEFAULT;
