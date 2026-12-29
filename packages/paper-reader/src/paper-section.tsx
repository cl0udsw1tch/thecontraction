import type { Paper, Section } from "@thecontraction/paper-contracts";
import { Blocks } from "./block";
import { nodeProps } from "./node-element";
import { FitEquations } from "./fit-equations";
import { paperInfo, type ImageUrl, type PaperInfo } from "./paper-info";
import { Text } from "./text";

export interface PaperSectionProps {
  paper: Paper;
  /** Which top-level section, from 0. The first also shows the title, the authors and anything before the first section. */
  index: number;
  imageUrl: ImageUrl;
  /** Shown after the authors, as given. */
  date?: string | undefined;
}

/** One top-level section, with everything in it, as a page. */
export function PaperSection({ paper, index, imageUrl, date }: PaperSectionProps) {
  const section = paper.sections[index];
  if (section === undefined) return null;
  const info = paperInfo(paper, imageUrl);
  const byline = [...paper.authors, ...(date === undefined ? [] : [date])].join(", ");
  return (
    <article className="paper">
      <FitEquations className="paper-page">
        {index === 0 && (
          <>
            {paper.title.length > 0 && (
              <h1 {...nodeProps(paper.id)}>
                <Text content={paper.title} info={info} />
              </h1>
            )}
            {byline !== "" && <p className="paper-authors">{byline}</p>}
            <Blocks blocks={paper.blocks} info={info} />
          </>
        )}
        <SectionView section={section} depth={0} info={info} />
      </FitEquations>
    </article>
  );
}

const HEADINGS = ["h2", "h3", "h4"] as const;

function SectionView({ section, depth, info }: { section: Section; depth: number; info: PaperInfo }) {
  const Heading = HEADINGS[depth] ?? "h4";
  const number = info.numbers.get(section.id);
  return (
    <section>
      <Heading {...nodeProps(section.id)}>
        {number !== undefined && <span className="paper-number">{number}</span>}
        <Text content={section.title} info={info} />
      </Heading>
      <Blocks blocks={section.blocks} info={info} />
      {section.sections.map((child) => (
        <SectionView key={child.id} section={child} depth={depth + 1} info={info} />
      ))}
    </section>
  );
}
