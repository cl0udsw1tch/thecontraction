import { describe, expect, it } from "vitest";
import { checkPaper, findNode, labelPaper, numberPaper, paperSchema, walkPaper, type Block, type ContentBlock, type Paper, type Section, type Statement } from "./index.js";

const text = (value: string) => ({ type: "text" as const, text: value });
const paragraph = (id: string, ...content: Extract<ContentBlock, { type: "paragraph" }>["content"]): ContentBlock => ({ id, tags: [], type: "paragraph", content });
const equation = (id: string, numbered = true): ContentBlock => ({ id, tags: [], type: "equation", tex: "a=b", numbered });
const statement = (id: string, type: Statement["type"], ...blocks: ContentBlock[]): Statement => ({ id, tags: [], type, name: [], blocks });
const section = (id: string, blocks: Block[] = [], sections: Section[] = [], numbered = true): Section => ({ id, tags: [], type: "section", title: [text(id)], numbered, blocks, sections });

function makePaper(): Paper {
  return {
    id: "paper",
    schemaVersion: 1,
    tags: ["analysis"],
    title: [text("Fixed points")],
    authors: ["A. Author"],
    blocks: [],
    sections: [
      section("intro", [paragraph("p1", text("See "), { type: "reference", targetId: "thm" })]),
      section("main", [statement("def", "definition", paragraph("p2", { type: "inlineMath", tex: "x<y" }))], [
        section("exist", [
          { ...statement("thm", "theorem", paragraph("p3", text("50% & more"))), tags: ["key-result"] },
          statement("proof", "proof", paragraph("p4", { type: "displayMath", tex: "a" }), equation("eq"), paragraph("p5", text("Done."))),
        ]),
      ]),
      section("example", [
        { id: "fig", tags: [], type: "figure", file: "images/cobweb.pdf", width: 62, caption: [text("Cobweb")] },
        { id: "tab", tags: [], type: "table", caption: [], rows: [[[text("n")], []], [[], [text("1")]]] },
        { id: "list", tags: [], type: "list", ordered: true, items: [[text("One")], []] },
        { id: "raw", tags: [], type: "rawTex", tex: "\\foo" },
      ]),
    ],
  };
}

/** The first problem with a changed copy of the paper, or null when it is still valid. */
function problemAfter(change: (paper: any) => void): string | null {
  const paper = makePaper();
  change(paper);
  return paperSchema.safeParse(paper).error?.issues[0]?.message ?? null;
}

describe("paperSchema", () => {
  it("returns a saved paper unchanged", () => {
    const paper = makePaper();
    expect(paperSchema.parse(JSON.parse(JSON.stringify(paper)))).toEqual(paper);
  });

  it("accepts an empty draft", () => {
    expect(problemAfter((paper) => Object.assign(paper, { title: [], authors: [], tags: [], sections: [section("only")] }))).toBeNull();
  });

  it("needs a section, and allows three levels", () => {
    expect(problemAfter((paper) => (paper.sections = []))).toBe("A paper has at least one section");
    const nested = (depth: number): Section => section(`level-${depth}`, [], depth > 1 ? [nested(depth - 1)] : []);
    expect(problemAfter((paper) => paper.sections.push(nested(3)))).toBeNull();
    expect(problemAfter((paper) => paper.sections.push(nested(4)))).toBe("Sections go at most three levels deep");
  });

  it("rejects an id used twice, wherever it is, and says where", () => {
    const paper = makePaper();
    (findNode(paper, "p5")!.node as { id: string }).id = "intro";
    expect(paperSchema.safeParse(paper).error?.issues).toMatchObject([
      { message: 'Duplicate id "intro"', path: ["sections", 1, "sections", 0, "blocks", 1, "blocks", 2, "id"] },
    ]);
    expect(problemAfter((copy) => (copy.sections[0].id = "paper"))).toBe('Duplicate id "paper"');
  });

  it("keeps statements out of statements and display maths out of captions", () => {
    expect(problemAfter((paper) => paper.sections[1].blocks[0].blocks.push(statement("inner", "theorem")))).not.toBeNull();
    expect(problemAfter((paper) => paper.sections[2].blocks[0].caption.push({ type: "displayMath", tex: "a" }))).not.toBeNull();
  });

  it("rejects page breaks and unknown fields", () => {
    expect(problemAfter((paper) => paper.blocks.push({ id: "break", tags: [], type: "pageBreak" }))).not.toBeNull();
    expect(problemAfter((paper) => (paper.sections[0].minimized = true))).not.toBeNull();
  });

  it("rejects uneven tables, repeated or padded tags, line breaks in text and unknown versions", () => {
    expect(problemAfter((paper) => paper.sections[2].blocks[1].rows[0].pop())).toBe("Every row needs the same number of cells");
    expect(problemAfter((paper) => (paper.tags = ["a", "a"]))).toBe("Tags must not repeat");
    expect(problemAfter((paper) => (paper.tags = ["a "]))).toBe("Must not start or end with spaces");
    expect(problemAfter((paper) => (paper.title = [text("a\nb")]))).toMatch("no line breaks");
    expect(problemAfter((paper) => (paper.schemaVersion = 2))).not.toBeNull();
  });

  it.each(["../secret.png", "/etc/passwd", "a//b.png", "a\\b.png", ""])("rejects the figure file %j", (file) => {
    expect(problemAfter((paper) => (paper.sections[2].blocks[0].file = file))).not.toBeNull();
  });
});

