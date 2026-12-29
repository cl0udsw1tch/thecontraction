import { paperSchema, walkPaper, type Flow, type Paper } from "@thecontraction/tex-editor-contracts";
import { describe, expect, it } from "vitest";
import sample from "../../dev/sample-paper.json";
import { BOX_GROUPS, boxTypeOf } from "./box-types";
import type { Change } from "./change";
import { joinParagraph, splitParagraph } from "./paragraphs";
import { changeType } from "./retype";
import { ancestors, fromRows, groupEnd, toRows } from "./rows";
import { addBox, addParagraphAfter, addSubsection, canAdd, deleteBox, duplicateBox, moveBox, placeAbove, placeBelow, placeOnto } from "./structure";
import { parseParagraphs, parseTexText, toFormula, toTexSource } from "./text";

const paper: Paper = paperSchema.parse(sample);
const none = new Set<string>();
const text = (value: string): Flow => ({ type: "text", text: value });

/** The boxes shown as "section definition >paragraph": `>` marks what is inside a statement. */
const show = (value: Paper) =>
  toRows(value)
    .map((row) => (row.level === 5 ? ">" : "") + boxTypeOf(row))
    .join(" ");
const done = (change: Change): Paper => {
  if (!change || "refused" in change) throw new Error(change ? change.refused : "nothing changed");
  return paperSchema.parse(change.paper);
};
const refused = (change: Change) => (change && "refused" in change ? change.refused : change);
const opened = (change: Change) => (change && "paper" in change ? change.open : undefined);
const idOf = (value: Paper, type: string, nth = 0) => toRows(value).filter((row) => boxTypeOf(row) === type)[nth]!.node.id;
const indexOf = (value: Paper, type: string, nth = 0) => toRows(value).findIndex((row) => row.node.id === idOf(value, type, nth));

const SECTION_2 = "section definition >paragraph subsection theorem >paragraph proof >paragraph >paragraph >equation corollary >paragraph";

describe("rows", () => {
  it("gives the same paper back", () => {
    expect(fromRows(paper, toRows(paper))).toEqual(paper);
    expect(show(paper)).toBe(`section paragraph ${SECTION_2} section paragraph figure table`);
  });

  it("finds what a box belongs to", () => {
    const rows = toRows(paper);
    expect(ancestors(rows, indexOf(paper, "equation")).map((i) => boxTypeOf(rows[i]!))).toEqual(["proof", "subsection", "section"]);
    expect(ancestors(rows, indexOf(paper, "section", 1))).toEqual([]);
  });
});

describe("adding", () => {
  it("adds a statement with a paragraph to write in", () => {
    const change = addBox(paper, "proof", { index: 2, inside: false });
    expect(show(done(change))).toMatch(/^section paragraph proof >paragraph section/);
    expect(opened(change)).toBe(idOf(done(change), "paragraph", 1));
  });

  it("adds inside a statement, and never a statement in a statement", () => {
    const end = { index: groupEnd(toRows(paper), indexOf(paper, "proof")), inside: true };
    expect(show(done(addBox(paper, "list", end)))).toContain(">equation >list corollary");
    expect(canAdd(toRows(paper), paper, "remark", end)).toBe(false);
    expect(show(done(addBox(paper, "remark", end)))).toContain(">equation remark >paragraph corollary");
  });

  it("doesn't let headings skip a level", () => {
    expect(canAdd(toRows(paper), paper, "subsubsection", { index: 2, inside: false })).toBe(false);
    expect(refused(addBox(paper, "subsubsection", { index: 2, inside: false }))).toMatch(/needs a section above/);
  });

  it("puts a subsection at the end of its heading, and a paragraph after any box", () => {
    expect(show(done(addSubsection(paper, "sec-thm")))).toContain("corollary >paragraph subsection section");
    expect(addSubsection(done(addSubsection(paper, "sec-exist")), idOf(done(addSubsection(paper, "sec-exist")), "subsubsection"))).toBeNull();
    expect(show(done(addParagraphAfter(paper, idOf(paper, "proof"))))).toContain("proof >paragraph >paragraph >paragraph >equation");
    expect(show(done(addParagraphAfter(paper, paper.id)))).toMatch(/^paragraph section/);
  });
});

