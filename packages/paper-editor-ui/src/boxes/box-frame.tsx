import { Button } from "@thecontraction/ui-components/button";
import { Select } from "@thecontraction/ui-components/select";
import { TagInput } from "@thecontraction/ui-components/tag-input";
import { useEffect, useRef, type ReactNode } from "react";
import { BOX_GROUPS, BOX_NAMES, boxTypeOf, boxTypesAllowed, type BoxType } from "../document/box-types";
import { changeType } from "../document/retype";
import { groupEnd, isStatement, type Row } from "../document/rows";
import { boxCount, deleteBox, duplicateBox, moveBox, placeAbove, placeBelow, type Place } from "../document/structure";
import { ChevronIcon, DeleteIcon, DownIcon, DuplicateIcon, GripIcon, UpIcon } from "../icons";
import { useEditor } from "../state/editor-context";

/** The buttons of a box can take focus back after a change has redrawn the box somewhere else. */
let refocus: { id: string; action: string } | null = null;

/** What every box has around its own fields: type, buttons, and tags when it is open. */
export function BoxFrame({ row, index, children, settings }: { row: Row; index: number; children: ReactNode; settings?: ReactNode }) {
  const { state, dispatch, rows, numbers, edit } = useEditor();
  const { node } = row;
  const type = boxTypeOf(row);
  const inner = groupEnd(rows, index) - index - 1;
  const isMinimized = state.minimized.has(node.id);
  const isOpen = state.openId === node.id;
  const isOnlySection = row.level === 1 && state.paper.sections.length === 1;
  const above = placeAbove(rows, node.id, state.minimized);
  const below = placeBelow(rows, node.id, state.minimized);
  const element = useRef<HTMLDivElement>(null);
  const contents = isStatement(node) ? `in this ${BOX_NAMES[type].toLowerCase()}` : "under this heading";

  useEffect(() => {
    if (refocus?.id !== node.id) return;
    element.current?.querySelector<HTMLElement>(`[data-action="${refocus.action}"]`)?.focus({ preventScroll: true });
    refocus = null;
  });

  const move = (action: string, place: Place | null) => {
    if (!place) return;
    refocus = { id: node.id, action };
    dispatch({ type: "change", operation: (paper) => moveBox(paper, node.id, place) });
  };
  const remove = () => {
    // A statement with a single box is deleted with it; a heading's contents are always asked about
    if (inner > (isStatement(node) ? 1 : 0)) dispatch({ type: "askDelete", id: node.id });
    else dispatch({ type: "change", operation: (paper) => deleteBox(paper, node.id) });
  };

  return (
    <div ref={element} className={`pe-box pe-${type}`} data-box-id={node.id} data-open={isOpen || undefined}>
      <div className="pe-top">
        <span className="pe-grip" data-grip title="Drag to move">
          <GripIcon />
        </span>
        {inner > 0 && (
          <Button
            variant="ghost"
            size="icon"
            className="pe-fold"
            aria-expanded={!isMinimized}
            aria-label={`${isMinimized ? "Expand" : "Minimize"} everything ${contents}`}
            onClick={() => dispatch({ type: "toggleMinimized", id: node.id })}
          >
            <ChevronIcon />
          </Button>
        )}
        <Select
          aria-label="Type of box"
          className="pe-type"
          value={type}
          disabled={isOnlySection}
          title={isOnlySection ? "A paper needs at least one section" : undefined}
          onChange={(event) => {
            const to = event.target.value as BoxType;
            dispatch({ type: "change", operation: (paper) => changeType(paper, node.id, to) });
          }}
        >
          {BOX_GROUPS.map(({ name, types }) => {
            const allowed = types.filter((option) => boxTypesAllowed(row, option));
            return (
              allowed.length > 0 && (
                <optgroup key={name} label={name}>
                  {allowed.map((option) => (
                    <option key={option} value={option}>
                      {BOX_NAMES[option]}
                    </option>
                  ))}
                </optgroup>
              )
            );
          })}
        </Select>
        <span className="pe-number">{numbers.get(node.id)}</span>
        {isMinimized && inner > 0 && <span className="pe-count">{boxCount(inner)} hidden</span>}
        {!isOpen && node.tags.length > 0 && (
          <span className="pe-tags">
            {node.tags.map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </span>
        )}
        <span className="pe-actions">
          <Button variant="ghost" size="icon" data-action="up" aria-label="Move up" disabled={!above} onClick={() => move("up", above)}>
            <UpIcon />
          </Button>
          <Button variant="ghost" size="icon" data-action="down" aria-label="Move down" disabled={!below} onClick={() => move("down", below)}>
            <DownIcon />
          </Button>
          <Button variant="ghost" size="icon" className="pe-duplicate" aria-label="Duplicate" onClick={() => dispatch({ type: "change", operation: (paper) => duplicateBox(paper, node.id) })}>
            <DuplicateIcon />
          </Button>
          <Button variant="ghost" size="icon" className="hover:text-negative" aria-label="Delete" onClick={remove}>
            <DeleteIcon />
          </Button>
        </span>
      </div>
      <div className="pe-body">
        {children}
        {isOpen && (
          <div className="pe-settings">
            <TagsField id={node.id} tags={node.tags} onChange={(tags) => edit(node, "tags", { tags })} />
            {settings}
          </div>
        )}
        {state.deletingId === node.id && <DeleteQuestion id={node.id} inner={inner} contents={contents} isStatement={isStatement(node)} />}
      </div>
    </div>
  );
}

export function TagsField({ id, tags, onChange }: { id: string; tags: string[]; onChange: (tags: string[]) => void }) {
  return (
    <div className="pe-setting pe-setting-wide">
      <span>Tags</span>
      <TagInput key={id} aria-label="Add a tag" tags={tags} onChange={onChange} />
    </div>
  );
}

function DeleteQuestion({ id, inner, contents, isStatement }: { id: string; inner: number; contents: string; isStatement: boolean }) {
  const { state, dispatch } = useEditor();
  const cancel = useRef<HTMLButtonElement>(null);
  useEffect(() => cancel.current?.focus({ preventScroll: true }), []);
  const refusal = deleteBox(state.paper, id, true);
  const canKeep = refusal !== null && !("refused" in refusal);
  const remove = (keepContents: boolean) => dispatch({ type: "change", operation: (paper) => deleteBox(paper, id, keepContents) });
  return (
    <div className="pe-question" role="group" aria-label="Delete">
      <p>
        {boxCount(inner)} {contents}.{!canKeep && " It can't be deleted without them."}
      </p>
      <Button variant="secondary" disabled={!canKeep} onClick={() => remove(true)}>
        {isStatement ? "Keep the boxes" : "Delete heading only"}
      </Button>
      <Button variant="danger" onClick={() => remove(false)}>
        Delete all {inner + 1}
      </Button>
      <Button ref={cancel} variant="ghost" onClick={() => dispatch({ type: "askDelete", id: null })}>
        Cancel
      </Button>
    </div>
  );
}
