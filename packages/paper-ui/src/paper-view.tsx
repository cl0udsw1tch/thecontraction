import type { Paper } from "@thecontraction/tex-editor-contracts";
import type { ImageUrl } from "./paper-info";
import { PaperSection } from "./paper-section";
import { SectionPager } from "./section-pager";

export interface PaperViewProps {
  /** A valid paper, as returned by `paperSchema.parse`. */
  paper: Paper;
  imageUrl: ImageUrl;
}

/**
 * A whole paper, one section at a time, with Previous and Next.
 * Works as a server component: then the sections, maths included, are plain HTML and only the pager runs in the browser.
 */
export function PaperView({ paper, imageUrl }: PaperViewProps) {
  return (
    <SectionPager>
      {paper.sections.map((section, index) => (
        <PaperSection key={section.id} paper={paper} index={index} imageUrl={imageUrl} />
      ))}
    </SectionPager>
  );
}
