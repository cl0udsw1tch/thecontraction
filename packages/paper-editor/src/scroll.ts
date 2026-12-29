/** Scrolls a pane until an element in it can be seen. Unlike `scrollIntoView`, it never moves the page around the editor. */
export function scrollToSee(pane: HTMLElement | null, element: Element | null | undefined) {
  if (!pane || !element) return;
  const box = element.getBoundingClientRect();
  const view = pane.getBoundingClientRect();
  if (box.top < view.top + 20 || box.bottom > view.bottom) pane.scrollTop += box.top - view.top - 80;
}

export const byDataId = (root: ParentNode | null, attribute: "data-box-id" | "data-node-id" | "data-outline-id", id: string) =>
  root?.querySelector<HTMLElement>(`[${attribute}="${CSS.escape(id)}"]`);
