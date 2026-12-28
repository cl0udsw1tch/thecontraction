"use client";

import { useState } from "react";
import { toIsoDate, type IsoDate } from "@/lib/dates";

/** Today's date, fixed for the component's lifetime so renders stay pure. */
export function useToday(): IsoDate {
  const [today] = useState(() => toIsoDate(Date.now()));
  return today;
}
