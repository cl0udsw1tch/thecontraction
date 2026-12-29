import { SITE } from "./site";

const DAY = { month: "short", day: "numeric", year: "numeric" } as const;

/** "Jun 17, 2026" */
export const dayOf = (time: string) => new Date(time).toLocaleDateString("en-US", { ...DAY, timeZone: SITE.timeZone });

/** The same for a day without a time, "2026-06-17". */
export const showDay = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", { ...DAY, timeZone: "UTC" });

/** Today as "2026-06-17". */
export const today = () => new Date().toLocaleDateString("en-CA", { timeZone: SITE.timeZone });
