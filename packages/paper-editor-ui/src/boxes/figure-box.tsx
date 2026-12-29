import type { ContentBlock } from "@thecontraction/paper-contracts";
import { pictureClass } from "@thecontraction/paper-reader";
import { Button } from "@thecontraction/ui-components/button";
import { useRef, useState } from "react";
import type { Row } from "../document/rows";
import { useEditor } from "../state/editor-context";
import { inlineFormat } from "../text-field/schema";
import { TextField } from "../text-field/text-field";
import { TextTools } from "../text-field/text-tools";
import { BoxFrame } from "./box-frame";

type Figure = Extract<ContentBlock, { type: "figure" }>;

export function FigureBox({ row, index, node }: { row: Row; index: number; node: Figure }) {
  const { edit, imageUrl, uploadImage } = useEditor();
  const input = useRef<HTMLInputElement>(null);
  const [upload, setUpload] = useState<{ busy: boolean; error?: string }>({ busy: false });
  const url = node.file === null ? undefined : imageUrl(node.file);

  const choose = async (image: File) => {
    if (!uploadImage) return;
    setUpload({ busy: true });
    try {
      const file = await uploadImage(image);
      edit(node, "file", { file });
      setUpload({ busy: false });
    } catch (error) {
      setUpload({ busy: false, error: error instanceof Error && error.message !== "" ? error.message : "The image could not be uploaded" });
    }
  };

  const width = (
    <label className="pe-setting">
      <span>Width {Math.round(node.width)}%</span>
      <input type="range" min={10} max={100} value={node.width} onChange={(event) => edit(node, "width", { width: Number(event.target.value) }, true)} />
    </label>
  );
  return (
    <BoxFrame row={row} index={index} settings={width}>
      <div className="pe-picture">
        <div>{url ? <img src={url} alt="" className={pictureClass(node.file!)} /> : node.file === null ? "Empty" : "Not found"}</div>
        <div>
          {node.file !== null && <p>{node.file}</p>}
          {uploadImage && (
            <>
              <Button variant="secondary" loading={upload.busy} onClick={() => input.current?.click()}>
                {node.file === null ? "Choose graphic" : "Replace graphic"}
              </Button>
              <input
                ref={input}
                type="file"
                accept="image/*"
                hidden
                aria-label="Graphic file"
                onChange={(event) => {
                  const image = event.target.files?.[0];
                  event.target.value = "";
                  if (image) void choose(image);
                }}
              />
            </>
          )}
          {upload.error && <p role="alert">{upload.error}</p>}
        </div>
      </div>
      <TextTools bold references>
        <TextField
          nodeId={node.id}
          name="main"
          format={inlineFormat}
          value={node.caption}
          onChange={(caption) => edit(node, "caption", { caption }, true)}
          label="Caption"
          placeholder="Caption"
        />
      </TextTools>
    </BoxFrame>
  );
}
