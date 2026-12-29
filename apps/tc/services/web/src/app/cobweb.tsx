"use client";

import { useEffect, useState, type PointerEvent } from "react";

const WIDTH = 600;
const HEIGHT = 560;
/** Both axes run from 0 to this. */
const MAX = 1.35;
const LEFT = 30;
const PLOT = { width: 550, height: 510, bottom: 530 };
/** Where cos x = x: every starting point ends here. */
const FIXED_POINT = 0.739085;

const px = (x: number) => (LEFT + (x / MAX) * PLOT.width).toFixed(1);
const py = (y: number) => (PLOT.bottom - (y / MAX) * PLOT.height).toFixed(1);
const line = (points: [number, number][]) => points.map(([x, y], index) => `${index ? "L" : "M"}${px(x)} ${py(y)}`).join("");

const CURVE = line(Array.from({ length: 81 }, (_, index) => [(MAX * index) / 80, Math.cos((MAX * index) / 80)]));

/** Up to the curve, across to the diagonal, and again. */
function pathFrom(start: number): string {
  const points: [number, number][] = [[start, 0]];
  let x = start;
  for (let step = 0; step < 24; step++) {
    const y = Math.cos(x);
    points.push([x, y], [y, y]);
    x = y;
  }
  return line(points);
}

/** A contraction at work: whichever start the pointer picks, taking the cosine again and again leads to the same point. */
export function Cobweb({ className = "" }: { className?: string }) {
  const [start, setStart] = useState(0.12);
  const [goal, setGoal] = useState(0.12);

  useEffect(() => {
    if (start === goal) return;
    const frame = requestAnimationFrame(() => {
      const isStill = matchMedia("(prefers-reduced-motion: reduce)").matches;
      setStart(isStill || Math.abs(goal - start) < 0.0005 ? goal : start + (goal - start) * 0.14);
    });
    return () => cancelAnimationFrame(frame);
  }, [start, goal]);

  const follow = (event: PointerEvent<SVGSVGElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const x = ((((event.clientX - left) / width) * WIDTH - LEFT) / PLOT.width) * MAX;
    setGoal(Math.min(MAX, Math.max(0, x)));
  };

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label="A cobweb diagram: from any starting point, taking the cosine again and again leads to the same point"
      className={`w-full touch-pan-y fill-none ${className}`}
      onPointerDown={follow}
      onPointerMove={follow}
    >
      <path className="stroke-border-strong" d={`M${px(0)} ${py(MAX)}V${py(0)}H${px(MAX)}`} />
      <path className="stroke-fg-muted" d={line([[0, 0], [MAX, MAX]])} />
      <path className="stroke-fg stroke-[2.2]" d={CURVE} />
      <path className="stroke-accent stroke-[1.6]" strokeLinejoin="round" d={pathFrom(start)} />
      <circle className="fill-fg" cx={px(start)} cy={py(0)} r={4.5} />
      <circle className="fill-accent" cx={px(FIXED_POINT)} cy={py(FIXED_POINT)} r={5.5} />
      <g className="fill-fg-muted font-title text-[15px] italic">
        <text x={px(0.1)} y={py(1.035)}>y = cos x</text>
        <text x={px(1.13)} y={py(1.25)}>y = x</text>
      </g>
    </svg>
  );
}
