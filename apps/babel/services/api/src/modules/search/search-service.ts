import { searchWords, type SearchResults } from "@thecontraction/babel-contracts";
import type { ListedPaper, PaperEditorClient } from "../../paper-editor-client.js";
import { BABEL } from "../papers/papers-service.js";
import { searchableText, snippetOf } from "./paper-text.js";
import type { SearchRepository } from "./search-repository.js";

const READ_AT_ONCE = 8;

export class SearchService {
  constructor(
    private readonly paperEditor: PaperEditorClient,
    private readonly texts: SearchRepository,
  ) {}

  async search(owner: string, query: string): Promise<SearchResults["results"]> {
    const words = searchWords(query);
    if (words.length === 0) return [];
    const papers = await this.paperEditor.list(owner, BABEL);
    await this.update(owner, papers);
    const listed = new Set(papers.map(({ id }) => id));
    const found = await this.texts.find(owner, words);
    return found.filter(({ paperId }) => listed.has(paperId)).map(({ paperId, text }) => ({ id: paperId, snippet: snippetOf(text, words) }));
  }

  /** Reads the papers saved since they were last searched, wherever that was done, and forgets the ones that are gone. */
  private async update(owner: string, papers: ListedPaper[]): Promise<void> {
    const known = await this.texts.revisions(owner);
    const changed = papers.filter(({ id, revision }) => (known.get(id) ?? 0) < revision);
    for (let start = 0; start < changed.length; start += READ_AT_ONCE) {
      await Promise.all(changed.slice(start, start + READ_AT_ONCE).map(({ id }) => this.read(owner, id)));
    }
    for (const { id } of papers) known.delete(id);
    if (known.size > 0) await this.texts.delete([...known.keys()]);
  }

  private async read(owner: string, id: string): Promise<void> {
    try {
      const { revision, paper } = await this.paperEditor.get(owner, id);
      await this.texts.store(owner, id, revision, searchableText(paper));
    } catch (error) {
      // One paper that can't be read, or was just deleted, must not stop the search
      console.error(`Paper ${id} could not be read for searching`, error);
    }
  }
}
