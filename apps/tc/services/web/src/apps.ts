/** The apps people can open. To add one: add it here, and its address to the compose file and `.env.example`. */
const APPS = [
  { name: "Journal", description: "Articles written in TeX, to read and browse.", setting: "TC_JOURNAL_URL", local: "http://localhost:4000" },
  { name: "Babel", description: "Academic papers: write them, keep them, find them again.", setting: "TC_BABEL_URL", local: "http://localhost:5100" },
  { name: "Quant", description: "Options strategies, tested on past markets.", setting: "TC_QUANT_URL", local: "http://localhost:5130" },
];

export interface AppLink {
  name: string;
  description: string;
  url: string;
}

/** An app without an address is left out. Only `next dev` assumes the local addresses, so a deployed page never links to localhost by accident. */
export function appLinks(env: Record<string, string | undefined>): AppLink[] {
  return APPS.flatMap(({ name, description, setting, local }) => {
    const url = env[setting] ?? (env.NODE_ENV === "development" ? local : "");
    if (url === "") return [];
    if (!/^https?:$/.test(URL.parse(url)?.protocol ?? "")) throw new Error(`${setting} must be an http or https address, not "${url}"`);
    return [{ name, description, url }];
  });
}
