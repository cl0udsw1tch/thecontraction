import type { Database } from "../../database.js";

const OWNER = 1;

export class AccessRepository {
  constructor(private readonly database: Database) {}

  async passwordHash(): Promise<string | null> {
    return (await this.database.owner.findUnique({ where: { id: OWNER } }))?.passwordHash ?? null;
  }

  /** Ends every session as well. */
  async setPasswordHash(passwordHash: string): Promise<void> {
    await this.database.$transaction([
      this.database.owner.upsert({ where: { id: OWNER }, create: { id: OWNER, passwordHash }, update: { passwordHash } }),
      this.database.session.deleteMany(),
    ]);
  }

  async addSession(tokenHash: string, expiresAt: Date): Promise<void> {
    await this.database.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
    await this.database.session.create({ data: { tokenHash, expiresAt } });
  }

  async hasSession(tokenHash: string): Promise<boolean> {
    return (await this.database.session.count({ where: { tokenHash, expiresAt: { gt: new Date() } } })) > 0;
  }

  async deleteSession(tokenHash: string): Promise<void> {
    await this.database.session.deleteMany({ where: { tokenHash } });
  }
}
