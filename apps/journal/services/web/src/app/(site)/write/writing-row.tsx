"use client";

import type { Writing } from "@thecontraction/journal-contracts";
import { Button, buttonVariants } from "@thecontraction/ui-components/button";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { FormulaTitle } from "@/components/formula-title";
import { PublishDialog } from "@/components/publish-dialog";
import { deleteArticle, takeDownArticle } from "@/lib/browser-api";
import { dayOf } from "@/lib/dates";
import { DetailsDialog } from "./details-dialog";

export function WritingRow({ article }: { article: Writing }) {
  const router = useRouter();
  const [open, setOpen] = useState<"publish" | "details" | "takeDown" | "delete" | null>(null);
  const close = () => setOpen(null);
  const { isPublished, publishedAt, hasChanges } = article;
  const state = isPublished ? `Published ${dayOf(publishedAt!)}` : article.kind === "pdf" ? "PDF" : `Edited ${dayOf(article.editedAt)}`;
  return (
    <div className="grid items-center gap-x-4 gap-y-1.5 border-t border-border py-2.5 md:grid-cols-[minmax(0,1fr)_auto]">
      <div>
        <h3 className="font-serif text-xl leading-[1.3] font-medium">
          {isPublished ? (
            <Link href={`/articles/${article.slug}`} className="hover:text-accent">
              <FormulaTitle title={article.title} />
            </Link>
          ) : (
            <FormulaTitle title={article.title} />
          )}
        </h3>
        <p className="text-sm text-fg-muted">
          {state}
          {hasChanges && ", with changes readers don't see yet"}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {article.kind === "paper" && (
          <Link href={`/edit/${article.id}`} className={buttonVariants({ variant: "secondary" })}>
            Edit
          </Link>
        )}
        <Button variant="secondary" onClick={() => setOpen("details")}>
          In the list
        </Button>
        {isPublished ? (
          <>
            {hasChanges && <Button onClick={() => setOpen("publish")}>Publish changes</Button>}
            <Button variant="secondary" onClick={() => setOpen("takeDown")}>
              Take down
            </Button>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={() => setOpen("delete")}>
              Delete
            </Button>
            <Button onClick={() => setOpen("publish")}>Publish</Button>
          </>
        )}
      </div>
      {open === "publish" && <PublishDialog article={article} onPublished={() => router.refresh()} onClose={close} />}
      {open === "details" && <DetailsDialog article={article} onClose={close} />}
      {open === "takeDown" && (
        <ConfirmDialog
          title="Take this article down?"
          text="Readers can no longer open it. It goes back to your drafts, and keeps its address and date for when you publish it again."
          action="Take down"
          onConfirm={() => takeDownArticle(article.id).then(() => router.refresh())}
          onClose={close}
        />
      )}
      {open === "delete" && (
        <ConfirmDialog
          title="Delete this draft?"
          text="Its text and images are deleted for good."
          action="Delete"
          isDanger
          onConfirm={() => deleteArticle(article.id).then(() => router.refresh())}
          onClose={close}
        />
      )}
    </div>
  );
}
