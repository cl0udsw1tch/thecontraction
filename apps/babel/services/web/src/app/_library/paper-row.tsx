import type { PaperListing } from "@thecontraction/babel-contracts";
import { Button } from "@thecontraction/ui-components/button";
import { Dialog, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@thecontraction/ui-components/dialog";
import { Field } from "@thecontraction/ui-components/field";
import { Popover } from "@thecontraction/ui-components/popover";
import { Select } from "@thecontraction/ui-components/select";
import { Switch } from "@thecontraction/ui-components/switch";
import Link from "next/link";
import { useId, useState } from "react";
import { Highlighted } from "@/components/highlighted";
import { PaperTitle } from "@/components/paper-title";
import { When } from "@/components/when";
import { changePaper, deletePaper } from "@/lib/browser-api";
import type { FolderRow } from "@/lib/folders";
import { plainTitle } from "@/lib/titles";

type PaperRowProps = {
  paper: PaperListing;
  rows: FolderRow[];
  /** Shown when the list isn't of one folder. */
  folderName: string | undefined;
  words: string[];
  snippet: string | null;
  run: (action: () => Promise<unknown>) => Promise<void>;
};

export function PaperRow({ paper, rows, folderName, words, snippet, run }: PaperRowProps) {
  const id = useId();
  const [isDeleting, setDeleting] = useState(false);
  return (
    <li className="flex items-start gap-3 border-t border-border py-4">
      <div className="min-w-0 flex-1">
        <Link href={`/papers/${paper.id}`} className="text-[17px] leading-snug font-semibold wrap-anywhere hover:text-accent">
          <PaperTitle title={paper.title} words={words} />
        </Link>
        {snippet && (
          <p className="mt-0.5 text-sm wrap-anywhere text-fg-muted">
            <Highlighted text={snippet} words={words} />
          </p>
        )}
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm text-fg-muted">
          <When time={paper.updatedAt} />
          {folderName !== undefined && <span>in {folderName}</span>}
          {paper.inJournal && <span>in journal</span>}
          {paper.tags.map((tag) => (
            <span key={tag} className="max-w-full truncate rounded-full bg-surface-3 px-2.5 py-px text-[13px]">
              {tag}
            </span>
          ))}
        </div>
      </div>
      <Popover label={`More for ${plainTitle(paper.title)}`} trigger={<span className="text-xl leading-none">⋯</span>}>
        {(close) => (
          <>
            <Field label="Folder" htmlFor={`${id}-folder`}>
              <Select
                id={`${id}-folder`}
                value={paper.folderId ?? ""}
                onChange={(event) => {
                  const folderId = event.target.value || null;
                  close();
                  void run(() => changePaper(paper.id, { folderId }));
                }}
              >
                <option value="">Not in a folder</option>
                {rows.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.path}
                  </option>
                ))}
              </Select>
            </Field>
            <label className="flex h-8 cursor-pointer items-center justify-between text-sm">
              Show in journal
              <Switch checked={paper.inJournal} onCheckedChange={(inJournal) => void run(() => changePaper(paper.id, { inJournal }))} />
            </label>
            <Button
              variant="danger"
              onClick={() => {
                close();
                setDeleting(true);
              }}
            >
              Delete…
            </Button>
          </>
        )}
      </Popover>
      {isDeleting && (
        <Dialog open onOpenChange={setDeleting} aria-labelledby={`${id}-delete`}>
          <DialogHeader>
            <DialogTitle id={`${id}-delete`} className="wrap-anywhere">
              Delete “<PaperTitle title={paper.title} />”?
            </DialogTitle>
            <DialogDescription>
              The paper and its images are deleted for good.{paper.inJournal && " It is also shown in journal, and goes from there too."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setDeleting(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setDeleting(false);
                void run(() => deletePaper(paper.id));
              }}
            >
              Delete paper
            </Button>
          </DialogFooter>
        </Dialog>
      )}
    </li>
  );
}
