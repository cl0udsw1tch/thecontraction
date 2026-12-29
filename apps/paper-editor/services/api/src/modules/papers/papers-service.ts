import { SCHEMA_VERSION, paperSchema, type Paper } from "@thecontraction/paper-contracts";
import { ApiError, notFound } from "../../errors.js";
import type { ImagesService } from "../images/images-service.js";
import type { PaperFilter, PapersRepository } from "./papers-repository.js";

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

  create(apps: string[], paper: Paper = emptyPaper()) {
    return this.papers.create(apps, paper);
  }

  async get(id: string) {
    const found = await this.papers.find(id);
    if (!found) throw notFound();
    const { document, ...rest } = found;
    // When there is a second schema version, upgrade older documents here
    return { ...rest, paper: paperSchema.parse(document) };
  }

  /** Saves over the revision the caller started from, and never over a newer one. */
  async save(id: string, revision: number, paper: Paper) {
    const saved = await this.papers.save(id, revision, paper);
    if (saved) return saved;
    const current = await this.papers.revisionOf(id);
    if (current === null) throw notFound();
    throw new ApiError(409, "revision_conflict", { revision: current });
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
}
