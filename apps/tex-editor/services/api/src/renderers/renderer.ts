export interface RenderFile {
  /** Relative path with forward slashes, already validated. */
  path: string;
  content: Buffer;
}

export interface RenderInput {
  entry: string | undefined;
  format: "html" | "pdf" | undefined;
  files: RenderFile[];
}

export interface RenderArtifact {
  kind: "html" | "pdf" | "log";
  name: string;
  mime: string;
  content: Buffer;
}

export interface RenderOutput {
  /** False when the document could not be rendered. A failed render is a normal result, not an exception. */
  ok: boolean;
  artifacts: RenderArtifact[];
  log: string;
}

/**
 * Turns a set of files into output. To add one: implement this, then register it in `registry.ts`.
 * A real renderer must run with no shell escape, no network, a time and memory limit, and a throwaway directory per render.
 */
export interface Renderer {
  readonly name: string;
  render(input: RenderInput): Promise<RenderOutput>;
}
