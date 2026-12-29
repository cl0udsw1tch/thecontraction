import { useEffect, useRef, useState } from "react";
import { BOX_NAMES, boxTypeOf } from "../document/box-types";
import { BLOCK_LEVEL, INSIDE_LEVEL, ancestors, groupEnd, indexOfNode, isStatement, type Row } from "../document/rows";
import { addBox } from "../document/structure";
import { ChevronIcon } from "../icons";
import { InlineText } from "../inline-text";
import { byDataId, scrollToSee } from "../scroll";
import { useEditor } from "../state/editor-context";
import { hiddenIds } from "../state/editor-state";

const isListed = ({ node }: Row) => node.type === "section" || isStatement(node) || node.type === "equation" || node.type === "figure" || node.type === "table";

/** The paper's sections and the things in them. Boxes can be dropped on it. */
export function Outline({ onPick }: { onPick: (id: string) => void }) {
  const { state, dispatch, rows } = useEditor();
  const [closed, setClosed] = useState<ReadonlySet<string>>(new Set());
  const list = useRef<HTMLElement>(null);
  const hidden = hiddenIds(rows, closed);

  // The open box, or the nearest thing it belongs to that is listed
  const open = indexOfNode(rows, state.openId ?? state.sectionId);
  const current = [open, ...ancestors(rows, open)].map((index) => rows[index]).find((row) => row && isListed(row) && !hidden.has(row.node.id))?.node.id;
  useEffect(() => {
    if (current !== undefined) scrollToSee(list.current, byDataId(list.current, "data-outline-id", current));
  }, [current]);

  const toggle = (id: string) => {
    const next = new Set(closed);
    if (!next.delete(id)) next.add(id);
    setClosed(next);
  };

  let depth = 0;
  return (
    <nav ref={list} className="pe-outline" aria-label="Contents">
      {rows.map((row, index) => {
        const { node, level } = row;
        if (level < BLOCK_LEVEL) depth = level;
        if (!isListed(row) || hidden.has(node.id)) return null;
        const isHeading = node.type === "section";
        const hasContents = isHeading && rows.slice(index + 1, groupEnd(rows, index)).some(isListed);
        const indent = isHeading ? level - 1 : depth + (level === INSIDE_LEVEL ? 1 : 0);
        return (
          <div key={node.id} data-outline-id={node.id} className={isHeading ? "pe-outline-heading" : undefined} style={{ paddingLeft: indent * 14 }} data-current={node.id === current || undefined}>
            {hasContents ? (
              <button type="button" className="pe-outline-toggle" aria-expanded={!closed.has(node.id)} aria-label="Show what is in this section" onClick={() => toggle(node.id)}>
                <ChevronIcon />
              </button>
            ) : (
              <span className="pe-outline-toggle" />
            )}
            <button type="button" className="pe-outline-name" aria-current={node.id === current || undefined} onClick={() => onPick(node.id)}>
              <OutlineName row={row} />
            </button>
          </div>
        );
      })}
      <button
        type="button"
        className="pe-outline-add"
        onClick={() => dispatch({ type: "change", operation: (paper) => addBox(paper, "section", { index: rows.length, inside: false }) })}
      >
        + Section
      </button>
    </nav>
  );
}

function OutlineName({ row }: { row: Row }) {
  const { numbers, labels } = useEditor();
  const { node } = row;
  const number = numbers.get(node.id);
  if (node.type === "section") {
    return (
      <>
        {number !== undefined && <span className="pe-outline-number">{number}</span>}
        {node.title.length > 0 ? <InlineText content={node.title} /> : `Untitled ${BOX_NAMES[boxTypeOf(row)].toLowerCase()}`}
      </>
    );
  }
  if (node.type === "equation") return number === undefined ? "Equation" : `Equation (${number})`;
  return (
    <>
      {labels.get(node.id) ?? BOX_NAMES[boxTypeOf(row)]}
      {isStatement(node) && node.name.length > 0 && (
        <>
          : <InlineText content={node.name} />
        </>
      )}
    </>
  );
}
