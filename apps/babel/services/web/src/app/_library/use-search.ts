import type { PaperListing } from "@thecontraction/babel-contracts";
import { useEffect, useState } from "react";
import { searchPapers } from "@/lib/browser-api";

type Search = {
  /** The papers found, each with the text around the match if it is in the text. Null when nothing is searched for. */
  snippets: Map<string, string | null> | null;
  problem: string | null;
};
const NOTHING: Search = { snippets: null, problem: null };

/** Searches after a pause in typing, and again when the papers change. Until there is an answer the last one stays. */
export function useSearch(query: string, papers: PaperListing[]): Search {
  const [search, setSearch] = useState(NOTHING);
  const wanted = query.trim();
  useEffect(() => {
    if (wanted === "") return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      searchPapers(wanted, controller.signal).then(
        (results) => setSearch({ snippets: new Map(results.map(({ id, snippet }) => [id, snippet])), problem: null }),
        (error: Error) => {
          if (!controller.signal.aborted) setSearch({ snippets: new Map(), problem: error.message });
        },
      );
    }, 150);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [wanted, papers]);
  return wanted === "" ? NOTHING : search;
}
