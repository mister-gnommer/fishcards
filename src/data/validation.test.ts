import { describe, expect, it } from "vitest";
import { parseCard, parseSetName } from "./validation";

describe("set names", (): void => {
  it("requires text and trims surrounding whitespace", (): void => {
    for (const value of [null, undefined, "", "   ", new Blob()]) {
      expect(parseSetName(value).error).toBe("required");
    }
    expect(parseSetName("  Polski  ")).toEqual({ value: "Polski", error: undefined });
  });

  it.each(["a", "ł", "🐟"])("counts %s as one code point at the limit", (character): void => {
    expect(parseSetName(` ${character.repeat(100)} `).error).toBeUndefined();
    expect(parseSetName(character.repeat(101)).error).toBe("tooLong");
  });
});

describe("card fields", (): void => {
  it("requires both fields and trims valid values", (): void => {
    expect(parseCard("  ", null).errors).toEqual({ term: "required", description: "required" });
    expect(parseCard(" gato ", " cat ").values).toEqual({ term: "gato", description: "cat" });
  });

  it.each(["a", "ą", "🐟"])("counts %s at both field limits", (character): void => {
    expect(parseCard(character.repeat(200), character.repeat(2_000)).errors)
      .toEqual({ term: undefined, description: undefined });
    expect(parseCard(character.repeat(201), character.repeat(2_001)).errors)
      .toEqual({ term: "tooLong", description: "tooLong" });
  });
});
