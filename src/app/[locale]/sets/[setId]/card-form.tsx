"use client";

import { useActionState, useId, type ReactElement } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { CardFormState } from "../form-state";

/** Returns server field errors without losing either submitted field. */
export function CardForm({ action, setId, card }: {
  action: (previous: CardFormState, data: FormData) => Promise<CardFormState>;
  setId: string;
  card?: { id: string; term: string; description: string };
}): ReactElement {
  const [state, formAction, pending] = useActionState(action, {
    values: { term: card?.term ?? "", description: card?.description ?? "" }, errors: {},
  });
  const id = useId();
  const t = useTranslations("Cards");
  const validation = useTranslations("Validation");
  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="setId" value={setId} />
      {card && <input type="hidden" name="cardId" value={card.id} />}
      <Label htmlFor={`${id}-term`}>{t("term")}</Label>
      <Input id={`${id}-term`} name="term" required defaultValue={state.values.term}
        aria-invalid={!!state.errors.term} aria-describedby={state.errors.term ? `${id}-term-error` : undefined} />
      {state.errors.term && <p id={`${id}-term-error`} role="alert">{validation(`term.${state.errors.term}`)}</p>}
      <Label htmlFor={`${id}-description`}>{t("description")}</Label>
      <Textarea id={`${id}-description`} name="description" required defaultValue={state.values.description}
        aria-invalid={!!state.errors.description} aria-describedby={state.errors.description ? `${id}-description-error` : undefined} />
      {state.errors.description && <p id={`${id}-description-error`} role="alert">{validation(`description.${state.errors.description}`)}</p>}
      <Button type="submit" disabled={pending}>{t(card ? "save" : "add")}</Button>
    </form>
  );
}
