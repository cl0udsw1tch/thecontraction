import type { Flow } from "@thecontraction/tex-editor-contracts";
import katex from "katex";
import { memo } from "react";
import { nodeElementId } from "./node-element";
import type { PaperInfo } from "./paper-info";

/** KaTeX escapes its input, and without `trust` it refuses commands that add links, images or HTML. */
export const mathsHtml = (tex: string, display = false) =>
  katex.renderToString(tex, { displayMode: display, throwOnError: false, strict: "ignore", trust: false });

/** Memoized, so changing a paper only draws the formulas that changed. */
export const Maths = memo(function Maths({ tex, display = false }: { tex: string; display?: boolean }) {
  return <span dangerouslySetInnerHTML={{ __html: mathsHtml(tex, display) }} />;
});

export function Text({ content, info }: { content: Flow[]; info: PaperInfo }) {
  return content.map((part, index) => <Part key={index} part={part} info={info} />);
}

function Part({ part, info }: { part: Flow; info: PaperInfo }) {
  switch (part.type) {
    case "text": {
      const text = part.italic ? <em>{part.text}</em> : part.text;
      return part.bold ? <strong>{text}</strong> : text;
    }
    case "inlineMath":
      return <Maths tex={part.tex} />;
    case "displayMath":
      return <Maths tex={part.tex} display />;
    case "reference": {
      const label = info.labels.get(part.targetId);
      if (label === undefined) return <strong className="paper-broken">??</strong>;
      return <a href={`#${nodeElementId(part.targetId)}`}>{label}</a>;
    }
  }
}
