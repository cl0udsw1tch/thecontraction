import { createHash, randomBytes } from "node:crypto";
import { ApiError } from "../../errors.js";
import type { AccessRepository } from "./access-repository.js";
import { hashPassword, isPassword } from "./passwords.js";

export const MIN_PASSWORD_LENGTH = 12;
export const SESSION_DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;

const FREE_ATTEMPTS = 5;
const LONGEST_WAIT = 60_000;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** There is one account, the owner's. Its password is set from the command line; nobody can sign up. */
export class AccessService {
  private failures = 0;
  private blockedUntil = 0;

  constructor(
    private readonly access: AccessRepository,
    private readonly now: () => number = Date.now,
  ) {}

  async setPassword(password: string): Promise<void> {
    await this.access.setPasswordHash(await hashPassword(password));
  }

  /**
   * Gives back the token of a new session. After a few wrong passwords every further one makes the next wait longer.
   * That counts for everybody together: with one account, whose guess it was doesn't matter.
   */
  async logIn(password: string): Promise<string> {
    if (this.now() < this.blockedUntil) throw new ApiError(429, "too_many_attempts");
    // Counted before checking, so that many at the same time don't get past
    this.failures++;
    if (this.failures >= FREE_ATTEMPTS) this.blockedUntil = this.now() + Math.min(LONGEST_WAIT, 1000 * 2 ** (this.failures - FREE_ATTEMPTS));
    const hash = await this.access.passwordHash();
    if (hash === null) throw new ApiError(409, "no_password_set");
    if (!(await isPassword(password, hash))) throw new ApiError(401, "wrong_password");
    this.failures = 0;
    this.blockedUntil = 0;
    const token = randomBytes(32).toString("base64url");
    await this.access.addSession(hashToken(token), new Date(this.now() + SESSION_DAYS * DAY));
    return token;
  }

  async isOwner(token: string | undefined): Promise<boolean> {
    return token !== undefined && this.access.hasSession(hashToken(token));
  }

  async logOut(token: string | undefined): Promise<void> {
    if (token !== undefined) await this.access.deleteSession(hashToken(token));
  }
}
