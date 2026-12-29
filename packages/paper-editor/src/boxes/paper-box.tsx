import type { Paper } from "@thecontraction/tex-editor-contracts";
import { Button } from "@thecontraction/ui-components/button";
import { useEffect, useRef, useState } from "react";
import { useEditor } from "../state/editor-context";
import { inlineFormat } from "../text-field/schema";
import { TextField } from "../text-field/text-field";
import { TextTools } from "../text-field/text-tools";
import { TagsField } from "./box-frame";

/** The paper itself: title, authors and tags. Always first, and it can't be moved or deleted. */
export function PaperBox({ paper }: { paper: Paper }) {
  const { state, editPaper } = useEditor();
  const isOpen = state.openId === paper.id;
  return (
    <div className="pe-box pe-paper" data-box-id={paper.id} data-open={isOpen || undefined}>
      <div className="pe-top">
        <span className="pe-fixed-type">Paper</span>
        <span className="pe-number" />
        {!isOpen && paper.tags.length > 0 && (
          <span className="pe-tags">
            {paper.tags.map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </span>
        )}
      </div>
      <div className="pe-body">
        <TextTools>
          <TextField
            nodeId={paper.id}
            name="main"
            format={inlineFormat}
            value={paper.title}
            onChange={(title) => editPaper("title", { title }, true)}
            label="Paper title"
            placeholder="Paper title"
            className="pe-heading"
            canBeBold={false}
          />
          <Authors authors={paper.authors} isOpen={isOpen} />
        </TextTools>
        {isOpen && (
          <div className="pe-settings">
            <TagsField id={paper.id} tags={paper.tags} onChange={(tags) => editPaper("tags", { tags })} />
          </div>
        )}
      </div>
    </div>
  );
}

const complete = (drafts: string[]) => drafts.map((author) => author.trim()).filter((author) => author !== "");
const isSame = (a: string[], b: string[]) => a.length === b.length && a.every((author, index) => author === b[index]);

function Authors({ authors, isOpen }: { authors: string[]; isOpen: boolean }) {
  const { editPaper } = useEditor();
  // Names as typed, blank ones included. Only complete names reach the paper
  const [drafts, setDrafts] = useState(authors);
  if (!isSame(complete(drafts), authors)) setDrafts(authors);
  const list = useRef<HTMLDivElement>(null);
  const focusLast = useRef(false);
  useEffect(() => {
    if (!focusLast.current) return;
    focusLast.current = false;
    [...(list.current?.querySelectorAll("input") ?? [])].at(-1)?.focus({ preventScroll: true });
  });

  const change = (next: string[], typing = false) => {
    setDrafts(next);
    if (!isSame(complete(next), authors)) editPaper("authors", { authors: complete(next) }, typing);
  };
  const add = () => {
    focusLast.current = true;
    setDrafts([...drafts, ""]);
  };

  if (!isOpen) return authors.length > 0 && <p className="pe-authors-closed">{authors.join(", ")}</p>;
  return (
    <div ref={list} className="pe-authors">
      {drafts.map((author, index) => (
        <span key={index}>
          <input
            value={author}
            placeholder="Author"
            aria-label={`Author ${index + 1}`}
            maxLength={200}
            onChange={(event) => change(drafts.with(index, event.target.value), true)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing || event.ctrlKey || event.metaKey) return;
              event.preventDefault();
              add();
            }}
          />
          <button type="button" aria-label={`Remove author ${index + 1}`} onClick={() => change(drafts.toSpliced(index, 1))}>
            ×
          </button>
        </span>
      ))}
      <Button variant="secondary" onClick={add}>
        + Author
      </Button>
    </div>
  );
}
