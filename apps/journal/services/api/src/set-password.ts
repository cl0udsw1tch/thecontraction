import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { createDatabase } from "./database.js";
import { AccessRepository } from "./modules/access/access-repository.js";
import { AccessService, MIN_PASSWORD_LENGTH } from "./modules/access/access-service.js";

// `npm run set-password -w journal-api`: sets the owner's password and logs out everywhere
const database = createDatabase(process.env.JOURNAL_DATABASE_URL ?? "postgresql://journal:journal@localhost:4002/journal");
const silent = new Writable({ write: (_chunk, _encoding, done) => done() });

process.stdout.write(`New password for the journal (at least ${MIN_PASSWORD_LENGTH} characters, not shown): `);
const input = createInterface({ input: process.stdin, output: silent, terminal: process.stdin.isTTY });
const password = await input.question("");
input.close();
process.stdout.write("\n");

try {
  if (password.length < MIN_PASSWORD_LENGTH) throw new Error("That is too short. Nothing was changed.");
  await new AccessService(new AccessRepository(database)).setPassword(password);
  console.log("The password is set.");
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await database.$disconnect();
}
