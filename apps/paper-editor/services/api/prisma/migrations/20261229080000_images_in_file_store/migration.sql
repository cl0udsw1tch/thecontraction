-- Images move to the file store (a folder or S3). SQL can't write there, so this refuses to drop any that are still here.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "Image") THEN
    RAISE EXCEPTION 'There are images in the database. Copy them to the file store as <paperId>/<name> first.';
  END IF;
END $$;

-- AlterTable
ALTER TABLE "Image" DROP COLUMN "content";
