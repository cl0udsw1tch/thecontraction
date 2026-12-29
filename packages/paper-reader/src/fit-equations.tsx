"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Around formulas shown with `Maths`: wide ones wrap by themselves (see `mathsHtml`), and what can't wrap is made smaller here, so nothing scrolls sideways. */
export function FitEquations({ className, children }: { className?: string; children: ReactNode }) {
  const page = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = page.current!;
    let frame = 0;
    const fitSoon = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => fitEquations(element));
    };
    fitEquations(element);
    // Also fires when a hidden page is shown
    const resized = new ResizeObserver(fitSoon);
    resized.observe(element);
    // An editor changes the page in place
    const changed = new MutationObserver(fitSoon);
    changed.observe(element, { childList: true, subtree: true });
    document.fonts.addEventListener("loadingdone", fitSoon);
    return () => {
      cancelAnimationFrame(frame);
      resized.disconnect();
      changed.disconnect();
      document.fonts.removeEventListener("loadingdone", fitSoon);
    };
  }, []);

  return (
    <div ref={page} className={className}>
      {children}
    </div>
  );
}

const MAX_STEPS = 12;

function fitEquations(page: HTMLElement) {
  if (page.clientWidth === 0) return; // hidden
  const equations = [...page.querySelectorAll<HTMLElement>(".paper-display")];
  for (const equation of equations) equation.style.fontSize = "";
  // All are measured before any is changed, so the browser lays the page out once per step
  let tooWide = equations.map((equation) => ({ equation, size: 1 }));
  // Some spaces in a formula don't shrink with it, so a step can fall just short
  for (let step = 0; step < MAX_STEPS && tooWide.length > 0; step++) {
    tooWide = tooWide.map(({ equation, size }) => ({ equation, size: size * Math.min(1, roomFor(equation)) })).filter(({ size }, index) => size < tooWide[index]!.size);
    for (const { equation, size } of tooWide) equation.style.fontSize = `${size * 100}%`;
  }
}

/** The space an equation has, as a part of what it needs. */
function roomFor(equation: HTMLElement): number {
  const maths = equation.querySelector(".katex-html");
  if (!maths) return 1;
  const wraps = equation.querySelector(".katex-display") === null;
  const width = (element: Element) => element.getBoundingClientRect().width;
  let line = 0;
  let widest = 0;
  for (const part of maths.children) {
    if (part.classList.contains("katex-newline")) line = 0;
    if (!part.classList.contains("katex-base")) continue;
    line = wraps ? width(part) : line + width(part);
    widest = Math.max(widest, line);
  }
  // A number sits at the right edge, and the formula is centred: it needs that space on both sides
  const number = maths.querySelector(".katex-tag");
  const needed = widest + (number ? 2 * width(number) + 16 : 0);
  return needed === 0 ? 1 : equation.clientWidth / (needed + 1);
}
