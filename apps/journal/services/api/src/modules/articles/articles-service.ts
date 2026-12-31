import type { FileStore } from "@thecontraction/file-store";
import { PDF_FILE, pageFile, searchWords, type Article, type ArticleListing } from "@thecontraction/journal-contracts";
import type { Flow, Inline } from "@thecontraction/paper-contracts";
import { notFound } from "../../errors.js";
import type { Forwarded, PaperEditorClient } from "../../paper-editor-client.js";
import type { ArticlesRepository } from "./articles-repository.js";

type Row = Awaited<ReturnType<ArticlesRepository["list"]>>[number];

/** What readers see. */
export class ArticlesService {
  constructor(
    private readonly articles: ArticlesRepository,
    private readonly paperEditor: PaperEditorClient,
    private readonly files: FileStore,
  ) {}

  async list(query: string): Promise<ArticleListing[]> {
    return (await this.articles.list(searchWords(query))).map(toListing);
  }

  async get(slug: string): Promise<Article> {
    const row = await this.articles.find(slug);
    if (!row) throw notFound();
    const content = row.paperId === null ? { type: "pdf" as const, pages: row.pdfPages ?? 0 } : { type: "paper" as const, paper: (await this.paperEditor.getPublished(row.paperId)).paper };
    return { ...toListing(row), id: row.id, content };
  }

  /** Only the files of the published version: an image added to it since is still private. */
  async file(slug: string, name: string): Promise<Forwarded> {
    const row = await this.articles.files(slug);
    if (!row) throw notFound();
    if (row.paperId !== null) {
      if (!row.figures.includes(name)) throw notFound();
      return this.paperEditor.forward(`/papers/${row.paperId}/images/${encodeURIComponent(name)}`);
    }
    const pages = Array.from({ length: row.pdfPages ?? 0 }, (_, index) => pageFile(index + 1));
    if (![PDF_FILE, ...pages, ...row.figures].includes(name)) throw notFound();
    const content = await this.files.get(`${row.id}/${name}`);
    if (!content) throw new Error(`The file ${row.id}/${name} is missing`);
    const headers = { "Content-Type": name === PDF_FILE ? "application/pdf" : "image/jpeg", "X-Content-Type-Options": "nosniff", "Cache-Control": "public, max-age=3600" };
    return { status: 200, headers, body: Buffer.from(content) };
  }
}

function toListing(row: Row): ArticleListing {
  const slug = row.slug!;
  const [picture] = row.figures;
  return {
    slug,
    title: row.title as Inline[],
    tags: row.tags,
    summary: row.summary !== "" ? [{ type: "text", text: row.summary.replace(/\s+/g, " ") }] : (row.excerpt as Flow[]),
    cover: row.formula !== "" ? { type: "formula", tex: row.formula } : picture !== undefined ? { type: "image", url: `/articles/${slug}/files/${encodeURIComponent(picture)}` } : null,
    publishedAt: row.publishedAt!.toISOString(),
  };
}
