import { PaperSection, nodeElementId } from "@thecontraction/paper-reader";
import { memo, useDeferredValue, useEffect, useLayoutEffect, useRef, type MouseEvent } from "react";
import { byDataId, scrollToSee } from "../scroll";
import { useEditor } from "../state/editor-context";

/** Memoized: together with a deferred paper, typing never waits for the page to be drawn. */
const Page = memo(PaperSection);

/** The paper as readers see it. `only`: one section, for reading. Otherwise every section, and clicking something opens its box. */
export function Preview({ only }: { only: number | null }) {
  const { state, dispatch, imageUrl } = useEditor();
  const paper = useDeferredValue(state.paper);
  const { openId, opened, sectionId } = state;
  const pane = useRef<HTMLDivElement>(null);
  /** What a followed reference points at, once its section is showing. */
  const target = useRef<string | null>(null);
  const isReading = only !== null;

  // The page is paper-reader's; marking what is open there is the editor's business
  useLayoutEffect(() => {
    const element = !isReading && openId !== null && byDataId(pane.current, "data-node-id", openId);
    if (!element) return;
    element.dataset.open = "";
    return () => {
      delete element.dataset.open;
    };
  }, [openId, paper, isReading]);

  useEffect(() => {
    if (!isReading && opened.from !== "preview" && openId !== null) scrollToSee(pane.current, byDataId(pane.current, "data-node-id", openId));
    // `paper`, because a new box is drawn a moment after it is opened
  }, [opened, paper]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!isReading) {
      if (openId === null) scrollToSee(pane.current, byDataId(pane.current, "data-node-id", sectionId));
      return;
    }
    pane.current!.scrollTop = 0;
    if (target.current) scrollToSee(pane.current, byDataId(pane.current, "data-node-id", target.current));
    target.current = null;
  }, [sectionId, isReading]); // eslint-disable-line react-hooks/exhaustive-deps

  const onClick = (event: MouseEvent) => {
    const element = event.target as Element;
    const link = element.closest("a");
    if (link) event.preventDefault();
    if (!isReading) {
      const id = element.closest<HTMLElement>("[data-node-id]")?.dataset.nodeId;
      if (id !== undefined) dispatch({ type: "open", id, from: "preview" });
      return;
    }
    const id = link?.getAttribute("href")?.slice(nodeElementId("").length + 1);
    if (!id) return;
    const index = paper.sections.findIndex((section) => JSON.stringify(section).includes(`"id":"${id}"`));
    if (index === only) return scrollToSee(pane.current, byDataId(pane.current, "data-node-id", id));
    target.current = id;
    dispatch({ type: "showSection", index });
  };

  return (
    <div ref={pane} className="pe-preview" role="region" aria-label="Preview" data-reading={isReading || undefined} onClick={onClick}>
      {(isReading ? [only] : paper.sections.map((_, index) => index)).map((index) => (
        <Page key={paper.sections[index]?.id ?? index} paper={paper} index={index} imageUrl={imageUrl} />
      ))}
    </div>
  );
}
