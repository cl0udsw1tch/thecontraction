"use client";

import type { Paper } from "@thecontraction/paper-contracts";
import { Autosave, PaperEditor, SaveConflict, type SaveStatus } from "@thecontraction/paper-editor-ui";
import { Button, buttonVariants } from "@thecontraction/ui-components/button";
import { cn } from "@thecontraction/ui-components/cn";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { LibraryLink } from "@/components/library-link";
import { PaperTitle } from "@/components/paper-title";
import { TopBar } from "@/components/top-bar";
import { CallFailed, imageUrl, openPaper, savePaper, uploadImage } from "@/lib/browser-api";

const STATUS: Record<SaveStatus, string> = {
  saved: "Saved",
  unsaved: "Not saved yet",
  saving: "Saving…",
  failed: "Could not save. Trying again…",
  conflict: "Changed in another tab",
};

export function EditPaper({ id }: { id: string }) {
  const [opened, setOpened] = useState<{ revision: number; paper: Paper }>();
  const [problem, setProblem] = useState<string>();
  useEffect(() => {
    let isCurrent = true;
    openPaper(id).then(
      (found) => isCurrent && setOpened(found),
      (error: unknown) => isCurrent && setProblem(error instanceof Error ? error.message : String(error)),
    );
    return () => {
      isCurrent = false;
    };
  }, [id]);

  if (opened) return <Editing id={id} {...opened} />;
  return (
    <>
      <TopBar>
        <LibraryLink className={buttonVariants({ variant: "secondary" })}>Library</LibraryLink>
      </TopBar>
      <main className="flex flex-col items-start gap-4 p-6">
        {problem === undefined ? (
          <p role="status">Opening…</p>
        ) : (
          <>
            <p role="alert">{problem}</p>
            <Button onClick={() => window.location.reload()}>Try again</Button>
          </>
        )}
      </main>
    </>
  );
}

/** Saves versions of a paper one after the other, each over the one before. */
function paperSaver(id: string, revision: number) {
  let current = revision;
  return async (paper: Paper) => {
    try {
      current = await savePaper(id, current, paper);
    } catch (error) {
      throw error instanceof CallFailed && error.status === 409 ? new SaveConflict() : error;
    }
  };
}

function Editing({ id, revision, paper }: { id: string; revision: number; paper: Paper }) {
  const router = useRouter();
  const [status, setStatus] = useState<SaveStatus>("saved");
  const [title, setTitle] = useState(paper.title);
  const autosave = useMemo(() => new Autosave(paperSaver(id, revision), setStatus), [id, revision]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (autosave.status !== "saved") event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      // Also when leaving with the browser's Back. Pages it kept from before the changes are read again
      void autosave.flush().then(() => router.refresh());
    };
  }, [autosave, router]);

  /** Saves first. After a conflict there is nothing left that can be saved, so leaving is fine. */
  const canLeave = useCallback(async () => {
    await autosave.flush();
    return autosave.status === "saved" || autosave.status === "conflict";
  }, [autosave]);
  const onChange = useCallback(
    (latest: Paper) => {
      setTitle(latest.title);
      autosave.change(latest);
    },
    [autosave],
  );

  return (
    <div className="flex h-dvh flex-col">
      <TopBar>
        <LibraryLink className={buttonVariants({ variant: "secondary" })} beforeLeaving={canLeave}>
          Library
        </LibraryLink>
        <span className="min-w-0 flex-1 truncate">
          <PaperTitle title={title} />
        </span>
        <span role="status" data-save={status} className={cn("text-right text-sm text-fg-muted", (status === "failed" || status === "conflict") && "text-negative")}>
          {STATUS[status]}
        </span>
        <Link
          href={`/papers/${id}`}
          className={buttonVariants()}
          onClick={async (event) => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return; // opens elsewhere
            event.preventDefault();
            if (await canLeave()) router.push(`/papers/${id}`);
          }}
        >
          Done
        </Link>
      </TopBar>
      {status === "conflict" && (
        <div role="alert" className="flex flex-wrap items-center gap-3 border-b border-border bg-surface-2 px-5 py-2.5 text-sm">
          <span className="min-w-0 flex-1">This paper was changed in another tab or app. Your changes since then are not saved here: copy what you need, then load the new version.</span>
          <Button size="sm" onClick={() => window.location.reload()}>
            Load the new version
          </Button>
        </div>
      )}
      <PaperEditor className="min-h-0 flex-1" initialPaper={paper} onChange={onChange} imageUrl={(file) => imageUrl(id, file)} uploadImage={(image) => uploadImage(id, image)} />
    </div>
  );
}
