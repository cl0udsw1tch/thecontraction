import type { FileStore } from "@thecontraction/file-store";
import type { ArticleDetails, CreateArticle, Writing } from "@thecontraction/journal-contracts";
import { SCHEMA_VERSION, type Inline, type Paper } from "@thecontraction/paper-contracts";
import { ApiError, notFound } from "../../errors.js";
import type { Forwarded, ListedPaper, PaperEditorClient } from "../../paper-editor-client.js";
import { freeSlug, slugOf } from "../../slugs.js";
import { excerptOf, figureFiles, plainTitle, searchableText } from "./paper-text.js";
import type { WritingRepository } from "./writing-repository.js";

type Row = Awaited<ReturnType<WritingRepository["list"]>>[number];

/** Writing and publishing. The text is saved by the paper editor's API as it is typed; readers see the copy made when publishing. */
export class WritingService {
  constructor(
    private readonly articles: WritingRepository,
    private readonly paperEditor: PaperEditorClient,
    private readonly files: FileStore,
  ) {}

  async list(): Promise<Writing[]> {
    const [rows, papers] = await Promise.all([this.articles.list(), this.paperEditor.list()]);
    const paperById = new Map(papers.map((paper) => [paper.id, paper]));
    const taken = slugsOf(rows);
    return rows.map((row) => toWriting(row, paperById.get(row.paperId ?? ""), taken)).sort((a, b) => b.editedAt.localeCompare(a.editedAt));
  }

  async get(id: string): Promise<Writing> {
    const found = (await this.list()).find((article) => article.id === id);
    if (!found) throw notFound();
    return found;
  }

  async create({ title, authors, tags, ...details }: CreateArticle): Promise<{ id: string }> {
    const paperId = await this.paperEditor.create(newPaper(title, authors, tags));
    return { id: await this.articles.create(paperId, details) };
  }

  async change(id: string, details: ArticleDetails): Promise<void> {
    if (!(await this.articles.change(id, details))) throw notFound();
  }

  /** Readers see the article as it is now. Its address and date stay as they were the first time. */
  async publish(id: string): Promise<void> {
    const row = await this.mustFind(id);
    const taken = slugsOf(await this.articles.list());
    const publishedAt = row.publishedAt ?? new Date();
    const slug = (title: Inline[]) => row.slug ?? newSlug(title, taken);
    if (row.paperId === null) return this.articles.show(id, slug(row.title as Inline[]), publishedAt);
    const { revision, paper } = await this.paperEditor.get(row.paperId);
    await this.articles.publish(id, {
      slug: slug(paper.title),
      publishedAt,
      revision,
      paper,
      title: paper.title,
      tags: paper.tags,
      excerpt: excerptOf(paper),
      figures: figureFiles(paper),
      search: searchableText(paper),
    });
  }

  async takeDown(id: string): Promise<void> {
    if (!(await this.articles.takeDown(id))) throw notFound();
  }

  /** Only a draft, so that nothing readers see disappears by accident. */
  async delete(id: string): Promise<void> {
    const row = await this.mustFind(id);
    if (row.isPublished) throw new ApiError(409, "article_is_published");
    // The article goes last: if something fails before, it can be deleted again
    if (row.paperId !== null) await this.paperEditor.delete(row.paperId).catch(unlessGone);
    await this.files.deleteFolder(id);
    await this.articles.delete(id);
  }

  /** Passes a request about the article's text or its images on to the paper editor's API. `path` is what comes after the paper. */
  async forward(id: string, path: string, method: string, contentType?: string, body?: Uint8Array<ArrayBuffer>): Promise<Forwarded> {
    const { paperId } = await this.mustFind(id);
    if (paperId === null) throw notFound();
    return this.paperEditor.forward(`/papers/${paperId}${path}`, method, contentType, body);
  }

  private async mustFind(id: string): Promise<Row> {
    const row = await this.articles.find(id);
    if (!row) throw notFound();
    return row;
  }
}

const slugsOf = (rows: Row[]) => new Set(rows.flatMap(({ slug }) => (slug === null ? [] : [slug])));
const newSlug = (title: Inline[], taken: ReadonlySet<string>) => freeSlug(slugOf(plainTitle(title), "article"), taken);
const unlessGone = (error: unknown) => {
  if (!(error instanceof ApiError && error.status === 404)) throw error;
};

function toWriting(row: Row, paper: ListedPaper | undefined, taken: ReadonlySet<string>): Writing {
  const title = paper?.title ?? (row.title as Inline[]);
  return {
    id: row.id,
    kind: row.paperId === null ? "pdf" : "paper",
    title,
    tags: paper?.tags ?? row.tags,
    slug: row.slug ?? newSlug(title, taken),
    summary: row.summary,
    formula: row.formula,
    isPublished: row.isPublished,
    publishedAt: row.publishedAt?.toISOString() ?? null,
    editedAt: paper?.updatedAt ?? row.createdAt.toISOString(),
    hasChanges: row.isPublished && paper !== undefined && paper.revision !== row.revision,
  };
}

/** Ids only have to be unique within a paper, so every new paper can start with the same ones. */
const newPaper = (title: string, authors: string[], tags: string[]): Paper => ({
  id: "paper",
  tags,
  schemaVersion: SCHEMA_VERSION,
  title: title === "" ? [] : [{ type: "text", text: title }],
  authors,
  blocks: [],
  sections: [{ id: "section-1", tags: [], type: "section", title: [], numbered: true, blocks: [], sections: [] }],
});
