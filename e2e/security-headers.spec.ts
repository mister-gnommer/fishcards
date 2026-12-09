import { expect, test } from "@playwright/test";
import { signIn } from "./support/auth";
import { addCard, createSet } from "./support/content";

test("pages are served with the security headers", async ({ page }): Promise<void> => {
  const response = await page.goto("/en");
  const headers = response?.headers() ?? {};
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["strict-transport-security"]).toContain("max-age=");
});

test("each page delivers a fresh nonce to its scripts", async ({ page }): Promise<void> => {
  let previousNonce = "";
  for (let load = 0; load < 2; load++) {
    // Compare response nonces.
    const response = await page.goto("/en");
    const policy = response?.headers()["content-security-policy"] ?? "";
    const nonce = policy.match(/'nonce-([^']+)'/)?.[1];
    expect(nonce).toBeTruthy();
    expect(nonce).not.toBe(previousNonce);

    // Match the rendered scripts.
    const scripts = await page.locator("script").evaluateAll((elements): (string | undefined)[] =>
      elements.map((element): string | undefined => element.nonce),
    );
    expect(scripts.length).toBeGreaterThan(0);
    expect(scripts.every((value): boolean => value === nonce)).toBe(true);
    previousNonce = nonce ?? "";
  }
});

test("unknown dotted paths and redirects carry a nonce policy", async ({ page, request }): Promise<void> => {
  // Check a dotted 404.
  const response = await page.goto("/en/x.y");
  expect(response?.headers()["content-security-policy"]).toMatch(/'nonce-[^']+'/);
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();

  // Check the locale redirect.
  const redirect = await request.get("/", { maxRedirects: 0 });
  expect(redirect.status()).toBe(307);
  expect(redirect.headers()["content-security-policy"]).toMatch(/'nonce-[^']+'/);
});

test("API and framework HTML fallbacks carry CSP without redirecting auth requests", async ({ request }): Promise<void> => {
  // Check CSP on HTML fallbacks.
  for (const path of ["/apiary", "/api/no-such-route", "/trpc/no-such-route", "/_next/no-such-route", "/_vercel/no-such-route"]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(404);
    expect(response.headers()["content-type"], path).toContain("text/html");
    expect(response.headers()["content-security-policy"], path).toMatch(/'nonce-[^']+'/);
  }

  // Check the auth API directly.
  const session = await request.get("/api/auth/get-session", { maxRedirects: 0 });
  expect(session.status()).toBe(200);
  expect(await session.json()).toBeNull();
});

test("the landing page has no CSP violations and blocks scripts without a nonce", async ({ page }): Promise<void> => {
  // Record browser violations.
  const violations: string[] = [];
  await page.exposeFunction("recordViolation", (directive: string): number => violations.push(directive));
  await page.addInitScript((): void => {
    document.addEventListener("securitypolicyviolation", (event): void => {
      Reflect.get(window, "recordViolation")(event.violatedDirective);
    });
  });

  // Establish a clean baseline.
  const response = await page.goto("/en");
  await page.waitForLoadState("networkidle");
  expect(violations).toEqual([]);
  expect(response?.headers()["content-security-policy"]).not.toContain("'unsafe-eval'");
  // Inject into delivered HTML: DevTools evaluation can bypass the page's CSP.
  await page.route("**/en", async (route): Promise<void> => {
    const response = await route.fetch();
    const body = (await response.text()).replace(
      "</head>",
      "<script>window.injectedScriptRan = true</script></head>",
    );
    await route.fulfill({ response, body });
  });

  // Confirm the script is blocked.
  await page.reload();
  await expect.poll((): string[] => violations).toContain("script-src-elem");
  expect(await page.evaluate((): unknown => Reflect.get(window, "injectedScriptRan"))).toBeUndefined();
});

test("sign in, create a set, add a card and sign out without CSP violations", async ({ page, context }): Promise<void> => {
  // Record CSP violations and errors.
  const violations: string[] = [];
  const consoleErrors: string[] = [];
  await page.exposeFunction("recordViolation", (directive: string): number => violations.push(directive));
  await page.addInitScript((): void => {
    document.addEventListener("securitypolicyviolation", (event): void => {
      Reflect.get(window, "recordViolation")(event.violatedDirective);
    });
  });
  page.on("console", (message): void => {
    if (message.type() === "error" && /content security policy|CSP|refused to.*script/i.test(message.text())) {
      consoleErrors.push(message.text());
    }
  });

  // Complete the signed-in flow.
  await page.goto("/en");
  await signIn(context, "e2e-csp@example.com");
  await createSet(page, "CSP flow");
  await addCard(page, "**safe**", "A card under the nonce policy.");
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page).toHaveURL("/en");
  await page.waitForLoadState("networkidle");

  // Check for policy violations.
  expect(violations).toEqual([]);
  expect(consoleErrors).toEqual([]);
});
