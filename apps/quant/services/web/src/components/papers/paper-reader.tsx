"use client";

import { useState } from "react";
import { Card } from "@thecontraction/ui-components/card";
import { SegmentedControl } from "@thecontraction/ui-components/segmented-control";
import type { ReaderSource } from "@/lib/papers";

type PaperReaderProps = { title: string; sources: ReaderSource[] };

/** The paper's PDF in a frame, with a choice of source when there's more than one. */
export function PaperReader({ title, sources }: PaperReaderProps) {
  const [key, setKey] = useState(sources[0]?.key);
  const source = sources.find((s) => s.key === key) ?? sources[0];
  if (!source) return null;

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-2.5">
        {sources.length > 1 ? (
          <SegmentedControl
            aria-label="Source"
            size="sm"
            options={sources.map((s) => ({ value: s.key, label: s.label }))}
            value={source.key}
            onChange={setKey}
          />
        ) : (
          <span className="text-xs text-fg-subtle">{source.label}</span>
        )}
        <a
          href={source.url}
          target="_blank"
          rel="noreferrer"
          className="text-xs text-fg-muted transition-colors hover:text-fg"
        >
          Open in new tab ↗
        </a>
      </div>
      <iframe
        key={source.url}
        src={source.url}
        title={title}
        referrerPolicy="no-referrer"
        className="block h-[calc(100dvh-16rem)] min-h-[32rem] w-full bg-surface"
      />
    </Card>
  );
}
