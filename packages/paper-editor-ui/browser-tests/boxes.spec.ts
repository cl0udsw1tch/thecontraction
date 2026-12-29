import { expect, test } from "./editor";

const SECTION_2 = "section definition >paragraph subsection theorem >paragraph proof >paragraph >paragraph >equation corollary >paragraph";

test("a click opens a box in place and a click on nothing closes it", async ({ editor, page }) => {
  await editor.goTo("Theorem 2");
  const paragraph = page.locator(".pe-statement-corollary .pe-paragraph");
  await paragraph.scrollIntoViewIfNeeded();
  const before = (await paragraph.boundingBox())!;
  await editor.text(paragraph).click();
  await editor.expectShown(`${SECTION_2}*`);
  expect(Math.abs((await paragraph.boundingBox())!.y - before.y)).toBeLessThan(2);
  await page.locator(".pe-header h1").click();
  await editor.expectShown(SECTION_2);
  await editor.text(paragraph).click();
  await page.keyboard.press("Escape");
  await editor.expectShown(SECTION_2);
});

test("selecting text past the edge of a box keeps it open", async ({ editor, page }) => {
  const box = (await editor.text(editor.box("paragraph")).boundingBox())!;
  await page.mouse.move(box.x + 60, box.y + 16);
  await page.mouse.down();
  await page.mouse.move(box.x - 25, box.y + 16, { steps: 3 });
  await page.mouse.up();
  await editor.expectShown("paper section paragraph*");
});

test("adds a proof and leaves it with Enter", async ({ editor, page }) => {
  await editor.add("Proof");
  await page.keyboard.type("One.");
  await page.keyboard.press("Enter");
  await editor.expectShown("paper section paragraph proof >paragraph >paragraph*");
  await page.keyboard.press("Enter");
  await editor.expectShown("paper section paragraph proof >paragraph paragraph*");
  await page.keyboard.type("Outside");
  await editor.expectSource("Outside");
});

test("offers only what fits inside a statement", async ({ editor, page }) => {
  await editor.goTo("Proof");
  await page.getByRole("button", { name: "+ Add to this proof" }).click();
  await expect(page.locator(".pe-menu button")).toHaveText(["Paragraph", "List", "Raw TeX", "Equation", "Graphic", "Table"]);
  await page.locator(".pe-menu").getByRole("button", { name: "Table" }).click();
  await editor.expectShown(SECTION_2.replace(">equation", ">equation >table*"));
  await editor.box("table").getByLabel("Row 2, column 1").click();
  await page.keyboard.type("$k$");
  await editor.button("Add column").click();
  const paper = await editor.paper();
  expect(JSON.stringify(paper)).toContain('"rows":[[[],[],[]],[[{"type":"inlineMath","tex":"k"}],[],[]]]');
});

test("moves boxes with the buttons and keeps the button focused", async ({ editor, page }) => {
  await editor.goTo("Equation (1)");
  await editor.button("Move down").click();
  await editor.expectShown(SECTION_2.replace(">equation", "equation*"));
  await expect(editor.button("Move down")).toBeFocused();
  await page.keyboard.press("Enter");
  await editor.expectShown(SECTION_2.replace(" >equation", "").replace("corollary", "corollary >equation*"));
  await editor.button("Move up").click();
  await editor.button("Move up").click();
  await editor.expectShown(SECTION_2.replace(">equation", ">equation*"));
});

test("drags boxes between statements and onto the outline", async ({ editor, page }) => {
  // Tall enough that nothing scrolls while dragging, also not from being near the bottom edge
  await page.setViewportSize({ width: 1500, height: 2400 });
  await editor.goTo("Proof");
  await editor.drag(editor.box("equation"), page.locator(".pe-statement-corollary .pe-gap-end"));
  await editor.expectShown(SECTION_2.replace(" >equation", "") + " >equation*");
  await editor.drag(editor.box("corollary"), page.locator(".pe-outline-name", { hasText: "An example" }));
  await editor.expectShown(SECTION_2.replace(" >equation corollary >paragraph", ""));
  await expect(page.getByRole("status")).toContainText("Moved to An example");
  await page.getByRole("status").getByRole("button", { name: "Undo" }).click();
  await editor.expectShown(SECTION_2.replace(" >equation", "") + " >equation*");
  await editor.drag(editor.box("corollary"), page.locator(".pe-statement-theorem .pe-gap-end"));
  await expect(editor.box("corollary")).toBeVisible();
  expect(await editor.shown()).not.toContain(">corollary");
});

test("minimizes headings and statements", async ({ editor, page }) => {
  await editor.goTo("contraction theorem");
  await page.getByRole("button", { name: "Minimize everything in this proof" }).click();
  await editor.expectShown("section* definition >paragraph subsection theorem >paragraph proof- corollary >paragraph");
  await editor.box("subsection").getByRole("button", { name: /^Minimize/ }).click();
  await editor.expectShown("section* definition >paragraph subsection-");
  await expect(editor.box("subsection").locator(".pe-count")).toHaveText("8 boxes hidden");
  await editor.goTo("Equation (1)");
  await editor.expectShown(SECTION_2.replace(">equation", ">equation*"));
});

test("asks before deleting what is inside", async ({ editor, page }) => {
  await editor.goTo("Proof");
  await editor.button("Delete").click();
  await expect(editor.button("Cancel")).toBeFocused();
  await editor.button("Keep the boxes").click();
  await editor.expectShown("section definition >paragraph subsection theorem >paragraph paragraph paragraph equation corollary >paragraph");
  await page.getByRole("status").getByRole("button", { name: "Undo" }).click();
  await editor.goTo("contraction theorem");
  await editor.button("Delete").click();
  await editor.button("Delete all 12").click();
  await editor.expectShown("paper section paragraph");
  await expect(page.getByText("Section 1 of 2")).toBeVisible();
});

