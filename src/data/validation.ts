export type FieldError = "required" | "tooLong";

type ParsedField = { value: string; error: FieldError | undefined };

/** Rejects non-text form entries before checking the trimmed code-point length. */
function parseField(raw: unknown, limit: number): ParsedField {
  const value = typeof raw === "string" ? raw.trim() : "";
  const error: FieldError | undefined = !value ? "required"
    : [...value].length > limit ? "tooLong" : undefined;
  return { value, error };
}

export function parseSetName(raw: unknown): ParsedField {
  return parseField(raw, 100);
}

/** Returns clean card fields together with localized-error keys for invalid fields. */
export function parseCard(rawTerm: unknown, rawDescription: unknown): {
  values: { term: string; description: string };
  errors: { term: FieldError | undefined; description: FieldError | undefined };
} {
  const term = parseField(rawTerm, 200);
  const description = parseField(rawDescription, 2_000);
  return {
    values: { term: term.value, description: description.value },
    errors: { term: term.error, description: description.error },
  };
}
