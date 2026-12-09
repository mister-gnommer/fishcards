"use client";

import { useActionState, useId, type ReactElement } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { SetFormState } from "./form-state";

/** Keeps submitted text and per-field errors when server validation fails. */
export function SetForm({ action, name = "", setId }: {
  action: (previous: SetFormState, data: FormData) => Promise<SetFormState>;
  name?: string;
  setId?: string;
}): ReactElement {
  const [state, formAction, pending] = useActionState(action, { name });
  const id = useId();
  const t = useTranslations("SetsPage");
  const validation = useTranslations("Validation");
  return (
    <form action={formAction} className="flex flex-col gap-3">
      {setId && <input type="hidden" name="setId" value={setId} />}
      <Label htmlFor={id}>{t("name")}</Label>
      <Input id={id} name="name" required defaultValue={state.name}
        aria-invalid={!!state.error} aria-describedby={state.error ? `${id}-error` : undefined} />
      {state.error && <p id={`${id}-error`} role="alert">{validation(`name.${state.error}`)}</p>}
      <Button type="submit" disabled={pending}>{t(setId ? "rename" : "create")}</Button>
    </form>
  );
}
