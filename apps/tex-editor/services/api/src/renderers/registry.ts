import { PlaceholderHtmlRenderer } from "./placeholder-html-renderer.js";
import type { Renderer } from "./renderer.js";

/** Every renderer this server offers, by name. Add new ones here. */
export function createRendererRegistry(): Map<string, Renderer> {
  const renderers: Renderer[] = [new PlaceholderHtmlRenderer()];
  return new Map(renderers.map((renderer) => [renderer.name, renderer]));
}
