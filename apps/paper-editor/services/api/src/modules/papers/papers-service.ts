import { SCHEMA_VERSION, paperSchema, type Paper } from "@thecontraction/paper-contracts";
import { ApiError, notFound } from "../../errors.js";
import type { ImagesService } from "../images/images-service.js";
import type { NewPaper, PaperFilter, PapersRepository } from "./papers-repository.js";

/** Ids only have to be unique within a paper, so every new paper can start with the same ones. */
const emptyPaper = (): Paper => ({
  id: "paper",
  tags: [],
  schemaVersion: SCHEMA_VERSION,
  title: [],
  authors: [],
  blocks: [],
  sections: [{ id: "section-1", tags: [], type: "section", title: [], numbered: true, blocks: [], sections: [] }],
});

export class PapersService {
  constructor(
    private readonly papers: PapersRepository,
    private readonly images: ImagesService,
  ) {}

  list(filter: PaperFilter) {
    return this.papers.list(filter);
  }

  async mustBelongTo(id: string, owner: string): Promise<void> {
    if (!(await this.papers.findOwned(id, owner))) throw notFound();
  }

  /** With an id the owner has used before, that paper is left as it is and given back: a request sent twice makes one paper. */
  async create(details: NewPaper, paper: Paper = emptyPaper()) {
    const created = await this.papers.create(details, paper);
    if (created) return { isNew: true, created };
    const existing = details.id === undefined ? null : await this.papers.findOwned(details.id, details.owner);
    if (!existing) throw new ApiError(409, "id_taken");
    return { isNew: false, created: existing };
  }

  async get(id: string) {
    const found = await this.papers.find(id);
    if (!found) throw notFound();
    const { document, ...rest } = found;
    // When there is a second schema version, upgrade older documents here and in getPublished
    return { ...rest, paper: paperSchema.parse(document) };
  }

  /** Saves over the revision the caller started from, and never over a newer one. */
  async save(id: string, revision: number, paper: Paper) {
    return (await this.papers.save(id, revision, paper)) ?? this.explainNotAt(id);
  }

  /** The version readers see. */
  async getPublished(id: string) {
    const found = await this.papers.findPublished(id);
    if (!found || found.publishedRevision === null) throw notFound();
    return { revision: found.publishedRevision, paper: paperSchema.parse(found.publishedDocument) };
  }

  /** Makes the current version the published one, if it is still the one the caller has seen. */
  async publish(id: string, revision: number) {
    if (!(await this.papers.publish(id, revision))) return this.explainNotAt(id);
    return { publishedRevision: revision };
  }

  async setApps(id: string, apps: string[]) {
    if (!(await this.papers.setApps(id, apps))) throw notFound();
    return { apps };
  }

  async delete(id: string) {
    if (!(await this.papers.delete(id))) throw notFound();
    // The paper is gone whatever happens here. Files left behind only take up space
    await this.images.deleteFiles(id).catch((error: unknown) => console.error(`Images of deleted paper ${id} were left behind`, error));
  }

  /** Why there is no such paper at the revision asked for. */
  private async explainNotAt(id: string): Promise<never> {
    const current = await this.papers.revisionOf(id);
    if (current === null) throw notFound();
    throw new ApiError(409, "revision_conflict", { revision: current });
  }
}
