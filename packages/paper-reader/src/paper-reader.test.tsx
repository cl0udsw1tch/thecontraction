import { paperSchema, type Block, type Paper, type Section } from "@thecontraction/paper-contracts";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PaperSection, PaperView, mathsHtml } from "./index";

const text = (value: string) => ({ type: "text" as const, text: value });
const section = (id: string, blocks: Block[], sections: Section[] = []): Section => ({ id, tags: [], type: "section", title: [text(id)], numbered: true, blocks, sections });
const paper = (...sections: Section[]): Paper =>
  paperSchema.parse({ schemaVersion: 1, id: "paper", tags: ["private-tag"], title: [text("The title")], authors: ["Ann", "Bo"], blocks: [], sections });

const imageUrl = (file: string) => (file === "a.png" ? "/files/a.png" : undefined);
const render = (value: Paper, index = 0) => renderToStaticMarkup(<PaperSection paper={value} index={index} imageUrl={imageUrl} />);
const renderBlocks = (...blocks: Block[]) => render(paper(section("s", blocks)));

describe("PaperSection", () => {
  it("shows the title and authors with the first section only", () => {
    const value = paper(section("one", []), section("two", []));
    expect(render(value)).toContain("The title</h1>");
    expect(render(value)).toContain("Ann, Bo");
    expect(render(value, 1)).not.toContain("The title");
    expect(render(value, 1)).toContain('<span class="paper-number">2</span>two</h2>');
    expect(render(value, 2)).toBe("");
  });

  it("shows a date after the authors when given one", () => {
    const value = paper(section("one", []));
    expect(renderToStaticMarkup(<PaperSection paper={value} index={0} imageUrl={imageUrl} date="Jun 17, 2026" />)).toContain("Ann, Bo, Jun 17, 2026</p>");
  });

  it("uses heading levels for subsections", () => {
    const html = render(paper(section("a", [], [section("b", [], [section("c", [])])])));
    expect(html).toMatch(/<h2[^>]*>.*1<\/span>a<\/h2>.*<h3[^>]*>.*1\.1<\/span>b<\/h3>.*<h4[^>]*>.*1\.1\.1<\/span>c<\/h4>/);
  });

  it("escapes text and raw TeX, and leaves dollar signs alone", () => {
    const html = renderBlocks(
      { id: "p", tags: [], type: "paragraph", content: [text("$5 and <script>x</script> $10")] },
      { id: "r", tags: [], type: "rawTex", tex: "<img onerror=x>" },
    );
    expect(html).toContain("$5 and &lt;script&gt;x&lt;/script&gt; $10");
    expect(html).toContain("&lt;img onerror=x&gt;");
    expect(html).not.toContain("katex");
  });

  it("draws maths, shows bad TeX as an error, and allows no links or HTML from it", () => {
    const maths = (tex: string) => renderBlocks({ id: "p", tags: [], type: "paragraph", content: [{ type: "inlineMath", tex }] });
    expect(maths("a<b")).toContain("<math");
    expect(maths("\\frac{")).toContain("katex-error");
    expect(maths("\\href{javascript:alert(1)}{x}")).not.toContain("href=");
    expect(maths("\\htmlData{a=b}{x}")).not.toContain("data-a");
  });

  it("lets display maths wrap, unless it needs real display mode", () => {
    const display = (tex: string) => mathsHtml(tex, true);
    expect(display("a = b + c")).not.toContain("katex-display");
    for (const tex of ["\\begin{align*} a &= b \\\\ &= c \\end{align*}", "a = b \\tag{1}", "a + b \\over c"]) expect(display(tex)).toContain("katex-display");
    expect(display("\\begin{align*} a &= b \\end{align*}")).not.toContain("katex-error");
    expect(display("a \\overline{b}")).not.toContain("katex-display");
    expect(display("\\frac{")).toMatch(/katex-error[^>]*>\\frac\{</);
  });

  it("marks SVG figures as drawings, which have a dark version", () => {
    const figure = (file: string) => renderToStaticMarkup(
      <PaperSection paper={paper(section("s", [{ id: "f", tags: [], type: "figure", file, width: 50, caption: [] }]))} index={0} imageUrl={(name) => `/files/${name}`} />,
    );
    expect(figure("plot-3f2a.svg")).toContain('class="paper-drawing"');
    expect(figure("plot-3f2a.png")).not.toContain("paper-drawing");
  });

  it("links references, and marks broken ones", () => {
    const html = renderBlocks(
      { id: "eq", tags: [], type: "equation", tex: "a", numbered: true },
      { id: "p", tags: [], type: "paragraph", content: [{ type: "reference", targetId: "eq" }, { type: "reference", targetId: "gone" }] },
    );
    expect(html).toContain('<a href="#paper-eq">(1)</a>');
    expect(html).toContain('<strong class="paper-broken">??</strong>');
  });

  it("runs a statement's title into its text and ends a proof on its last line", () => {
    const html = renderBlocks(
      { id: "t", tags: [], type: "theorem", name: [text("Banach")], blocks: [{ id: "tp", tags: [], type: "paragraph", content: [text("One.")] }] },
      {
        id: "pr", tags: [], type: "proof", name: [],
        blocks: [
          { id: "e", tags: [], type: "equation", tex: "a", numbered: true },
          { id: "pp", tags: [], type: "paragraph", content: [text("Done.")] },
        ],
      },
    );
    expect(html).toMatch(/<p id="paper-tp"[^>]*><span class="paper-statement-title"><strong>Theorem 1<\/strong> \(Banach\)<strong>\.<\/strong> <\/span>One\.<\/p>/);
    expect(html).toMatch(/<em>Proof<\/em>.*paper-equation.*Done\.<span class="paper-proof-end"/);
  });

  it("gets image addresses from the host", () => {
    const figure = (file: string | null): Block => ({ id: "f", tags: [], type: "figure", file, width: 40, caption: [text("Cap")] });
    expect(renderBlocks(figure("a.png"))).toContain('<img src="/files/a.png" alt="Figure 1" style="width:40%"/>');
    expect(renderBlocks(figure("a.png"))).toContain("Figure 1: Cap");
    expect(renderBlocks(figure("b.png"))).toContain("Image not found: b.png");
    expect(renderBlocks(figure(null))).toContain("No image chosen");
  });

  it("never shows tags", () => {
    expect(render(paper(section("s", [])))).not.toContain("private-tag");
  });
});

describe("PaperView", () => {
  it("renders every section and shows the first", () => {
    const html = renderToStaticMarkup(<PaperView paper={paper(section("one", []), section("two", []))} imageUrl={imageUrl} />);
    expect(html).toContain('<div data-paper-section="0"><article');
    expect(html).toContain('<div data-paper-section="1" hidden="">');
    expect(html).toContain("Section 1 of 2");
  });

  it("has no pager for a single section", () => {
    expect(renderToStaticMarkup(<PaperView paper={paper(section("one", []))} imageUrl={imageUrl} />)).not.toContain("Next");
  });
});
