import type { Folder, PaperListing } from "@thecontraction/babel-contracts";
import { expect, it } from "vitest";
import { folderRows } from "./folders";
import { filterAddress, NO_FOLDER, papersInFolder, parseFilter, withTags } from "./library-filter";
import { splitAtMatches } from "./matches";
import { plainTitle } from "./titles";

const folders: Folder[] = [
  { id: "t", name: "Time series", parentId: "p" },
  { id: "p", name: "Probability", parentId: null },
  { id: "a", name: "Analysis", parentId: null },
];
const paper = (id: string, folderId: string | null, tags: string[] = []): PaperListing => ({ id, folderId, tags, title: [], authors: [], inJournal: false, createdAt: "", updatedAt: "" });
const ids = (papers: PaperListing[]) => papers.map(({ id }) => id);

it("lists folders with the ones inside them", () => {
  expect(folderRows(folders).map(({ path, depth }) => [path, depth])).toEqual([["Analysis", 0], ["Probability", 0], ["Probability / Time series", 1]]);
});

it("filters by folder and by all selected tags", () => {
  const papers = [paper("1", "t", ["draft", "x"]), paper("2", "p", ["draft"]), paper("3", null)];
  expect(ids(papersInFolder(papers, folders, "p"))).toEqual(["1", "2"]);
  expect(ids(papersInFolder(papers, folders, "t"))).toEqual(["1"]);
  expect(ids(papersInFolder(papers, folders, NO_FOLDER))).toEqual(["3"]);
  expect(ids(withTags(papers, ["draft", "x"]))).toEqual(["1"]);
  expect(withTags(papers, [])).toHaveLength(3);
});

it("keeps the filter in the address", () => {
  const filter = { folder: "a", tags: ["one, two", "b&c"], query: "x y", sort: "title" as const };
  expect(parseFilter(new URLSearchParams(filterAddress(filter)))).toEqual(filter);
  expect(filterAddress(parseFilter(new URLSearchParams()))).toBe("");
});

it("marks matches in the text as it was written", () => {
  expect(splitAtMatches("Itô and ito", ["ito", "to"])).toEqual([
    { text: "Itô", isMatch: true },
    { text: " and ", isMatch: false },
    { text: "ito", isMatch: true },
  ]);
  expect(splitAtMatches("none", ["x"])).toEqual([{ text: "none", isMatch: false }]);
});

it("names a paper in plain text", () => {
  expect(plainTitle([{ type: "text", text: "The space " }, { type: "inlineMath", tex: "L^p" }])).toBe("The space L^p");
  expect(plainTitle([])).toBe("Untitled");
});
