"use client";

import { useSyncExternalStore } from "react";

const never = () => () => {};

/** "Today, 9:41 PM", "Yesterday", "Dec 22". In the reader's time zone, which only the browser knows, so it appears after loading. */
export function When({ time }: { time: string }) {
  const text = useSyncExternalStore(never, () => describe(new Date(time), new Date()), () => "\u00a0");
  return <time dateTime={time}>{text}</time>;
}

function describe(date: Date, now: Date): string {
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (date.toDateString() === now.toDateString()) return `Today, ${date.toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" })}`;
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString("en", { month: "short", day: "numeric", ...(date.getFullYear() !== now.getFullYear() && { year: "numeric" }) });
}
