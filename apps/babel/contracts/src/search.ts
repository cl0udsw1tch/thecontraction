import { z } from "zod";

/** Answer to `GET /api/papers/search?q=`. */
export const searchResultsSchema = z.object({
  results: z.array(
    z.object({
      id: z.uuid(),
      /** The text around the first match. Null when only the title, the authors or a tag matches. */
      snippet: z.string().nullable(),
    }),
  ),
});
export type SearchResults = z.infer<typeof searchResultsSchema>;

/**
 * Text as it is compared in a search: "Itô" and "ito" are the same. Each character keeps its position in `text.normalize("NFC")`,
 * so what is found in the result can be pointed out in the original.
 */
export const foldText = (text: string): string =>
  Array.from(text.normalize("NFC"), (character) => {
    const folded = character.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    return folded.length === character.length ? folded : character;
  }).join("");

/** A paper is found when it has all of these, in any order and also inside longer words. */
export const searchWords = (query: string): string[] => [...new Set(foldText(query.replaceAll("\0", "")).split(/\s+/).filter(Boolean))];
