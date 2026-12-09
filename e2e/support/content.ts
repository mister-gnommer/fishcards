import { expect, type Locator, type Page } from "@playwright/test";

/** Creates through the real form and opens the new set. */
export async function createSet(page: Page, name: string): Promise<string> {
  await page.goto("/en/sets");
  await page.getByLabel("Set name").fill(name);
  await page.getByRole("button", { name: "Create set", exact: true }).click();
  await page.getByRole("link", { name: name.trim(), exact: true }).click();
  await expect(page.getByRole("heading", { name: name.trim(), exact: true })).toBeVisible();
  // After seeding: this user has the named card_set row, initially with no cards.
  return new URL(page.url()).pathname;
}

/** Adds a card through the real form and waits for the refreshed list. */
export async function addCard(page: Page, term: string, description: string): Promise<void> {
  const before = await page.getByRole("article").count();
  await page.getByLabel("Term", { exact: true }).fill(term);
  await page.getByLabel("Description", { exact: true }).fill(description);
  await page.getByRole("button", { name: "Add card", exact: true }).click();
  await expect(page.getByRole("article")).toHaveCount(before + 1);
  // After seeding: this set has one additional visible card with the supplied term and description.
}

/** Simulates a caller posting foreign ids through an otherwise legitimate form. */
export async function setFormIds(form: Locator, ids: Record<string, string>): Promise<void> {
  await form.evaluate((form, values): void => {
    // Apply at submission so hydration cannot restore the original hidden inputs.
    form.addEventListener("submit", (): void => {
      for (const element of form.querySelectorAll('input[type="hidden"]')) {
        if (element instanceof HTMLInputElement && values[element.name] !== undefined) {
          element.value = values[element.name];
        }
      }
    }, { once: true });
  }, ids);
}
