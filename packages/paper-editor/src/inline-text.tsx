import type { Flow } from "@thecontraction/tex-editor-contracts";
import { Maths } from "@thecontraction/paper-ui";
import { useEditor } from "./state/editor-context";

/** Text of the paper shown in the editor's own interface, such as a heading in the outline. */
export function InlineText({ content }: { content: Flow[] }) {
  const { labels } = useEditor();
  return content.map((part, index) => {
    if (part.type === "text") return part.text;
    if (part.type === "reference") return labels.get(part.targetId) ?? "??";
    return <Maths key={index} tex={part.tex} />;
  });
}
