import type { Language } from "@thecontraction/journal-contracts";

export type CodePart = { text: string; kind: "plain" | "keyword" | "comment" | "string" };

const words = (list: string) => `\\b(?:${list.split(" ").join("|")})\\b`;
const SYNTAX: Record<Language, { comment: string; string: string; keyword: string }> = {
  Python: {
    comment: String.raw`#[^\n]*`,
    string: String.raw`'''[\s\S]*?'''|"""[\s\S]*?"""|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"`,
    keyword: words("and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield"),
  },
  "C++": {
    comment: String.raw`\/\/[^\n]*|\/\*[\s\S]*?\*\/`,
    string: String.raw`'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"`,
    keyword: words("auto bool break case char class const continue default delete do double else enum false float for if int long namespace new nullptr operator private public return short signed sizeof static struct switch template this true typedef typename unsigned using vector void while"),
  },
};

/** Code in parts to colour. Together they are the code, unchanged. */
export function highlight(source: string, language: Language): CodePart[] {
  const { comment, string, keyword } = SYNTAX[language];
  const pattern = new RegExp(`(?<comment>${comment})|(?<string>${string})|(?<keyword>${keyword})`, "g");
  const parts: CodePart[] = [];
  let end = 0;
  for (const match of source.matchAll(pattern)) {
    if (match.index > end) parts.push({ text: source.slice(end, match.index), kind: "plain" });
    const kind = match.groups!.comment !== undefined ? "comment" : match.groups!.string !== undefined ? "string" : "keyword";
    parts.push({ text: match[0], kind });
    end = match.index + match[0].length;
  }
  if (end < source.length) parts.push({ text: source.slice(end), kind: "plain" });
  return parts;
}
