import { expect, test } from "@playwright/test";
import { deleteUserContent, signIn } from "./support/auth";
import { addCard, createSet, setFormIds } from "./support/content";

const ALLOWED = "e2e-sets@example.com";

test("sets start empty, validate names, trim and list oldest first with counts including hidden cards", async ({ page, context }) => {
  await signIn(context, ALLOWED);
  await page.goto("/en/sets");
  await expect(page.getByText("You don't have any sets yet.")).toBeVisible();
  for (const [name, error] of [["   ", "Set name is required."], ["x".repeat(101), "Set name can be at most 100 characters."]]) {
    await page.getByLabel("Set name").fill(name);
    await page.getByRole("button", { name: "Create set", exact: true }).click();
    await expect(page.getByRole("alert").filter({ hasText: error })).toBeVisible();
    await expect(page.getByLabel("Set name")).toHaveValue(name);
  }
  await page.getByLabel("Set name").fill("  Spanish  ");
  await page.getByRole("button", { name: "Create set", exact: true }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
  await expect(page.getByLabel("Set name")).toHaveValue("");
  await expect(page.getByRole("link", { name: "Spanish", exact: true })).toBeVisible();
  await createSet(page, "Chemistry");
  await page.goto("/en/sets");
  await expect(page.locator("main li")).toHaveText(["Spanish0 cards", "Chemistry0 cards"]);

  await page.getByRole("link", { name: "Spanish", exact: true }).click();
  for (const [term, description] of [["uno", "one"], ["dos", "two"], ["tres", "three"]]) {
    await addCard(page, term, description);
  }
  await page.getByRole("article").filter({ hasText: "dos" })
    .getByRole("button", { name: "Hide", exact: true }).click();
  await expect(page.getByRole("article")).toHaveCount(2);
  // After seeding: this user's card_set has Spanish and Chemistry; card has 3 Spanish rows (1 hidden).
  await page.goto("/en/sets");
  await expect(page.locator("main li")).toHaveText(["Spanish3 cards", "Chemistry0 cards"]);
});

test("rename, cancel deletion and confirm deletion including hidden cards", async ({ page, context }) => {
  await signIn(context, ALLOWED);
  await createSet(page, "Spansh");
  await addCard(page, "gato", "cat");
  const editUrl = await page.getByRole("link", { name: "Edit card", exact: true }).getAttribute("href");
  expect(editUrl).toBeTruthy();
  await page.getByRole("button", { name: "Hide", exact: true }).click();
  await expect(page.getByRole("article")).toHaveCount(0);
  await expect(page.getByText("All cards are hidden.", { exact: true })).toBeVisible();
  await page.getByLabel("Set name").fill(" Spanish ");
  await page.getByRole("button", { name: "Rename set", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Spanish", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Delete set", exact: true }).click();
  await expect(page.getByRole("alertdialog")).toContainText("1 card");
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Spanish", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Delete set", exact: true }).click();
  await page.getByRole("button", { name: "Delete permanently", exact: true }).click();
  await expect(page).toHaveURL("/en/sets");
  await expect(page.getByRole("link", { name: "Spanish", exact: true })).toHaveCount(0);
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await page.goto(editUrl ?? "");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});

test("foreign sets are absent from lists, URLs and forged rename/delete requests", async ({ page, context, browser }) => {
  await signIn(context, ALLOWED);
  const foreignPath = await createSet(page, "Private Spanish");
  const foreignId = foreignPath.split("/").at(-1) ?? "";
  const otherContext = await browser.newContext();
  try {
    await signIn(otherContext, "e2e-sets-other@example.com");
    const other = await otherContext.newPage();
    await other.goto("/en/sets");
    await expect(other.getByRole("link", { name: "Private Spanish", exact: true })).toHaveCount(0);
    const ownPath = await createSet(other, "Own chemistry");
    await other.goto(foreignPath);
    await expect(other.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await other.goto(ownPath);
    await setFormIds(other.locator('form:has(input[name="name"])'), { setId: foreignId });
    await other.getByLabel("Set name").fill("Hacked");
    await other.getByRole("button", { name: "Rename set", exact: true }).click();
    await expect(other.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await other.goto(ownPath);
    await other.getByRole("button", { name: "Delete set", exact: true }).click();
    await setFormIds(other.getByRole("alertdialog").locator("form"), { setId: foreignId });
    await other.getByRole("button", { name: "Delete permanently", exact: true }).click();
    await expect(other.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("heading", { name: "Private Spanish", exact: true })).toBeVisible();
    await page.goto("/en/sets");
    await expect(page.getByRole("link", { name: "Own chemistry", exact: true })).toHaveCount(0);
  } finally {
    await otherContext.close();
  }
});

test("deleting an account cascades to its sets and cards", async ({ page, context }) => {
  const user = await signIn(context, ALLOWED);
  await createSet(page, "Removed account");
  await addCard(page, "gato", "cat");
  const result = await deleteUserContent(user.id);
  expect(result).toEqual({ setCount: 1, cardCount: 1, remainingSets: [], remainingCards: [] });
});
