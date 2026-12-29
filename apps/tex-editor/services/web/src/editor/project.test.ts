import { describe, expect, it } from "vitest";
import { fromWireFile, textToBase64, toWireFile, validateNewPath, type ProjectFile } from "./files";
import { emptyProject, projectReducer } from "./project";

const text = (path: string, body = ""): ProjectFile => ({ path, kind: "text", text: body });
const image: ProjectFile = { path: "figures/a.png", kind: "binary", contentBase64: "AAEC" };

describe("files", () => {
  it("round-trips text, including non-ASCII, through base64", () => {
    const file = text("main.tex", "Schrödinger — ψ");
    expect(fromWireFile(toWireFile(file))).toEqual(file);
  });

  it("keeps binary files as they are", () => {
    expect(toWireFile(image)).toEqual({ path: "figures/a.png", contentBase64: "AAEC" });
    expect(fromWireFile({ path: "figures/a.png", contentBase64: "AAEC" })).toEqual(image);
  });

  it("decodes a text wire file by extension", () => {
    expect(fromWireFile({ path: "refs.bib", contentBase64: textToBase64("@article{x}") })).toEqual(text("refs.bib", "@article{x}"));
  });

  it("validates new paths", () => {
    const existing = [text("main.tex")];
    expect(validateNewPath("chapters/one.tex", existing)).toBeNull();
    expect(validateNewPath("main.tex", existing)).toMatch(/already exists/);
    expect(validateNewPath("../x.tex", existing)).toMatch(/can't contain/);
    expect(validateNewPath("/x.tex", existing)).toMatch(/relative/);
    expect(validateNewPath("logo.png", existing)).toMatch(/text files/);
    expect(validateNewPath("  ", existing)).toMatch(/Enter/);
  });
});

describe("projectReducer", () => {
  const opened = projectReducer(emptyProject, {
    type: "open",
    files: [text("b.tex"), image, text("main.tex", "hi")],
    entry: "main.tex",
  });

  it("opens a project on the entry file, files sorted", () => {
    expect(opened.activePath).toBe("main.tex");
    expect(opened.files.map((file) => file.path)).toEqual(["b.tex", "figures/a.png", "main.tex"]);
    expect(opened.openCount).toBe(1);
  });

  it("falls back to the first text file when there is no entry", () => {
    const state = projectReducer(emptyProject, { type: "open", files: [image, text("z.tex"), text("a.md")] });
    expect(state.activePath).toBe("a.md");
  });

  it("honors a requested active file and a read mode", () => {
    const state = projectReducer(emptyProject, { type: "open", files: [text("a.tex"), text("b.tex")], activePath: "b.tex", mode: "read" });
    expect(state).toMatchObject({ activePath: "b.tex", mode: "read" });
  });

  it("edits only text files and doesn't reload the editor", () => {
    const edited = projectReducer(opened, { type: "edit", path: "main.tex", text: "changed" });
    expect(edited.files.find((file) => file.path === "main.tex")).toEqual(text("main.tex", "changed"));
    expect(edited.openCount).toBe(opened.openCount);
    expect(projectReducer(opened, { type: "edit", path: "figures/a.png", text: "x" })).toEqual(opened);
  });

  it("selects only text files", () => {
    expect(projectReducer(opened, { type: "select", path: "b.tex" }).activePath).toBe("b.tex");
    expect(projectReducer(opened, { type: "select", path: "figures/a.png" }).activePath).toBe("main.tex");
  });

  it("creates a file, makes it active, and ignores duplicates", () => {
    const created = projectReducer(opened, { type: "create", path: "c.tex" });
    expect(created.activePath).toBe("c.tex");
    expect(created.files.map((file) => file.path)).toContain("c.tex");
    expect(projectReducer(created, { type: "create", path: "c.tex" })).toBe(created);
  });

  it("removes a file and moves off it when it was active", () => {
    const removed = projectReducer(opened, { type: "remove", path: "main.tex" });
    expect(removed.files.map((file) => file.path)).toEqual(["b.tex", "figures/a.png"]);
    expect(removed.entry).toBeUndefined();
    expect(removed.activePath).toBe("b.tex");
  });
});
