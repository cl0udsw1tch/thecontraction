import type { Writing } from "@thecontraction/journal-contracts";
import { publishArticle } from "@/lib/browser-api";
import { ConfirmDialog } from "./confirm-dialog";

type PublishDialogProps = { article: Pick<Writing, "id" | "slug" | "isPublished">; beforePublishing?: () => Promise<unknown>; onPublished: () => void; onClose: () => void };

export function PublishDialog({ article, beforePublishing, onPublished, onClose }: PublishDialogProps) {
  return (
    <ConfirmDialog
      title={article.isPublished ? "Replace the version readers see?" : "Publish this article?"}
      text={`Anyone can then read it at /articles/${article.slug}. You can take it down again.`}
      action="Publish"
      cancel="Not yet"
      onConfirm={async () => {
        await beforePublishing?.();
        await publishArticle(article.id);
        onPublished();
      }}
      onClose={onClose}
    />
  );
}
