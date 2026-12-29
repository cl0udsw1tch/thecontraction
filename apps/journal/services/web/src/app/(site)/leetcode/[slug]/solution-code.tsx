"use client";

import type { Solution } from "@thecontraction/journal-contracts";
import { Button } from "@thecontraction/ui-components/button";
import { TogglePill } from "@thecontraction/ui-components/toggle-pill";
import { useState } from "react";
import { highlight, type CodePart } from "@/lib/highlight";

const COLORS: Record<CodePart["kind"], string | undefined> = { plain: undefined, keyword: "text-accent", comment: "text-fg-muted", string: "text-positive" };

export function SolutionCode({ code }: { code: Solution["code"] }) {
  const [language, setLanguage] = useState(code[0]!.language);
  const [copied, setCopied] = useState<string>();
  const { source } = code.find((version) => version.language === language)!;
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-surface">
      <div className="flex items-center justify-between border-b border-border py-1.5 pr-2 pl-4 text-sm text-fg-muted">
        {code.length > 1 ? (
          <div role="group" aria-label="Language" className="flex gap-2">
            {code.map((version) => (
              <TogglePill key={version.language} pressed={version.language === language} onPressedChange={() => setLanguage(version.language)}>
                {version.language}
              </TogglePill>
            ))}
          </div>
        ) : (
          language
        )}
        <Button variant="secondary" onClick={() => void navigator.clipboard.writeText(source).then(() => setCopied(source))}>
          {copied === source ? "Copied" : "Copy"}
        </Button>
      </div>
      <pre tabIndex={0} aria-label={`Code in ${language}`} className="overflow-x-auto p-4 font-mono text-sm leading-[1.6]">
        {highlight(source, language).map((part, index) => (
          <span key={index} className={COLORS[part.kind]}>
            {part.text}
          </span>
        ))}
      </pre>
    </div>
  );
}
