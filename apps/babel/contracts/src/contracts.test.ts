import { describe, expect, it } from "vitest";
import { createPaperSchema, foldText, searchWords } from "./index.js";

describe("search text", () => {
  it("ignores case and accents and keeps every character in its place", () => {
    const text = "Itô's Übung, 𝒜 İ e\u0301";
    expect(foldText(text).startsWith("ito's ubung, 𝒜")).toBe(true);
    expect(foldText(text)).toHaveLength(text.normalize("NFC").length);
  });
  it("splits a query into different words", () => {
    expect(searchWords("  Fixed  point fixed ")).toEqual(["fixed", "point"]);
    expect(searchWords(" ")).toEqual([]);
  });
});

it("accepts a new paper without a title, and refuses what the paper format would", () => {
  const paper = { title: " ", authors: [], tags: ["draft"], folder: { name: " Notes " }, inJournal: false };
  expect(createPaperSchema.parse(paper)).toMatchObject({ title: "", folder: { name: "Notes" } });
  expect(createPaperSchema.safeParse({ ...paper, tags: ["a", "a"] }).success).toBe(false);
  expect(createPaperSchema.safeParse({ ...paper, title: "a\nb" }).success).toBe(false);
});
