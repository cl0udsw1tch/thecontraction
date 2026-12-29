import { expect, it } from "vitest";
import { appLinks } from "./apps";

const names = (env: Record<string, string>) => appLinks(env).map(({ name }) => name);

it("links to the apps that have an address", () => {
  expect(names({ TC_JOURNAL_URL: "https://journal.example", TC_BABEL_URL: "" })).toEqual(["Journal"]);
  expect(names({ NODE_ENV: "production" })).toEqual([]);
});

it("uses the local addresses in development, unless one is set or emptied", () => {
  expect(names({ NODE_ENV: "development" })).toEqual(["Journal", "Babel", "Quant"]);
  expect(appLinks({ NODE_ENV: "development", TC_JOURNAL_URL: "http://localhost:9", TC_BABEL_URL: "" }).map(({ url }) => url)).toEqual(["http://localhost:9", "http://localhost:5130"]);
});

it("refuses what isn't a web address", () => {
  for (const url of ["localhost:4000", "javascript:alert(1)", "/journal"]) expect(() => appLinks({ TC_JOURNAL_URL: url })).toThrow("TC_JOURNAL_URL");
});