describe("moving", () => {
  const up = (value: Paper, id: string, minimized = none) => done(moveBox(value, id, placeAbove(toRows(value), id, minimized)!));
  const down = (value: Paper, id: string, minimized = none) => done(moveBox(value, id, placeBelow(toRows(value), id, minimized)!));

  it("steps a box into and out of a statement", () => {
    const eq = idOf(paper, "equation");
    const out = down(paper, eq);
    expect(show(out)).toContain(">paragraph >paragraph equation corollary");
    expect(show(down(out, eq))).toContain("corollary >equation >paragraph");
    expect(show(up(out, eq))).toBe(show(paper));
    expect(show(up(out, eq, new Set([idOf(paper, "proof")])))).toContain("theorem >paragraph equation proof");
  });

  it("moves sections and statements whole", () => {
    expect(show(up(paper, "sec-thm"))).toBe(`${SECTION_2} section paragraph section paragraph figure table`);
    expect(down(up(paper, "sec-thm"), "sec-thm")).toEqual(paper);
    expect(show(up(paper, idOf(paper, "proof")))).toContain("subsection proof >paragraph >paragraph >equation theorem");
  });

  it("carries a box to the section above and below", () => {
    expect(show(up(paper, "def-con"))).toMatch(/^section paragraph definition >paragraph section subsection/);
    expect(show(down(paper, "cor-power"))).toContain(">equation section corollary >paragraph paragraph figure");
  });

  it("stops at the ends", () => {
    expect(placeAbove(toRows(paper), "sec-intro", none)).toBeNull();
    expect(placeBelow(toRows(paper), "tab-it", none)).toBeNull();
    const only = done(addBox(done(deleteBox(done(deleteBox(paper, "sec-intro")), "sec-ex")), "paragraph", { index: 0, inside: false }));
    expect(refused(moveBox(only, "sec-exist", { index: 0, inside: false }))).toMatch(/needs a section above/);
  });

  it("goes where it is dropped in the outline", () => {
    const drop = (id: string, target: string) => show(done(moveBox(paper, id, placeOnto(toRows(paper), id, target)!)));
    expect(drop("cor-power", "sec-ex")).toContain("section paragraph figure table corollary >paragraph");
    expect(drop("tab-it", idOf(paper, "proof"))).toContain(">equation >table corollary");
    expect(drop("def-con", idOf(paper, "equation"))).toContain(">equation definition >paragraph corollary");
    expect(drop("sec-ex", "sec-intro")).toMatch(/^section paragraph figure table section paragraph/);
    expect(placeOnto(toRows(paper), "sec-thm", "thm-banach")).toBeNull();
  });
});

describe("deleting and duplicating", () => {
  it("deletes everything, or keeps what is inside", () => {
    expect(deleteBox(paper, "sec-thm")).toMatchObject({ notice: "Section and 11 boxes deleted" });
    expect(show(done(deleteBox(paper, idOf(paper, "proof"), true)))).toContain("theorem >paragraph paragraph paragraph equation corollary");
    expect(show(done(deleteBox(paper, "sec-exist", true)))).toContain("definition >paragraph theorem");
  });

  it("keeps one section", () => {
    const one = done(deleteBox(done(deleteBox(paper, "sec-thm")), "sec-ex"));
    expect(refused(deleteBox(one, "sec-intro"))).toBe("A paper needs at least one section");
    expect(refused(changeType(one, "sec-intro", "paragraph"))).toBe("A paper needs at least one section");
  });

  it("points references inside a copy at the copy", () => {
    const linked = structuredClone(paper);
    const proof = [...walkPaper(linked)].find((found) => found.node.type === "proof")!.node;
    if (proof.type === "proof" && proof.blocks[0]?.type === "paragraph") proof.blocks[0].content.push({ type: "reference", targetId: "eq-bound" }, { type: "reference", targetId: "thm-banach" });
    const change = duplicateBox(linked, proof.id);
    const copy = [...walkPaper(done(change))].find((found) => found.node.id === opened(change))!.node;
    if (copy.type !== "proof" || copy.blocks[0]?.type !== "paragraph") throw new Error("not a proof");
    expect(copy.blocks[0].content.slice(-2)).toEqual([
      { type: "reference", targetId: copy.blocks[2]!.id },
      { type: "reference", targetId: "thm-banach" },
    ]);
  });
});

describe("paragraphs", () => {
  const first = idOf(paper, "paragraph");
  it("splits at the caret and joins again", () => {
    const change = splitParagraph(paper, first, [[text("One ")], []], [text(" two")]);
    const split = done(change);
    expect(change).toMatchObject({ focus: { id: idOf(split, "paragraph", 1), caret: 0 } });
    expect(toRows(split).slice(1, 3).map((row) => row.node)).toMatchObject([{ content: [text("One")] }, { content: [text("two")] }]);
    const joined = joinParagraph(split, idOf(split, "paragraph", 1));
    expect(joined).toMatchObject({ focus: { id: first, caret: 3 } });
    expect(toRows(done(joined))[1]!.node).toMatchObject({ content: [text("Onetwo")] });
  });

  it("leaves a statement from an empty last paragraph", () => {
    const added = addBox(paper, "paragraph", { index: groupEnd(toRows(paper), indexOf(paper, "proof")), inside: true });
    const left = done(splitParagraph(done(added), opened(added)!, [[], []], []));
    expect(show(left)).toContain(">equation paragraph corollary");
    expect(joinParagraph(paper, idOf(paper, "paragraph", 1))).toBeNull();
  });
});

