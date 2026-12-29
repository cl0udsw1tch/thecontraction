import { useSearchParams } from "next/navigation";
import { useState } from "react";

/** What a list shows, kept in the page's address so that Back returns to it as it was. */
export interface Filter {
  query: string;
  /** Any of them. */
  tags: string[];
  level: string | null;
}

export const parseFilter = (params: URLSearchParams): Filter => ({ query: params.get("q") ?? "", tags: [...new Set(params.getAll("tag"))], level: params.get("level") });

/** "" when nothing is chosen, otherwise with the question mark. */
export function filterAddress({ query, tags, level }: Filter): string {
  const params = new URLSearchParams();
  if (query.trim() !== "") params.set("q", query);
  for (const tag of tags) params.append("tag", tag);
  if (level !== null) params.set("level", level);
  return params.size === 0 ? "" : `?${params}`;
}

export function useFilter() {
  const params = useSearchParams();
  const { tags, level, query: addressQuery } = parseFilter(new URLSearchParams(params));
  // Typing can't wait for the address to follow
  const [query, setQueryNow] = useState(addressQuery);
  // From the address itself, which `params` may be a moment behind when two things are clicked quickly
  const change = (part: (now: Filter) => Partial<Filter>) => {
    const now = parseFilter(new URLSearchParams(window.location.search));
    window.history.replaceState(null, "", filterAddress({ ...now, ...part(now) }) || window.location.pathname);
  };
  return {
    query,
    tags,
    level,
    setQuery: (next: string) => {
      setQueryNow(next);
      change(() => ({ query: next }));
    },
    toggleTag: (tag: string) => change((now) => ({ tags: now.tags.includes(tag) ? now.tags.filter((other) => other !== tag) : [...now.tags, tag] })),
    toggleLevel: (next: string) => change((now) => ({ level: now.level === next ? null : next })),
  };
}
