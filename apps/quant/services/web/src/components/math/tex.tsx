import katex from "katex";
import "katex/dist/katex.min.css";
import { cn } from "@/lib/cn";

type TexProps = {
  latex: string;
  display?: boolean;
  className?: string;
};

/**
 * LaTeX rendered with KaTeX. Rendering is synchronous and DOM-free, so this works as a
 * Server Component: the page ships the typeset HTML, not KaTeX itself.
 */
export function Tex({ latex, display = false, className }: TexProps) {
  const html = katex.renderToString(latex, {
    displayMode: display,
    throwOnError: false,
    output: "htmlAndMathml",
  });

  return (
    <span
      className={cn(display && "block overflow-x-auto overflow-y-hidden py-1", className)}
      // KaTeX escapes its input; the markup it returns is safe to inject.
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
