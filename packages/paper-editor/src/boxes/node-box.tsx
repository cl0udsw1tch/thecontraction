import type { Flow, Section, Statement } from "@thecontraction/tex-editor-contracts";
import { Button } from "@thecontraction/ui-components/button";
import { BOX_NAMES, boxTypeOf, type BoxType } from "../document/box-types";
import { joinParagraph, splitParagraph } from "../document/paragraphs";
import { INSIDE_LEVEL, isStatement, type Row } from "../document/rows";
import { addSubsection } from "../document/structure";
import { useEditor } from "../state/editor-context";
import { flowFormat, inlineFormat, listFormat } from "../text-field/schema";
import { TextField } from "../text-field/text-field";
import { TextTools } from "../text-field/text-tools";
import { BoxFrame } from "./box-frame";
import { FigureBox } from "./figure-box";
import { EquationField, SourceField } from "./source-fields";
import { TableBox } from "./table-box";
import { Toggle } from "./toggle";

const STATEMENT_HINTS: Partial<Record<BoxType, string>> = {
  proof: "Prove it…",
  definition: "Define it…",
  example: "Describe it…",
  remark: "Write a remark…",
};

/** One box, with the fields its type has. */
export function NodeBox({ row, index }: { row: Row; index: number }) {
  const { dispatch, rows, edit } = useEditor();
  const { node } = row;
  switch (node.type) {
    case "section":
      return (
        <BoxFrame row={row} index={index} settings={<Toggle label="Numbered" checked={node.numbered} onChange={(numbered) => edit(node, "numbered", { numbered })} />}>
          <TitleField node={node} level={row.level} />
        </BoxFrame>
      );
    case "paragraph": {
      const above = rows[index - 1];
      const hint = row.level === INSIDE_LEVEL && above && isStatement(above.node) ? (STATEMENT_HINTS[above.node.type] ?? "State it…") : "Write a paragraph…";
      return (
        <BoxFrame row={row} index={index}>
          <TextTools bold displayMaths references>
            <TextField
              nodeId={node.id}
              name="main"
              format={flowFormat}
              value={node.content}
              onChange={(content: Flow[]) => edit(node, "content", { content }, true)}
              label={BOX_NAMES.paragraph}
              placeholder={hint}
              onSplit={(parts, after) => dispatch({ type: "change", operation: (paper) => splitParagraph(paper, node.id, parts, after) })}
              onJoin={() => dispatch({ type: "change", operation: (paper) => joinParagraph(paper, node.id) })}
            />
          </TextTools>
        </BoxFrame>
      );
    }
    case "list":
      return (
        <BoxFrame row={row} index={index} settings={<Toggle label="Numbered" checked={node.ordered} onChange={(ordered) => edit(node, "ordered", { ordered })} />}>
          <TextTools bold displayMaths references>
            <TextField
              nodeId={node.id}
              name="main"
              format={listFormat}
              value={node.items}
              onChange={(items) => edit(node, "items", { items }, true)}
              label={BOX_NAMES.list}
              placeholder="First item"
              className={node.ordered ? "pe-items pe-items-numbered" : "pe-items"}
            />
          </TextTools>
        </BoxFrame>
      );
    case "equation":
      return (
        <BoxFrame row={row} index={index} settings={<Toggle label="Numbered" checked={node.numbered} onChange={(numbered) => edit(node, "numbered", { numbered })} />}>
          <EquationField nodeId={node.id} tex={node.tex} onChange={(tex) => edit(node, "tex", { tex }, true)} />
        </BoxFrame>
      );
    case "rawTex":
      return (
        <BoxFrame row={row} index={index}>
          <SourceField nodeId={node.id} label={BOX_NAMES.rawTex} placeholder="\any{TeX you like}" value={node.tex} onChange={(tex) => edit(node, "tex", { tex }, true)} />
        </BoxFrame>
      );
    case "figure":
      return <FigureBox row={row} index={index} node={node} />;
    case "table":
      return <TableBox row={row} index={index} node={node} />;
    default:
      return (
        <BoxFrame row={row} index={index}>
          <NameField node={node} type={boxTypeOf(row)} />
        </BoxFrame>
      );
  }
}

function TitleField({ node, level }: { node: Section; level: number }) {
  const { dispatch, edit } = useEditor();
  const addUnder = level < 3 && (
    <Button variant="secondary" size="sm" onClick={() => dispatch({ type: "change", operation: (paper) => addSubsection(paper, node.id) })}>
      + {level === 1 ? BOX_NAMES.subsection : BOX_NAMES.subsubsection}
    </Button>
  );
  return (
    <TextTools extra={addUnder}>
      <TextField
        nodeId={node.id}
        name="main"
        format={inlineFormat}
        value={node.title}
        onChange={(title) => edit(node, "title", { title }, true)}
        label="Heading"
        placeholder="Heading"
        className="pe-heading"
        canBeBold={false}
      />
    </TextTools>
  );
}

function NameField({ node, type }: { node: Statement; type: BoxType }) {
  const { state, edit } = useEditor();
  if (state.openId !== node.id && node.name.length === 0) return null;
  return (
    <TextTools>
      <TextField
        nodeId={node.id}
        name="main"
        format={inlineFormat}
        value={node.name}
        onChange={(name) => edit(node, "name", { name }, true)}
        label={`Name of the ${BOX_NAMES[type].toLowerCase()}`}
        placeholder="Name (optional)"
        canBeBold={false}
      />
    </TextTools>
  );
}
