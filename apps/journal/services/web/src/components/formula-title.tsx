import type { Flow } from "@thecontraction/paper-contracts";
import { Maths } from "@thecontraction/paper-reader";
import { UNTITLED } from "@/lib/titles";

/** An article's title with its formulas. */
export function FormulaTitle({ title }: { title: Flow[] }) {
  if (title.length === 0) return UNTITLED;
  return title.map((part, index) => {
    if (part.type === "reference") return "…"; // its number is only known inside the article
    if (part.type !== "text") return <Maths key={index} tex={part.tex} />;
    return part.italic ? <em key={index}>{part.text}</em> : part.text;
  });
}
