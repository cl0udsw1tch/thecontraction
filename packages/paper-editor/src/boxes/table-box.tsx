import type { ContentBlock } from "@thecontraction/tex-editor-contracts";
import { Button } from "@thecontraction/ui-components/button";
import type { Row } from "../document/rows";
import { useEditor } from "../state/editor-context";
import { inlineFormat } from "../text-field/schema";
import { TextField } from "../text-field/text-field";
import { TextTools } from "../text-field/text-tools";
import { BoxFrame } from "./box-frame";

type Table = Extract<ContentBlock, { type: "table" }>;

export function TableBox({ row, index, node }: { row: Row; index: number; node: Table }) {
  const { edit } = useEditor();
  const { rows } = node;
  const columns = rows[0]?.length ?? 0;
  const resize = (next: Table["rows"]) => edit(node, "rows", { rows: next });
  const size = (
    <>
      <Button variant="secondary" size="sm" onClick={() => resize([...rows, Array.from({ length: columns }, () => [])])}>
        Add row
      </Button>
      <Button variant="secondary" size="sm" disabled={rows.length < 2} onClick={() => resize(rows.slice(0, -1))}>
        Remove row
      </Button>
      <Button variant="secondary" size="sm" onClick={() => resize(rows.map((cells) => [...cells, []]))}>
        Add column
      </Button>
      <Button variant="secondary" size="sm" disabled={columns < 2} onClick={() => resize(rows.map((cells) => cells.slice(0, -1)))}>
        Remove column
      </Button>
    </>
  );
  return (
    <BoxFrame row={row} index={index}>
      <TextTools bold references extra={size}>
        <TextField
          nodeId={node.id}
          name="main"
          format={inlineFormat}
          value={node.caption}
          onChange={(caption) => edit(node, "caption", { caption }, true)}
          label="Caption"
          placeholder="Caption"
        />
        <div className="pe-cells">
          <table>
            <tbody>
              {rows.map((cells, y) => (
                <tr key={y}>
                  {cells.map((cell, x) => (
                    <td key={x}>
                      <TextField
                        nodeId={node.id}
                        name={`${y},${x}`}
                        format={inlineFormat}
                        value={cell}
                        onChange={(content) => edit(node, `cell ${y},${x}`, { rows: rows.with(y, cells.with(x, content)) }, true)}
                        label={`Row ${y + 1}, column ${x + 1}`}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </TextTools>
    </BoxFrame>
  );
}