test("keeps the last section", async ({ editor, page }) => {
  for (const section of ["contraction theorem", "An example"]) {
    await editor.goTo(section);
    await editor.button("Delete").click();
    await editor.button(/^Delete all/).click();
  }
  await expect(editor.box("section").getByLabel("Type of box")).toBeDisabled();
  await editor.goTo("Introduction");
  await editor.button("Delete").click();
  await editor.button(/^Delete all/).click();
  await expect(page.getByRole("status")).toHaveText("A paper needs at least one section");
});

test("title, authors and tags", async ({ editor, page }) => {
  await editor.box("paper").locator(".pe-top").click();
  await editor.button("+ Author").click();
  await page.keyboard.type("B. & Co ");
  await expect(page.locator(".paper-authors")).toHaveText("Sample author, B. & Co");
  await editor.button("+ Author").click();
  await expect(editor.open.getByRole("textbox", { name: /^Author/ })).toHaveCount(3);
  expect((await editor.paper()).authors).toEqual(["Sample author", "B. & Co"]);
  await editor.button("Remove author 1").click();
  await editor.open.getByLabel("Add a tag").click();
  await page.keyboard.type("draft,analysis");
  await page.keyboard.press("Enter");
  await expect.poll(async () => (await editor.paper()).tags).toEqual(["analysis", "draft"]);
  await page.keyboard.press("Backspace");
  expect(await editor.paper()).toMatchObject({ tags: ["analysis"], authors: ["B. & Co"] });
  await expect(page.locator(".pe-preview")).not.toContainText("analysis");
});

test("chooses a graphic", async ({ editor, page }) => {
  await editor.add("Graphic");
  await editor.open.locator("input[type=file]").setInputFiles({ name: "dot.svg", mimeType: "image/svg+xml", buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>') });
  await expect(editor.open.locator("img")).toBeVisible();
  await editor.open.getByRole("slider").fill("40");
  expect((await editor.paper()).sections[0]!.blocks.at(-1)).toMatchObject({ file: "dot.svg", width: 40 });
  await expect(page.locator(".pe-preview img").first()).toHaveAttribute("style", "width: 40%;");
});

test("steps through sections, and reading keeps the place", async ({ editor, page }) => {
  await page.getByRole("button", { name: "Next" }).click();
  await editor.expectShown(SECTION_2);
  await page.getByRole("radio", { name: "Read" }).click();
  await expect(page.locator(".pe-preview .paper")).toHaveCount(1);
  await page.getByRole("button", { name: "Previous" }).click();
  await page.locator(".pe-preview a", { hasText: "Figure 1" }).click();
  await expect(page.locator(".pe-preview img")).toBeInViewport();
  await page.getByRole("radio", { name: "Split" }).click();
  await editor.expectShown("section paragraph figure table");
});

test("clicking the preview opens the box, also in another section", async ({ editor, page }) => {
  await page.locator(".pe-preview figcaption", { hasText: "Table 1" }).click();
  await editor.expectShown("section paragraph figure table*");
  await expect(editor.box("table")).toBeInViewport();
});

test("tabbing opens the box it reaches", async ({ editor, page }) => {
  await editor.text(editor.box("section")).click();
  await editor.add("Paragraph");
  await page.keyboard.press("ControlOrMeta+Enter");
  await editor.expectShown("paper section paragraph paragraph paragraph*");
});

test("adds sections", async ({ editor, page }) => {
  await page.getByRole("button", { name: "+ Section" }).click();
  await expect(page.getByText("Section 4 of 4")).toBeVisible();
  await page.keyboard.type("New");
  await editor.button("+ Subsection").click();
  await editor.expectShown("section subsection*");
  await editor.goTo("contraction theorem");
  await page.locator(".pe-write .pe-gap > button").first().click({ force: true });
  await expect(page.locator(".pe-menu button")).toHaveText(["Section"]);
});

test("works on a phone @phone", async ({ editor, page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await expect(page.getByRole("radio")).toHaveText(["Write", "Read"]);
  await expect(page.locator(".pe-outline")).toHaveCount(0);
  await page.getByRole("button", { name: "Contents" }).click();
  await editor.goTo("Theorem 2");
  await expect(page.locator(".pe-outline")).toHaveCount(0);
  await editor.expectShown(SECTION_2.replace("theorem", "theorem*"));
  await expect(editor.open).toBeInViewport();
  const overflow = await page.evaluate(() => [document.documentElement, document.querySelector(".pe-write")!].map((element) => element.scrollWidth - element.clientWidth));
  expect(overflow).toEqual([0, 0]);
});

test("scrolls while dragging near the edge, and Escape cancels", async ({ editor, page }) => {
  await page.setViewportSize({ width: 1500, height: 600 });
  await editor.goTo("Definition 1");
  const grip = (await editor.box("definition").locator("[data-grip]").boundingBox())!;
  const pane = (await page.locator(".pe-write").boundingBox())!;
  await page.mouse.move(grip.x + 10, grip.y + 10);
  await page.mouse.down();
  await page.mouse.move(grip.x + 10, pane.y + pane.height - 20, { steps: 4 });
  await expect(page.locator(".pe-statement-corollary")).toBeInViewport({ timeout: 8_000 });
  await expect(page.locator("[data-drop]")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(page.locator("[data-drop], [data-dragging]")).toHaveCount(0);
  expect((await editor.shown()).replace("*", "")).toBe(SECTION_2);
});
