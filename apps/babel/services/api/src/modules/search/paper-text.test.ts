import { expect, it } from "vitest";
import { snippetOf } from "./paper-text.js";

it("cuts a snippet between words around the first match", () => {
  const text = `${"before ".repeat(30)}Itô wrote this ${"after ".repeat(40)}`.trim();
  const snippet = snippetOf(text, ["ito"])!;
  expect(snippet).toMatch(/^…before .*before Itô wrote this after .*after…$/);
  expect(snippet.length).toBeLessThan(190);
  expect(snippetOf("Itô wrote", ["ito"])).toBe("Itô wrote");
  expect(snippetOf(text, ["missing"])).toBeNull();
  expect(snippetOf("a".repeat(500), ["a"])).toHaveLength(111);
});
