import { expect, test } from "@playwright/test";
import { signIn } from "./support/auth";
import { addCard, createSet, setFormIds } from "./support/content";

const ALLOWED = "e2e-cards@example.com";

test("validate, add in order, edit while hidden, unhide and delete with confirmation", async ({ page, context }): Promise<void> => {
  await signIn(context, ALLOWED);
  const setPath = await createSet(page, "Numbers");
  await expect(page.getByText("This set has no cards yet.")).toBeVisible();

  // Reject invalid fields.
  await page.getByLabel("Term", { exact: true }).fill("uno");
  await page.getByLabel("Description", { exact: true }).fill("   ");
  await page.getByRole("button", { name: "Add card", exact: true }).click();
  await expect(page.getByText("Description is required.", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Term", { exact: true })).toHaveValue("uno");
  await page.getByLabel("Term", { exact: true }).fill("x".repeat(201));
  await page.getByLabel("Description", { exact: true }).fill("one");
  await page.getByRole("button", { name: "Add card", exact: true }).click();
  await expect(page.getByText("Term can be at most 200 characters.", { exact: true })).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(0);

  // Check creation order.
  for (const [term, description] of [["uno", "one"], ["dos", "two"], ["tres", "three"]]) {
    await addCard(page, term, description);
  }
  await expect(page.locator("article > .font-semibold")).toHaveText(["uno", "dos", "tres"]);
  await expect(page.getByText("3 cards", { exact: true })).toBeVisible();

  // Hide without reducing the count.
  const middle = page.getByRole("article").filter({ hasText: "dos" });
  await middle.getByRole("button", { name: "Hide", exact: true }).click();
  await expect(page.getByRole("article")).toHaveCount(2);
  await expect(page.getByText("3 cards", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Show hidden", exact: true }).click();
  await expect(middle.getByText("Hidden", { exact: true })).toBeVisible();
  await expect(middle).toHaveClass(/bg-muted\/50/);

  // Edit without unhiding.
  await middle.getByRole("link", { name: "Edit card", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Edit card", exact: true })).toBeVisible();
  await page.getByLabel("Description", { exact: true }).fill("two (edited)");
  await page.getByRole("button", { name: "Save card", exact: true }).click();
  await expect(page).toHaveURL(setPath);
  await expect(page.getByRole("article")).toHaveCount(2);
  await page.getByRole("link", { name: "Show hidden", exact: true }).click();
  await expect(page.locator("article > .font-semibold")).toHaveText(["uno", "dos", "tres"]);
  await expect(middle).toContainText("two (edited)");
  await expect(middle.getByText("Hidden", { exact: true })).toBeVisible();

  // Restore default visibility.
  await middle.getByRole("button", { name: "Unhide", exact: true }).click();
  await expect(middle.getByText("Hidden", { exact: true })).toHaveCount(0);
  await expect(middle).not.toHaveClass(/bg-muted\/50/);
  await page.getByRole("link", { name: "Hide hidden", exact: true }).click();
  await expect(page.getByRole("article")).toHaveCount(3);

  // Cancel, then confirm card deletion.
  const last = page.getByRole("article").filter({ hasText: "tres" });
  await last.getByRole("button", { name: "Delete card", exact: true }).click();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(last).toBeVisible();
  await last.getByRole("button", { name: "Delete card", exact: true }).click();
  await page.getByRole("button", { name: "Delete permanently", exact: true }).click();
  await expect(last).toHaveCount(0);
  await expect(page.getByText("2 cards", { exact: true })).toBeVisible();

  // Delete the set and verify the cascade.
  const editUrl = await middle.getByRole("link", { name: "Edit card", exact: true }).getAttribute("href");
  expect(editUrl).toBeTruthy();
  await page.getByRole("button", { name: "Delete set", exact: true }).click();
  await expect(page.getByRole("alertdialog")).toContainText("2 cards");
  await page.getByRole("button", { name: "Delete permanently", exact: true }).click();
  await expect(page).toHaveURL("/en/sets");
  await page.goto(editUrl ?? "");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});

test("Markdown formats text while HTML, images and unsafe link targets stay inert", async ({ page, context }): Promise<void> => {
  await signIn(context, ALLOWED);
  await createSet(page, "Markdown");

  // Check bold and list markers.
  await addCard(page, "3. **ser**", "**verb**\n\n- first\n- second");
  const formatted = page.getByRole("article").first();
  await expect(formatted.locator("strong")).toHaveText(["ser", "verb"]);
  const ordered = formatted.locator("ol");
  const unordered = formatted.locator("ul");
  await expect(ordered).toHaveAttribute("start", "3");
  await expect(ordered.getByRole("listitem")).toHaveText("ser");
  await expect(ordered).toHaveCSS("list-style-type", "decimal");
  await expect(ordered).toHaveCSS("list-style-position", "inside");
  await expect(unordered.getByRole("listitem")).toHaveText(["first", "second"]);
  await expect(unordered).toHaveCSS("list-style-type", "disc");
  await expect(unordered).toHaveCSS("list-style-position", "inside");

  // Check that unsafe content stays inert.
  const imageRequests: string[] = [];
  page.on("request", (request): void => {
    if (request.url().startsWith("https://example.com/")) { imageRequests.push(request.url()); }
  });
  const rawHtml = "<script>alert(1)</script><b>x</b>";
  await addCard(page, rawHtml, "![x](https://example.com/x.png)\n\n[click](javascript:alert(1))");
  const unsafe = page.getByRole("article").last();
  await expect(unsafe).toContainText(rawHtml);
  await expect(unsafe.locator("script, b, img")).toHaveCount(0);
  const link = unsafe.locator("a").filter({ hasText: "click" });
  await expect(link).toHaveCount(1);
  await expect(link).not.toHaveAttribute("href");
  expect(imageRequests).toEqual([]);

  // Check wrapping at mobile width.
  await page.setViewportSize({ width: 320, height: 800 });
  const longWord = "x".repeat(200);
  await addCard(page, longWord, longWord.repeat(10));
  const longCard = page.getByRole("article").filter({ hasText: longWord });
  await expect.poll((): Promise<boolean> => longCard.evaluate(
    (element): boolean => element.scrollWidth === element.clientWidth
      && element.getBoundingClientRect().right <= window.innerWidth,
  )).toBe(true);
});

test("foreign and wrong-set cards cannot be opened, added, edited, hidden or deleted", async ({ page, context, browser }): Promise<void> => {
  // Seed the owner's card.
  await signIn(context, ALLOWED);
  const foreignPath = await createSet(page, "Private cards");
  await addCard(page, "secret", "private description");
  const foreignEditUrl = await page.getByRole("link", { name: "Edit card", exact: true }).getAttribute("href");
  expect(foreignEditUrl).toBeTruthy();
  const foreignSetId = foreignPath.split("/").at(-1) ?? "";
  const foreignCardId = foreignEditUrl?.split("/").at(-1) ?? "";
  const otherContext = await browser.newContext();
  try {
    // Check access as another user.
    await signIn(otherContext, "e2e-cards-other@example.com");
    const other = await otherContext.newPage();
    const ownPath = await createSet(other, "Own cards");
    await addCard(other, "own", "own description");
    const ownEditUrl = await other.getByRole("link", { name: "Edit card", exact: true }).getAttribute("href");
    expect(ownEditUrl).toBeTruthy();
    for (const url of [foreignEditUrl ?? "", `${ownPath}/cards/${foreignCardId}`]) {
      await other.goto(url);
      await expect(other.getByRole("heading", { name: "Page not found" })).toBeVisible();
    }
    // Reject adding to the foreign set.
    await other.goto(ownPath);
    const addForm = other.locator('form:has(input[name="term"])');
    await setFormIds(addForm, { setId: foreignSetId });
    await other.getByLabel("Term", { exact: true }).fill("hacked");
    await other.getByLabel("Description", { exact: true }).fill("hacked");
    await other.getByRole("button", { name: "Add card", exact: true }).click();
    await expect(other.getByRole("heading", { name: "Page not found" })).toBeVisible();

    // Reject foreign visibility changes.
    for (const hidden of ["1", "0"]) {
      await other.goto(ownPath);
      const form = other.locator('form:has(input[name="hidden"])');
      await setFormIds(form, { setId: foreignSetId, cardId: foreignCardId, hidden });
      await form.getByRole("button").click();
      await expect(other.getByRole("heading", { name: "Page not found" })).toBeVisible();
    }
    // Reject foreign edits and deletion.
    await other.goto(ownEditUrl ?? "");
    await setFormIds(other.locator('form:has(input[name="term"])'), { setId: foreignSetId, cardId: foreignCardId });
    await other.getByLabel("Term", { exact: true }).fill("hacked");
    await other.getByRole("button", { name: "Save card", exact: true }).click();
    await expect(other.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await other.goto(ownPath);
    await other.getByRole("button", { name: "Delete card", exact: true }).click();
    await setFormIds(other.getByRole("alertdialog").locator("form"), { setId: foreignSetId, cardId: foreignCardId });
    await other.getByRole("button", { name: "Delete permanently", exact: true }).click();
    await expect(other.getByRole("heading", { name: "Page not found" })).toBeVisible();

    // Confirm the owner's card is intact.
    await page.reload();
    await expect(page.getByRole("article")).toHaveCount(1);
    await expect(page.getByRole("article")).toContainText("private description");
    await expect(page.getByRole("article")).toContainText("secret");
    await expect(page.getByRole("article").getByText("Hidden", { exact: true })).toHaveCount(0);
  } finally {
    await otherContext.close();
  }
});
