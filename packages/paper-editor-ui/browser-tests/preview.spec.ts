import type { Page } from "@playwright/test";
import { expect, test } from "./editor";

const sheet = (page: Page) => page.locator(".pe-preview .paper-page").first();

/** Equations in the preview that stick out of their line, and the smallest size any was given, in percent. */
const measure = (page: Page) =>
  page.locator(".pe-preview").evaluate((preview) => {
    const equations = [...preview.querySelectorAll<HTMLElement>(".paper-display")];
    const sticksOut = (equation: HTMLElement) =>
      [...equation.querySelectorAll(".katex-base")].some((part) => part.getBoundingClientRect().right > equation.getBoundingClientRect().right + 1.5);
    return { outside: equations.filter(sticksOut).length, smallest: Math.min(...equations.map((equation) => parseFloat(equation.style.fontSize || "100"))) };
  });

test("an equation too wide for the page wraps, or gets smaller when it can't", async ({ editor, page }) => {
  await editor.goTo("Theorem 2");
  await editor.box("equation").click();
  const source = editor.open.locator("textarea");
  const sum = Array.from({ length: 30 }, (_, index) => `x_{${index}}`).join(" + ");

  await source.fill(sum);
  await expect(page.locator(".pe-preview .paper-equation .katex-base")).toHaveCount(30);
  await expect.poll(() => measure(page)).toEqual({ outside: 0, smallest: 100 });

  await source.fill(`\\begin{align*} y &= ${sum} \\end{align*}`);
  await expect.poll(async () => (await measure(page)).smallest).toBeLessThan(90);
  expect((await measure(page)).outside).toBe(0);

  await source.fill("a = b");
  await expect.poll(() => measure(page)).toEqual({ outside: 0, smallest: 100 });
});

test("the page follows the colour scheme, and an SVG figure gets a dark version", async ({ editor, page }) => {
  await editor.goTo("An example");
  const background = () => sheet(page).evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(await background()).not.toBe("rgb(255, 255, 255)");
  await expect(page.locator(".pe-preview .paper-drawing")).toHaveCSS("filter", /invert/);
  await page.evaluate(() => (document.documentElement.style.colorScheme = "light"));
  expect(await background()).toBe("rgb(255, 255, 255)");
});
