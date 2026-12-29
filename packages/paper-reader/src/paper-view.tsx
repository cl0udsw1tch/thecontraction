import type { Inline, Paper } from "@thecontraction/paper-contracts";
import { paperInfo, type ImageUrl } from "./paper-info";
import { PaperSection } from "./paper-section";
import { SectionPager } from "./section-pager";
import { Text } from "./text";

export interface PaperViewProps {
  /** A valid paper, as returned by `paperSchema.parse`. */
  paper: Paper;
  imageUrl: ImageUrl;
  /** Shown after the authors, as given. */
  date?: string;
  /** Also list the sections, to go to one directly. */
  contents?: boolean;
}

/**
 * A whole paper, one section at a time, with Previous and Next.
 * Works as a server component: then the sections, maths included, are plain HTML and only the pager runs in the browser.
 */
export function PaperView({ paper, imageUrl, date, contents = false }: PaperViewProps) {
  return (
    <SectionPager {...(contents && { contents: sectionNames(paper, imageUrl) })}>
      {paper.sections.map((section, index) => (
        <PaperSection key={section.id} paper={paper} index={index} imageUrl={imageUrl} date={date} />
      ))}
    </SectionPager>
  );
}

function sectionNames(paper: Paper, imageUrl: ImageUrl) {
  const info = paperInfo(paper, imageUrl);
  // A name is a button, which can't hold links: references read as plain text
  const withoutLinks = (title: Inline[]) =>
    title.map((part) => (part.type === "reference" ? { type: "text" as const, text: info.labels.get(part.targetId) ?? "??" } : part));
  return paper.sections.map(({ id, title }) => (
    <span key={id}>
      {info.numbers.has(id) && <span className="paper-contents-number">{info.numbers.get(id)}</span>}
      {title.length > 0 ? <Text content={withoutLinks(title)} info={info} /> : "Untitled section"}
    </span>
  ));
}
