import { expect, test as base, type Locator, type Page } from "@playwright/test";
import type { Paper } from "@thecontraction/tex-editor-contracts";

/** The editor on the development page, with the sample paper. */
export class EditorPage {
  constructor(readonly page: Page) {}

  box(type: string, nth = 0): Locator {
    return this.page.locator(`.pe-write .pe-${type}[data-box-id]`).nth(nth);
  }
  get open(): Locator {
    return this.page.locator(".pe-box[data-open]");
  }
  text(box: Locator): Locator {
    return box.locator(".pe-text").first();
  }
  button(name: string | RegExp): Locator {
    return this.open.getByRole("button", { name });
  }
  async goTo(section: string) {
    await this.page.locator(".pe-outline-name", { hasText: section }).click();
  }
  /** The boxes shown: ">" inside a statement, "*" open, "-" minimized. */
  shown(): Promise<string> {
    return this.page.locator(".pe-write .pe-box").evaluateAll((boxes) =>
      boxes
        .map((box) => {
          const type = [...box.classList].find((name) => name.startsWith("pe-") && name !== "pe-box")!.slice(3);
          return `${box.closest(".pe-inside") ? ">" : ""}${type}${box.querySelector(".pe-count") ? "-" : ""}${box.hasAttribute("data-open") ? "*" : ""}`;
        })
        .join(" "),
    );
  }
  async expectShown(boxes: string) {
    await expect.poll(() => this.shown()).toBe(boxes);
  }
  paper(): Promise<Paper> {
    return this.page.evaluate(() => (window as unknown as { paper: Paper }).paper);
  }
  /** The text of a node as `Let $x$ be`, with *bold*, /italic/, [reference] and $$display$$. */
  async source(id: string): Promise<string> {
    const found = findNode(await this.paper(), id);
    const lines = (found?.content ?? found?.title ?? found?.caption ?? found?.name) as Part[] | undefined;
    return (found?.items as Part[][] | undefined)?.map(show).join(" | ") ?? (lines ? show(lines) : (found?.tex as string));
  }
  async openId(): Promise<string> {
    return (await this.open.getAttribute("data-box-id"))!;
  }
  async expectSource(source: string) {
    const id = await this.openId();
    await expect.poll(() => this.source(id)).toBe(source);
  }
  /** Adds a box at the end of the section shown. */
  async add(type: string) {
    await this.page.getByRole("button", { name: "+ Add a box" }).click();
    await this.page.locator(".pe-menu").getByRole("button", { name: type, exact: true }).click();
  }
  async drag(from: Locator, to: Locator) {
    const grip = from.locator("[data-grip]");
    await grip.scrollIntoViewIfNeeded();
    const start = (await grip.boundingBox())!;
    const end = (await to.boundingBox())!;
    const { mouse } = this.page;
    await mouse.move(start.x + 10, start.y + 10);
    await mouse.down();
    await mouse.move(start.x + 10, (start.y + end.y) / 2, { steps: 3 });
    await mouse.move(end.x + 20, end.y + end.height / 2, { steps: 3 });
    await mouse.up();
  }
  async paste(text: string) {
    // A real paste follows a key or a menu, by when the editor has seen the caret move
    await this.page.waitForTimeout(60);
    await this.page.evaluate((value) => {
      const data = new DataTransfer();
      data.setData("text/plain", value);
      const event = new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: data });
      // Firefox ignores clipboardData given to the constructor
      if (!event.clipboardData?.getData("text/plain")) Object.defineProperty(event, "clipboardData", { value: data });
      document.activeElement!.dispatchEvent(event);
    }, text);
  }
}

interface Part { type: string; text?: string; tex?: string; targetId?: string; bold?: boolean; italic?: boolean }
type AnyNode = Record<string, unknown> & { id: string };

const show = (parts: Part[]) =>
  parts
    .map((part) => {
      if (part.type === "inlineMath") return `$${part.tex}$`;
      if (part.type === "displayMath") return `$$${part.tex}$$`;
      if (part.type === "reference") return `[${part.targetId}]`;
      const italic = part.italic ? `/${part.text}/` : part.text;
      return part.bold ? `*${italic}*` : italic;
    })
    .join("");

function findNode(value: unknown, id: string): AnyNode | null {
  if (typeof value !== "object" || value === null) return null;
  if ((value as AnyNode).id === id) return value as AnyNode;
  for (const inner of Object.values(value)) {
    const found = findNode(inner, id);
    if (found) return found;
  }
  return null;
}

export const test = base.extend<{ editor: EditorPage }>({
  editor: async ({ page }, use) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
    await page.goto("/");
    await expect(page.locator(".pe-box").first()).toBeVisible();
    await use(new EditorPage(page));
    expect(errors).toEqual([]);
  },
});
export { expect };
