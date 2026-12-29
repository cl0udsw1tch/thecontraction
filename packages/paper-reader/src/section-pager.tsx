"use client";

import { Pager } from "@thecontraction/ui-components/pager";
import { Children, useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";

/** Shows one child at a time. Links to anything in a hidden child (`#id`) open that child first. `contents` names the children in a list beside them. */
export function SectionPager({ children, contents }: { children: ReactNode; contents?: ReactNode[] }) {
  const pages = Children.toArray(children);
  const root = useRef<HTMLDivElement>(null);
  // `target` is what to scroll to once the page is showing: an element id, or null for the top. A new object each time, so repeating a jump works
  const [shown, setShown] = useState<{ index: number; target: string | null; moved: boolean }>({ index: 0, target: null, moved: false });
  const index = Math.min(shown.index, Math.max(0, pages.length - 1));

  const openTarget = useCallback((hash: string) => {
    const id = hash.slice(1);
    const element = id === "" ? null : document.getElementById(id);
    const page = element?.closest<HTMLElement>("[data-paper-section]");
    if (!page || !root.current?.contains(page)) return;
    setShown({ index: Number(page.dataset.paperSection), target: id, moved: true });
  }, []);

  // Where the reader was when they followed a link, by the hash of the page they left, so Back can return there
  const leftFrom = useRef(new Map<string, { index: number; target: string | null }>());
  const followingLink = useRef(false);

  useEffect(() => {
    openTarget(window.location.hash);
    const onHashChange = () => {
      const followed = followingLink.current;
      followingLink.current = false;
      if (followed) return; // onClick has already opened it
      const place = leftFrom.current.get(window.location.hash);
      if (place) setShown({ ...place, moved: true });
      else openTarget(window.location.hash);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [openTarget]);

  useEffect(() => {
    if (!shown.moved) return;
    const element = shown.target === null ? root.current : document.getElementById(shown.target);
    element?.scrollIntoView({ block: "start" });
  }, [shown]);

  const onClick = (event: MouseEvent) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return; // opens elsewhere
    const link = (event.target as Element).closest("a");
    const hash = link?.getAttribute("href");
    if (!link || !hash?.startsWith("#")) return;
    // Following the link we are already at doesn't fire hashchange, but still has to scroll to it
    if (hash !== window.location.hash) {
      leftFrom.current.set(window.location.hash, { index, target: link.closest("[id]")?.id ?? null });
      followingLink.current = true;
    }
    openTarget(hash);
  };

  const goTo = (next: number) => setShown({ index: next, target: null, moved: true });

  const view = (
    <div ref={root} className="paper-view" onClick={onClick}>
      {pages.map((page, pageIndex) => (
        <div key={pageIndex} data-paper-section={pageIndex} hidden={pageIndex !== index}>
          {page}
        </div>
      ))}
      {pages.length > 1 && (
        <Pager className="paper-pager" noun="Section" page={index + 1} pageCount={pages.length} onPageChange={(page) => goTo(page - 1)} />
      )}
    </div>
  );
  if (contents === undefined) return view;
  return (
    <div className="paper-with-contents">
      <nav className="paper-contents" aria-label="Contents">
        {contents.map((name, pageIndex) => (
          <button key={pageIndex} type="button" aria-current={pageIndex === index || undefined} onClick={() => goTo(pageIndex)}>
            {name}
          </button>
        ))}
      </nav>
      {view}
    </div>
  );
}