describe("walkPaper", () => {
  it("goes in reading order and names section levels", () => {
    const seen = [...walkPaper(makePaper())].map((found) => (found.kind === "section" ? `${found.level}:${found.node.id}` : found.node.id));
    expect(seen).toEqual([
      "section:intro", "p1", "section:main", "def", "p2", "subsection:exist", "thm", "p3", "proof", "p4", "eq", "p5",
      "section:example", "fig", "tab", "list", "raw",
    ]);
  });

  it("finds a node with its parent", () => {
    expect(findNode(makePaper(), "eq")?.parent.id).toBe("proof");
    expect(findNode(makePaper(), "intro")?.parent.id).toBe("paper");
    expect(findNode(makePaper(), "nope")).toBeUndefined();
  });
});

describe("numberPaper", () => {
  it("numbers what readers can refer to", () => {
    expect(Object.fromEntries(numberPaper(makePaper()))).toEqual({
      intro: "1", main: "2", exist: "2.1", example: "3", def: "1", thm: "2", eq: "1", fig: "1", tab: "1",
    });
  });

  it("counts like LaTeX around unnumbered sections and equations", () => {
    const paper = makePaper();
    paper.sections = [
      section("a", [equation("e1", false), equation("e2")], [section("a1", [], [section("a11")]), section("a2", [], [section("a21")])]),
      section("star", [], [section("s1")], false),
      section("b", [], [section("b1")]),
    ];
    expect(Object.fromEntries(numberPaper(paper))).toEqual({
      a: "1", e2: "1", a1: "1.1", a11: "1.1.1", a2: "1.2", a21: "1.2.1", s1: "1.3", b: "2", b1: "2.1",
    });
  });
});

describe("labelPaper", () => {
  it("says what a reference reads as", () => {
    const labels = labelPaper(makePaper());
    expect(["exist", "def", "thm", "eq", "fig", "tab", "proof"].map((id) => labels.get(id))).toEqual([
      "Section 2.1", "Definition 1", "Theorem 2", "(1)", "Figure 1", "Table 1", undefined,
    ]);
  });
});

describe("checkPaper", () => {
  it("finds nothing wrong with a finished paper", () => {
    expect(checkPaper(makePaper())).toEqual([]);
  });

  it("reports broken and unnumbered references and missing images, in a paper that still saves", () => {
    const paper = makePaper();
    paper.title.push({ type: "reference", targetId: "gone" });
    paper.sections[0]!.blocks = [paragraph("p1", { type: "reference", targetId: "proof" })];
    paper.sections[2]!.blocks = [
      { id: "fig", tags: [], type: "figure", file: null, width: 50, caption: [] },
      { id: "tab", tags: [], type: "table", caption: [], rows: [[[{ type: "reference", targetId: "tab-old" }]]] },
    ];
    expect(paperSchema.safeParse(paper).success).toBe(true);
    expect(checkPaper(paper)).toEqual([
      { type: "brokenReference", nodeId: "paper", targetId: "gone" },
      { type: "unnumberedReference", nodeId: "p1", targetId: "proof" },
      { type: "missingImage", nodeId: "fig" },
      { type: "brokenReference", nodeId: "tab", targetId: "tab-old" },
    ]);
  });
});
