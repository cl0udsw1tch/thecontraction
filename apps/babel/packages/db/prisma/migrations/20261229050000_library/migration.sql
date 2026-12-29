-- The first design stored loose files with revisions and render runs. It was never used: papers are kept by the paper editor.
DROP TABLE "Artifact", "RenderRun", "FileIndex", "RevisionEntry", "Revision", "ProjectFile", "Blob", "ProjectTag", "Project", "Tag", "Folder", "User";
DROP TYPE "RevisionKind", "RenderStatus", "ArtifactKind";

CREATE TABLE "Folder" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "parentId" UUID,

    CONSTRAINT "Folder_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PaperFolder" (
    "paperId" UUID NOT NULL,
    "folderId" UUID NOT NULL,

    CONSTRAINT "PaperFolder_pkey" PRIMARY KEY ("paperId")
);

CREATE TABLE "PaperText" (
    "paperId" UUID NOT NULL,
    "revision" INTEGER NOT NULL,
    "text" TEXT NOT NULL,
    "search" TEXT NOT NULL,

    CONSTRAINT "PaperText_pkey" PRIMARY KEY ("paperId")
);

-- NULLS NOT DISTINCT: names are also unique at the top level, where parentId is null
CREATE UNIQUE INDEX "Folder_parentId_name_key" ON "Folder"("parentId", "name") NULLS NOT DISTINCT;
CREATE INDEX "PaperFolder_folderId_idx" ON "PaperFolder"("folderId");

ALTER TABLE "Folder" ADD CONSTRAINT "Folder_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Folder"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PaperFolder" ADD CONSTRAINT "PaperFolder_folderId_fkey" FOREIGN KEY ("folderId") REFERENCES "Folder"("id") ON DELETE CASCADE ON UPDATE CASCADE;
