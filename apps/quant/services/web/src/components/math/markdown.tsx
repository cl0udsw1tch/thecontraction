import "katex/dist/katex.min.css";
import type { Components, ExtraProps } from "react-markdown";
import Markdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkMath from "remark-math";
import { cn } from "@/lib/cn";

// react-markdown hands each component its AST node; it must not reach the DOM.
function withoutNode<P extends ExtraProps>(props: P): Omit<P, "node"> {
  const rest = { ...props };
  delete rest.node;
  return rest;
}

// Markdown mapped onto the design tokens rather than browser defaults. Raw HTML in the
// source is never rendered (react-markdown escapes it).
const COMPONENTS: Components = {
  h2: (props) => <h2 className="mt-8 mb-3 text-base font-medium text-fg first:mt-0" {...withoutNode(props)} />,
  h3: (props) => <h3 className="mt-6 mb-2 text-sm font-medium text-fg" {...withoutNode(props)} />,
  p: (props) => <p className="my-3 text-sm leading-relaxed text-pretty text-fg-muted" {...withoutNode(props)} />,
  ul: (props) => (
    <ul className="my-3 ml-5 list-disc space-y-2 text-sm text-fg-muted marker:text-fg-subtle" {...withoutNode(props)} />
  ),
  ol: (props) => (
    <ol className="my-3 ml-5 list-decimal space-y-4 text-sm text-fg-muted marker:text-fg-subtle" {...withoutNode(props)} />
  ),
  li: (props) => <li className="pl-1 leading-relaxed [&>p]:my-1.5" {...withoutNode(props)} />,
  strong: (props) => <strong className="font-medium text-fg" {...withoutNode(props)} />,
  code: (props) => <code className="font-mono text-xs text-fg" {...withoutNode(props)} />,
  a: (props) => (
    <a className="text-accent underline-offset-2 hover:underline" target="_blank" rel="noreferrer" {...withoutNode(props)} />
  ),
};

/** Markdown with `$inline$` and `$$display$$` LaTeX, typeset on the server with KaTeX. */
export function MathMarkdown({ children, className }: { children: string; className?: string }) {
  return (
    <div
      className={cn(
        "[&_.katex-display]:my-4 [&_.katex-display]:overflow-x-auto [&_.katex-display]:overflow-y-hidden [&_.katex-display]:py-1 [&_.katex-display]:text-fg",
        className,
      )}
    >
      <Markdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]} components={COMPONENTS}>
        {children}
      </Markdown>
    </div>
  );
}
