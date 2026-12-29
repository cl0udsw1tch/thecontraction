import { expect, test } from "./editor";

test.beforeEach(async ({ editor }) => {
  await editor.add("Paragraph");
});

test("typed maths becomes a box, money doesn't", async ({ editor, page }) => {
  await page.keyboard.type("Let $x^2$ be \\(y\\), or $5 and $6. \\$");
  await editor.expectSource("Let $x^2$ be $y$, or $5 and $6. $");
  await expect(editor.open.locator(".pe-maths .katex")).toHaveCount(2);
});

test("maths boxes open by mouse and by caret, and an empty one goes away", async ({ editor, page }) => {
  await page.keyboard.type("Let ");
  await editor.button("+ Inline maths").click();
  await page.keyboard.type("x^2");
  await page.keyboard.press("Enter");
  await page.keyboard.type(" be small");
  await editor.expectSource("Let $x^2$ be small");

  await editor.open.locator(".pe-maths").click();
  await page.keyboard.press("End");
  await page.keyboard.type("+1");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.type("!");
  await editor.expectSource("Let $x^2+1$! be small");

  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(editor.open.locator(".pe-maths textarea")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(editor.open).toHaveCount(1);
  await page.keyboard.press("Backspace");
  await editor.expectSource("Let ! be small");

  await editor.button("+ Inline maths").click();
  await editor.text(editor.open).click({ position: { x: 4, y: 14 } });
  await expect(editor.open.locator(".pe-maths")).toHaveCount(0);
  await editor.expectSource("Let ! be small");
});

test("display maths sits between text", async ({ editor, page }) => {
  await page.keyboard.type("So ");
  await editor.button("+ Display maths").click();
  await page.keyboard.type("a \\le b");
  await page.keyboard.press("Enter");
  await page.keyboard.type("and then.");
  await editor.expectSource("So $$a \\le b$$and then.");
});

test("bold, italic and references", async ({ editor, page }) => {
  await page.keyboard.type("a ");
  await editor.button("Bold").click();
  await expect(editor.button("Bold")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.type("b");
  await editor.button("Bold").click();
  await page.keyboard.press("ControlOrMeta+i");
  await page.keyboard.type("c");
  await page.keyboard.press("ControlOrMeta+i");
  await page.keyboard.type(" see ");
  await editor.open.getByLabel("Insert reference").selectOption({ label: "Theorem 2: Banach" });
  await page.keyboard.type(".");
  await editor.expectSource("a *b*/c/ see [thm-banach].");
  await expect(editor.open.locator(".pe-reference")).toHaveText("Theorem 2");
});

test("references follow what they point at", async ({ editor, page }) => {
  await editor.open.getByLabel("Insert reference").selectOption({ label: "Theorem 2: Banach" });
  await editor.goTo("Theorem 2");
  await editor.open.getByLabel("Type of box").selectOption("lemma");
  await editor.goTo("Introduction");
  await expect(editor.box("paragraph", 1).locator(".pe-reference")).toHaveText("Lemma 2");
  await editor.goTo("Lemma 2");
  await editor.button("Delete").click();
  await editor.goTo("Introduction");
  await expect(editor.box("paragraph", 1).locator(".pe-reference")).toHaveText("Missing reference");
});

test("Enter splits a paragraph and Backspace joins it", async ({ editor, page }) => {
  await page.keyboard.type("One two");
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Enter");
  await editor.expectShown("paper section paragraph paragraph paragraph*");
  await editor.expectSource("two");
  await page.keyboard.type("x");
  await editor.expectSource("xtwo");
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Backspace");
  await editor.expectShown("paper section paragraph paragraph*");
  await page.keyboard.type("|");
  await editor.expectSource("One|two");
});

test("pasting keeps paragraphs apart and reads their maths", async ({ editor, page }) => {
  await page.keyboard.type("[]");
  await page.keyboard.press("ArrowLeft");
  await editor.paste("A $x$ one\nsame.\n\nTwo \\textbf{b}.\n\nThree");
  await editor.expectShown("paper section paragraph paragraph paragraph paragraph*");
  await page.keyboard.type("!");
  await editor.expectSource("Three!]");
  const [, first] = (await editor.paper()).sections[0]!.blocks;
  expect(first).toMatchObject({ content: [{ text: "[A " }, { tex: "x" }, { text: " one same." }] });
});

test("copies formatted text between boxes", async ({ editor, page, browserName }) => {
  test.skip(browserName === "webkit", "WebKit's headless clipboard is not available");
  await page.keyboard.type("a $x$ b");
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("ControlOrMeta+c");
  await page.keyboard.press("End");
  await page.keyboard.press("ControlOrMeta+v");
  await editor.expectSource("a $x$ ba $x$ b");
});

test("undo and redo cover typing, maths and structure", async ({ editor, page }) => {
  await page.keyboard.type("abc");
  await page.keyboard.press("Enter");
  await editor.expectShown("paper section paragraph paragraph paragraph*");
  await page.keyboard.press("ControlOrMeta+z");
  await editor.expectShown("paper section paragraph paragraph*");
  await editor.expectSource("abc");
  await page.getByRole("button", { name: "Undo" }).click();
  await editor.expectSource("");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(editor.box("paragraph", 1)).toHaveCount(0);
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Redo" }).click();
  await editor.expectShown("paper section paragraph paragraph paragraph*");
});

test("lists have an item per line", async ({ editor, page }) => {
  await editor.add("List");
  await page.keyboard.type("one");
  await page.keyboard.press("Enter");
  await page.keyboard.type("two $x$");
  await page.keyboard.press("Enter");
  await editor.expectSource("one | two $x$ | ");
  await page.keyboard.press("Backspace");
  await editor.expectSource("one | two $x$");
});

test("titles and captions can't hold display maths", async ({ editor, page }) => {
  await editor.text(editor.box("section")).click();
  await page.keyboard.press("End");
  await page.keyboard.type(" \\[T\\]");
  await editor.expectSource("Introduction $T$");
  await page.keyboard.press("Enter");
  await editor.expectSource("Introduction $T$");
  await expect(editor.button("+ Display maths")).toHaveCount(0);
  await expect(page.locator(".pe-outline-name").first().locator(".katex")).toHaveCount(1);
});

test("equations show the formula until clicked", async ({ editor, page }) => {
  await editor.add("Equation");
  await page.keyboard.type("a=b");
  await page.keyboard.press("Enter");
  await editor.expectSource("a=b");
  await expect(editor.open.locator(".katex")).toBeVisible();
  await editor.open.getByLabel("Type of box").selectOption("paragraph");
  await editor.expectSource("$$a=b$$");
});

test("composed input arrives whole", async ({ editor, page, browserName }) => {
  test.skip(browserName !== "chromium", "Only Chromium lets a test compose text");
  const session = await page.context().newCDPSession(page);
  await page.keyboard.type("a");
  await session.send("Input.imeSetComposition", { text: "に", selectionStart: 1, selectionEnd: 1 });
  await session.send("Input.imeSetComposition", { text: "にほん", selectionStart: 3, selectionEnd: 3 });
  await session.send("Input.insertText", { text: "日本" });
  await page.keyboard.type("b");
  await editor.expectSource("a日本b");
});
