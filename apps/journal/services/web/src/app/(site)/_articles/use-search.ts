import { useEffect, useState } from "react";
import { searchArticles } from "@/lib/browser-api";

type Search = {
  /** Addresses of the articles found. Null when nothing is searched for. */
  found: Set<string> | null;
  problem: string | null;
};
const NOTHING: Search = { found: null, problem: null };

/** Searches after a pause in typing. Until there is an answer the last one stays. */
export function useSearch(query: string): Search {
  const [search, setSearch] = useState(NOTHING);
  const wanted = query.trim();
  useEffect(() => {
    if (wanted === "") return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      searchArticles(wanted, controller.signal).then(
        (articles) => setSearch({ found: new Set(articles.map(({ slug }) => slug)), problem: null }),
        (error: Error) => {
          if (!controller.signal.aborted) setSearch({ found: new Set(), problem: error.message });
        },
      );
    }, 150);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [wanted]);
  return wanted === "" ? NOTHING : search;
}
