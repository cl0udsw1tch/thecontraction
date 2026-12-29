import type { Paper } from "./paper.js";
import { walkPaper } from "./tree.js";

/**
 * The number of every numbered node, by id: "2.1" for a subsection, "3" for a theorem. Nodes without a number
 * (proofs, lists, unnumbered sections and equations, ...) are absent.
 *
 * Counts like LaTeX: statements share one counter, equations, figures and tables have their own, and an unnumbered
 * section doesn't advance or reset the section counters.
 */
export function numberPaper(paper: Paper): Map<string, string> {
  const numbers = new Map<string, string>();
  let [section, subsection, subsubsection, statement, equation, figure, table] = [0, 0, 0, 0, 0, 0, 0];

  for (const found of walkPaper(paper)) {
    const { id } = found.node;
    if (found.kind === "section") {
      if (!found.node.numbered) continue;
      if (found.level === "section") {
        section += 1;
        subsection = subsubsection = 0;
        numbers.set(id, `${section}`);
      } else if (found.level === "subsection") {
        subsection += 1;
        subsubsection = 0;
        numbers.set(id, `${section}.${subsection}`);
      } else {
        subsubsection += 1;
        numbers.set(id, `${section}.${subsection}.${subsubsection}`);
      }
      continue;
    }
    switch (found.node.type) {
      case "equation":
        if (found.node.numbered) numbers.set(id, `${(equation += 1)}`);
        break;
      case "figure":
        numbers.set(id, `${(figure += 1)}`);
        break;
      case "table":
        numbers.set(id, `${(table += 1)}`);
        break;
      case "paragraph":
      case "list":
      case "rawTex":
      case "proof":
        break;
      default:
        numbers.set(id, `${(statement += 1)}`);
    }
  }
  return numbers;
}

const capitalize = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/**
 * What a reference to each numbered node reads as, by id: "Theorem 2", "Section 2.1", "(1)" for an equation.
 * Nodes without a number are absent, as in `numberPaper`.
 */
export function labelPaper(paper: Paper): Map<string, string> {
  const labels = new Map<string, string>();
  const numbers = numberPaper(paper);
  for (const { node } of walkPaper(paper)) {
    const number = numbers.get(node.id);
    if (number !== undefined) labels.set(node.id, node.type === "equation" ? `(${number})` : `${capitalize(node.type)} ${number}`);
  }
  return labels;
}
