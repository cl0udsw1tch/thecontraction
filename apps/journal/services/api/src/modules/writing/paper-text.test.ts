import type { Block, Paper } from "@thecontraction/paper-contracts";
import { expect, it } from "vitest";
import { excerptOf, plainTitle, searchableText } from "./paper-text.js";

const paper = (...blocks: Block[]): Paper => ({ id: "paper", tags: ["Analysis"], schemaVersion: 1, title: [{ type: "text", text: "Fields" }], authors: ["Ann"], blocks, sections: [{ id: "s", tags: [], type: "section", title: [], numbered: true, blocks: [], sections: [] }] });
const paragraph = (id: string, ...content: Extract<Block, { type: "paragraph" }>["content"]): Block => ({ id, tags: [], type: "paragraph", content });

it("begins with the first paragraphs, cut between words", () => {
  const long = "word ".repeat(200).trim();
  const excerpt = excerptOf(paper(paragraph("a", { type: "text", text: "Let " }, { type: "inlineMath", tex: "x" }, { type: "displayMath", tex: "y" }), paragraph("b", { type: "text", text: long })));
  expect(excerpt.slice(0, 4)).toEqual([{ type: "text", text: "Let " }, { type: "inlineMath", tex: "x" }, { type: "text", text: " … " }, { type: "text", text: " " }]);
  expect(excerpt[4]).toMatchObject({ text: expect.stringMatching(/word…$/) });
});

it("is found by its title, authors, tags and text, without formulas", () => {
  expect(searchableText(paper(paragraph("a", { type: "text", text: "Itô" }, { type: "inlineMath", tex: "\\alpha" }, { type: "text", text: "lemma" })))).toBe("fields ann analysis ito lemma");
});

it("reads a title without its formatting", () => {
  expect(plainTitle([{ type: "text", text: "On " }, { type: "inlineMath", tex: "L^2" }])).toBe("On L^2");
});
