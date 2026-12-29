import { expect, it } from "vitest";
import { dayOf, showDay } from "./dates";
import { highlight } from "./highlight";
import { filterAddress, parseFilter } from "./use-filter";

it("colours code without changing it", () => {
  const source = 'def f(x):  # not "this"\n    return "in" if x else None\n';
  const parts = highlight(source, "Python");
  expect(parts.map(({ text }) => text).join("")).toBe(source);
  expect(parts.filter(({ kind }) => kind !== "plain").map(({ text }) => text)).toEqual(["def", '# not "this"', "return", '"in"', "if", "else", "None"]);
  expect(highlight("int a; // int", "C++").map(({ kind }) => kind)).toEqual(["keyword", "plain", "comment"]);
});

it("keeps what a list shows in the address", () => {
  const filter = { query: "a & b", tags: ["Dynamic Programming", "Array"], level: "Hard" };
  expect(parseFilter(new URLSearchParams(filterAddress(filter)))).toEqual(filter);
  expect(filterAddress({ query: " ", tags: [], level: null })).toBe("");
});

it("shows days as they were for the author", () => {
  expect([dayOf("2026-06-18T02:00:00Z"), showDay("2026-01-18")]).toEqual(["Jun 17, 2026", "Jan 18, 2026"]);
});
