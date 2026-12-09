import { expect, it, vi } from "vitest";
import { cardUrl } from "./card-markdown";

// Next resolves this marker internally. Vitest runs outside Next.
vi.mock("server-only", (): object => ({}));

it("allows only web, mail and same-site relative links", (): void => {
  for (const url of ["https://example.com", "http://example.com", "mailto:a@example.com", "/en/sets", "../sets", "#term", "?hidden=1"]) {
    expect(cardUrl(url)).toBe(url);
  }
  for (const url of ["javascript:alert(1)", "java\tscript:alert(1)", "data:text/html,x", "irc://example.com", "//example.com", "\\\\example.com", "https://["]) {
    expect(cardUrl(url)).toBeUndefined();
  }
});
