"use client";

import type { Inline } from "@thecontraction/paper-contracts";
import { Maths } from "@thecontraction/paper-reader";
import { UNTITLED } from "@/lib/titles";
import { Highlighted } from "./highlighted";

/** A paper's title with its formulas. `words` are pointed out in it. */
export function PaperTitle({ title, words = [] }: { title: Inline[]; words?: string[] }) {
  if (title.length === 0) return UNTITLED;
  return title.map((part, index) => {
    if (part.type === "inlineMath") return <Maths key={index} tex={part.tex} />;
    if (part.type === "reference") return "…"; // its number is only known inside the paper
    const text = <Highlighted key={index} text={part.text} words={words} />;
    return part.italic ? <em key={index}>{text}</em> : text;
  });
}
