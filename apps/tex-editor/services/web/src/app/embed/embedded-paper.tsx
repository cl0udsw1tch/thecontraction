"use client";

import { useEffect, useState } from "react";
import { MESSAGE_SOURCE, isRenderMessage, type EmbedMessage, type RenderMessage } from "@/embed/protocol";

interface RenderedPaper {
  ok: boolean;
  log: string;
  html: string | null;
}

function decodeBase64(base64: string): string {
  const bytes = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function EmbeddedPaper({ allowedOrigins }: { allowedOrigins: string[] }) {
  const [paper, setPaper] = useState<RenderedPaper | null>(null);
  const [status, setStatus] = useState<"waiting" | "rendering" | "done" | "error">("waiting");

  useEffect(() => {
    const parent = window.parent;
    const tell = (message: EmbedMessage, targetOrigin: string) => parent.postMessage(message, targetOrigin);

    async function render(message: RenderMessage, hostOrigin: string) {
      setStatus("rendering");
      try {
        const { files, entry, format, renderer } = message;
        const response = await fetch("/api/renders", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ files, entry, format, renderer }),
        });
        if (!response.ok) throw new Error(`The renderer answered HTTP ${response.status}`);
        const result = (await response.json()) as {
          ok: boolean;
          log: string;
          artifacts: { kind: string; contentBase64: string }[];
        };
        const html = result.artifacts.find((artifact) => artifact.kind === "html");
        setPaper({ ok: result.ok, log: result.log, html: html ? decodeBase64(html.contentBase64) : null });
        setStatus("done");
        tell({ source: MESSAGE_SOURCE, type: "rendered", ok: result.ok, log: result.log }, hostOrigin);
      } catch (error) {
        setStatus("error");
        tell({ source: MESSAGE_SOURCE, type: "error", message: error instanceof Error ? error.message : String(error) }, hostOrigin);
      }
    }

    function onMessage(event: MessageEvent) {
      if (event.source !== parent || !allowedOrigins.includes(event.origin)) return;
      if (isRenderMessage(event.data)) void render(event.data, event.origin);
    }

    window.addEventListener("message", onMessage);
    // Announce to each allowed origin; the browser delivers it only to the one that matches the parent.
    for (const origin of allowedOrigins) tell({ source: MESSAGE_SOURCE, type: "ready" }, origin);
    return () => window.removeEventListener("message", onMessage);
  }, [allowedOrigins]);

  if (status === "waiting") return <p className="p-4 text-sm text-fg-muted">Waiting for a paper to render…</p>;
  if (status === "rendering") return <p className="p-4 text-sm text-fg-muted">Rendering…</p>;
  if (status === "error") return <p className="p-4 text-sm text-negative">The renderer could not be reached.</p>;
  if (!paper?.html) {
    return <pre className="p-4 font-mono text-sm whitespace-pre-wrap text-negative">{paper?.log}</pre>;
  }
  // The output is untrusted HTML: an empty sandbox disables scripts and gives it a unique origin.
  return <iframe title="Rendered paper" sandbox="" srcDoc={paper.html} className="h-screen w-full border-0 bg-white" />;
}
