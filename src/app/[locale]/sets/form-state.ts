import type { FieldError } from "@/data/validation";

export type SetFormState = {
  name: string;
  error?: FieldError;
};

export type CardFormState = {
  values: { term: string; description: string };
  errors: { term?: FieldError; description?: FieldError };
};
