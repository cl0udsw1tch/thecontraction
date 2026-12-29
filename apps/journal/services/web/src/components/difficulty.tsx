const COLORS = { Easy: "text-positive", Medium: "text-warning", Hard: "text-negative" };

export function Difficulty({ level }: { level: keyof typeof COLORS }) {
  return <span className={COLORS[level]}>{level}</span>;
}
