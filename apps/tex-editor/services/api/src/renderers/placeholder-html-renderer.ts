import type { RenderFile, RenderInput, RenderOutput, Renderer } from "./renderer.js";

const TEXT_EXTENSIONS = [".tex", ".md", ".txt", ".bib"];

function isTextFile(file: RenderFile): boolean {
  return TEXT_EXTENSIONS.some((extension) => file.path.toLowerCase().endsWith(extension));
}

function escapeHtml(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

/**
 * Stand-in until the document format is decided: shows the text files as they are, the entry file first.
 * It understands no TeX. It exists so the whole pipeline works end to end.
 */
export class PlaceholderHtmlRenderer implements Renderer {
  readonly name = "placeholder-html";

  async render(input: RenderInput): Promise<RenderOutput> {
    const log: string[] = [];
    if (input.format === "pdf") {
      return { ok: false, artifacts: [], log: "placeholder-html produces html only; pdf was requested." };
    }

    const textFiles = input.files.filter(isTextFile).sort((a, b) => a.path.localeCompare(b.path));
    if (input.entry !== undefined) {
      const entryIndex = textFiles.findIndex((file) => file.path === input.entry);
      if (entryIndex === -1) {
        return { ok: false, artifacts: [], log: `Entry file not found among the text files: ${input.entry}` };
      }
      textFiles.unshift(...textFiles.splice(entryIndex, 1));
    }
    if (textFiles.length === 0) {
      return { ok: false, artifacts: [], log: "No text files (.tex, .md, .txt, .bib) to render." };
    }

    const skipped = input.files.filter((file) => !isTextFile(file)).map((file) => file.path);
    if (skipped.length > 0) log.push(`Not rendered (not text): ${skipped.join(", ")}`);
    log.push(`Rendered ${textFiles.length} text file(s) as plain text.`);

    const sections = textFiles
      .map((file) => `<section><h2>${escapeHtml(file.path)}</h2><pre>${escapeHtml(file.content.toString("utf8"))}</pre></section>`)
      .join("\n");
    const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>${escapeHtml(textFiles[0]!.path)}</title>
<style>body{font-family:Georgia,serif;max-width:46rem;margin:2rem auto;padding:0 1rem;line-height:1.55}pre{white-space:pre-wrap;font-family:inherit}h2{font:600 .8rem monospace;color:#666}</style>
</head>
<body>
${sections}
</body>
</html>
`;
    return {
      ok: true,
      artifacts: [{ kind: "html", name: "index.html", mime: "text/html; charset=utf-8", content: Buffer.from(html) }],
      log: log.join("\n"),
    };
  }
}
