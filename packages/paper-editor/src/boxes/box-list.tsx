import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { BOX_NAMES, boxTypeOf } from "../document/box-types";
import { BLOCK_LEVEL, groupEnd, isStatement, sectionSpan } from "../document/rows";
import { byDataId, scrollToSee } from "../scroll";
import { useEditor } from "../state/editor-context";
import { hiddenIds } from "../state/editor-state";
import { AddBox } from "./add-box";
import { NodeBox } from "./node-box";
import { PaperBox } from "./paper-box";

/** The boxes of the section shown, each one indented a step under its heading. */
export function BoxList({ sectionIndex }: { sectionIndex: number }) {
  const { state, rows } = useEditor();
  const { paper, minimized, opened, openId, sectionId } = state;
  const { start, end } = sectionSpan(rows, sectionIndex);
  const hidden = hiddenIds(rows, minimized);
  const pane = useRef<HTMLDivElement>(null);
  useKeepInPlace(pane);

  useLayoutEffect(() => {
    pane.current!.scrollTop = 0;
  }, [sectionId]);
  useEffect(() => {
    if (openId !== null && opened.from !== "box") scrollToSee(pane.current, byDataId(pane.current, "data-box-id", openId));
    // Only when something is opened, not whenever the open box changes size
  }, [opened]); // eslint-disable-line react-hooks/exhaustive-deps

  const items: ReactNode[] = [];
  let depth = 0;
  for (let index = start; index < end; index++) {
    const row = rows[index]!;
    if (row.level < BLOCK_LEVEL) depth = row.level;
    if (hidden.has(row.node.id) || row.level > BLOCK_LEVEL) continue;
    const box = isStatement(row.node) ? <StatementPanel key={row.node.id} index={index} isMinimized={minimized.has(row.node.id)} /> : <NodeBox row={row} index={index} />;
    items.push(
      <div key={row.node.id} data-depth={row.level < BLOCK_LEVEL ? row.level - 1 : depth}>
        <AddBox place={{ index, inside: false }} isAboveSection={sectionIndex > 0 && index === start} />
        {box}
      </div>,
    );
  }
  return (
    <div ref={pane} className="pe-write" role="region" aria-label="Boxes">
      <div className="pe-boxes">
        {sectionIndex === 0 && <PaperBox paper={paper} />}
        {items}
        <div data-depth={depth}>
          <AddBox place={{ index: end, inside: false }} text="+ Add a box" className="pe-gap-last" />
        </div>
      </div>
    </div>
  );
}

/** A definition, theorem, proof and so on, around its own boxes. */
function StatementPanel({ index, isMinimized }: { index: number; isMinimized: boolean }) {
  const { rows } = useEditor();
  const row = rows[index]!;
  const end = groupEnd(rows, index);
  const type = boxTypeOf(row);
  return (
    <div className={`pe-statement pe-statement-${type}`}>
      <NodeBox row={row} index={index} />
      {!isMinimized && (
        <div className="pe-inside">
          {rows.slice(index + 1, end).map((inner, offset) => (
            <div key={inner.node.id}>
              <AddBox place={{ index: index + 1 + offset, inside: true }} />
              <NodeBox row={inner} index={index + 1 + offset} />
            </div>
          ))}
          <AddBox place={{ index: end, inside: true }} text={`+ Add to this ${BOX_NAMES[type].toLowerCase()}`} className="pe-gap-end" />
        </div>
      )}
    </div>
  );
}

/** Opening a box closes another one, which may be above it. The box that was pressed must not move away from the pointer. */
function useKeepInPlace(pane: { current: HTMLDivElement | null }) {
  const pressed = useRef<{ id: string; top: number } | null>(null);
  useEffect(() => {
    const element = pane.current!;
    const remember = (event: Event) => {
      const box = (event.target as Element).closest<HTMLElement>("[data-box-id]");
      pressed.current = box && { id: box.dataset.boxId!, top: box.getBoundingClientRect().top };
      // Later changes, such as typing, have nothing to do with this press
      setTimeout(() => (pressed.current = null), 100);
    };
    element.addEventListener("click", remember, true);
    return () => element.removeEventListener("click", remember, true);
  }, [pane]);
  useLayoutEffect(() => {
    const box = pressed.current && byDataId(pane.current, "data-box-id", pressed.current.id);
    if (box && pressed.current) pane.current!.scrollTop += box.getBoundingClientRect().top - pressed.current.top;
  });
}