describe("retyping", () => {
  it("puts text inside a new statement and takes it out again", () => {
    const id = idOf(paper, "paragraph");
    const remark = done(changeType(paper, id, "remark"));
    expect(show(remark)).toMatch(/^section remark >paragraph/);
    expect(done(changeType(remark, id, "paragraph"))).toEqual(paper);
    expect(show(done(changeType(paper, idOf(paper, "proof"), "paragraph")))).toContain("theorem >paragraph paragraph paragraph equation corollary");
    expect(show(done(changeType(paper, "tab-it", "example")))).toContain("example >table");
  });

  it("converts maths and says when something is lost", () => {
    const eq = done(changeType(paper, "eq-bound", "paragraph"));
    expect(toRows(eq).find((row) => row.node.id === "eq-bound")!.node).toMatchObject({ content: [{ type: "displayMath" }] });
    expect(changeType(eq, "eq-bound", "equation")).toMatchObject({ paper });
    expect(changeType(paper, "tab-it", "paragraph")).toMatchObject({ notice: "Table cells removed, the caption kept" });
    expect(changeType(paper, "eq-bound", "remark")).toBeNull();
  });

  it("refuses to orphan a subsection", () => {
    const twice = done(changeType(paper, "sec-exist", "section"));
    expect(show(twice)).toContain("definition >paragraph section theorem");
    const nested = done(addSubsection(paper, "sec-exist"));
    expect(refused(changeType(nested, "sec-exist", "paragraph"))).toMatch(/headings under it/);
  });
});

describe("reading and writing TeX text", () => {
  it("recognises maths and formatting, not money", () => {
    expect(parseTexText("Let $x^2$ and \\(y\\): \\textbf{b \\% c} \\[z\\]")).toEqual([
      text("Let "), { type: "inlineMath", tex: "x^2" }, text(" and "), { type: "inlineMath", tex: "y" }, text(": "),
      { type: "text", text: "b % c", bold: true }, text(" "), { type: "displayMath", tex: "z" },
    ]);
    expect(parseTexText("$5 and $10, \\cite{a}")).toEqual([text("$5 and $10, \\cite{a}")]);
    expect(parseParagraphs("a\nb\n\n\nc")).toEqual([[text("a b")], [text("c")]]);
  });

  it("escapes what it writes", () => {
    expect(toTexSource([text("50% & {x}"), { type: "text", text: "i", italic: true, bold: true }])).toBe("50\\% \\& \\{x\\}\\textbf{\\emph{i}}");
    expect(toFormula([{ type: "inlineMath", tex: "a" }, text(" if "), { type: "inlineMath", tex: "b" }])).toBe("a\\text{ if }b");
  });
});

describe("any sequence of operations", () => {
  // A fixed seed, so a failure repeats
  const random = (seed: number) => () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const types = BOX_GROUPS.flatMap((group) => group.types);

  it("always gives a valid paper that keeps its boxes", () => {
    for (let run = 0; run < 60; run++) {
      const next = random(run + 1);
      const pick = <T,>(items: readonly T[]) => items[Math.floor(next() * items.length)]!;
      let value = paper;
      for (let step = 0; step < 40; step++) {
        const rows = toRows(value);
        const { id } = pick(rows).node;
        const place = { index: Math.floor(next() * (rows.length + 1)), inside: next() < 0.5 };
        const operation = pick(["add", "move", "up", "down", "drop", "delete", "keep", "copy", "type", "split", "join"] as const);
        const go = (to: ReturnType<typeof placeAbove>) => to && moveBox(value, id, to);
        const change: Change = {
          add: () => addBox(value, pick(types), place),
          move: () => moveBox(value, id, place),
          up: () => go(placeAbove(rows, id, none)),
          down: () => go(placeBelow(rows, id, none)),
          drop: () => go(placeOnto(rows, id, pick(rows).node.id)),
          delete: () => (rows.length > 8 ? deleteBox(value, id) : null),
          keep: () => deleteBox(value, id, true),
          copy: () => (rows.length < 60 ? duplicateBox(value, id) : null),
          type: () => changeType(value, id, pick(types)),
          split: () => splitParagraph(value, id, [[text("a")], [text("b")]], []),
          join: () => joinParagraph(value, id),
        }[operation]();
        if (!change || "refused" in change) continue;
        const result = paperSchema.safeParse(change.paper);
        if (!result.success) throw new Error(`run ${run}, step ${step}, ${operation}: ${result.error.message}`);
        if (["move", "up", "down", "drop"].includes(operation)) expect(toRows(change.paper).map((row) => row.node.id).sort()).toEqual(rows.map((row) => row.node.id).sort());
        value = change.paper;
      }
    }
  });
});
