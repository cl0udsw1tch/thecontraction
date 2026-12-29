import { foldText } from "@thecontraction/babel-contracts";

/** Splits a text at the places where one of the words is. The words must be folded, as `searchWords` gives them. */
export function splitAtMatches(original: string, words: string[]): { text: string; isMatch: boolean }[] {
  const text = original.normalize("NFC");
  const folded = foldText(text);
  const isMatched = new Uint8Array(text.length);
  for (const word of words) {
    for (let at = folded.indexOf(word); at >= 0; at = folded.indexOf(word, at + word.length)) isMatched.fill(1, at, at + word.length);
  }
  const parts: { text: string; isMatch: boolean }[] = [];
  for (let start = 0, end = 0; start < text.length; start = end) {
    while (end < text.length && isMatched[end] === isMatched[start]) end++;
    parts.push({ text: text.slice(start, end), isMatch: isMatched[start] === 1 });
  }
  return parts;
}
