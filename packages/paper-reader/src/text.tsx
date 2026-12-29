import type { Flow } from "@thecontraction/paper-contracts";
import katex from "katex";
import { memo } from "react";
import { nodeElementId } from "./node-element";
import type { PaperInfo } from "./paper-info";

/** KaTeX escapes its input, and without `trust` it refuses commands that add links, images or HTML. */
const SAFE = { strict: "ignore", trust: false } as const;

export const mathsHtml = (tex: string, display = false) =>
  display ? `<span class="paper-display">${displayHtml(tex)}</span>` : katex.renderToString(tex, { ...SAFE, throwOnError: false });

/** These split all that is before them from all that is after, so `\displaystyle` in front would only reach the first half. */
const SPLITS_FORMULA = /\\(over|atop|choose|brace|brack|above)(?![A-Za-z])/;

/**
 * KaTeX only lets inline maths wrap, so a display formula is drawn as inline maths in display style, and wraps at `=`, `+` and the like.
 * What needs real display mode (`align`, `\tag`, ...) is refused inline and drawn that way: `FitEquations` makes it smaller if it is too wide.
 */
function displayHtml(tex: string): string {
  if (!SPLITS_FORMULA.test(tex)) {
    try {
      return katex.renderToString(`\\displaystyle ${tex}`, { ...SAFE, throwOnError: true });
    } catch {
      // Drawn below, where a mistake in the TeX shows as an error
    }
  }
  return katex.renderToString(tex, { ...SAFE, displayMode: true, throwOnError: false });
}

/** Memoized, so changing a paper only draws the formulas that changed. */
export const Maths = memo(function Maths({ tex, display = false }: { tex: string; display?: boolean }) {
  return <span dangerouslySetInnerHTML={{ __html: mathsHtml(tex, display) }} />;
});

/** Paragraphs of formatted text that aren't in a paper, so they can't refer to anything. */
export function FormattedText({ paragraphs }: { paragraphs: Flow[][] }) {
  const info: PaperInfo = { numbers: new Map(), labels: new Map(), imageUrl: () => undefined };
  return paragraphs.map((content, index) => (
    <p key={index}>
      <Text content={content} info={info} />
    </p>
  ));
}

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
