import { splitAtMatches } from "@/lib/matches";

export function Highlighted({ text, words }: { text: string; words: string[] }) {
  return splitAtMatches(text, words).map(({ text: part, isMatch }, index) =>
    isMatch ? (
      <mark key={index} className="bg-transparent font-semibold text-accent">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}
