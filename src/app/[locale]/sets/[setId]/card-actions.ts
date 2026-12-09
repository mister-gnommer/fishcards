"use server";

import "server-only";

import { refresh, revalidatePath } from "next/cache";
import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";
import { requireSessionUser } from "@/auth/session";
import { addCard, deleteCard, editCard, setCardHidden } from "@/data/cards";
import { parseCard } from "@/data/validation";
import { redirect } from "@/i18n/navigation";
import type { CardFormState } from "../form-state";

/** Only text entries can name rows; ownership is checked by every data query. */
function formId(data: FormData, name: "setId" | "cardId"): string {
  const value = data.get(name);
  if (typeof value !== "string") {
    notFound();
  }
  return value;
}

/** Retains the original submitted text alongside validation error keys. */
function cardFields(data: FormData): {
  parsed: ReturnType<typeof parseCard>;
  values: CardFormState["values"];
} {
  const term = data.get("term");
  const description = data.get("description");
  return {
    parsed: parseCard(term, description),
    values: {
      term: typeof term === "string" ? term : "",
      description: typeof description === "string" ? description : "",
    },
  };
}

/** Inserts only into a set owned by the authenticated user. */
export async function addCardAction(_previous: CardFormState, data: FormData): Promise<CardFormState> {
  const user = await requireSessionUser();
  const setId = formId(data, "setId");
  const { parsed, values } = cardFields(data);
  if (parsed.errors.term || parsed.errors.description) {
    return { values, errors: parsed.errors };
  }
  if (!(await addCard(user.id, setId, parsed.values))) {
    notFound();
  }
  refresh();
  return { values: { term: "", description: "" }, errors: {} };
}

/** Saving changes only the content, leaving order and hidden state intact. */
export async function editCardAction(_previous: CardFormState, data: FormData): Promise<CardFormState> {
  const user = await requireSessionUser();
  const setId = formId(data, "setId");
  const cardId = formId(data, "cardId");
  const { parsed, values } = cardFields(data);
  if (parsed.errors.term || parsed.errors.description) {
    return { values, errors: parsed.errors };
  }
  if (!(await editCard(user.id, setId, cardId, parsed.values))) {
    notFound();
  }
  const locale = await getLocale();
  // The hidden-card view may already be in the client router's cache.
  revalidatePath(`/${locale}/sets/${setId}`);
  return redirect({ href: `/sets/${setId}`, locale });
}

/** Treats a foreign card exactly like a missing card. */
export async function hideCardAction(data: FormData): Promise<void> {
  const user = await requireSessionUser();
  const setId = formId(data, "setId");
  const cardId = formId(data, "cardId");
  const hidden = data.get("hidden");
  if ((hidden !== "1" && hidden !== "0") || !(await setCardHidden(user.id, setId, cardId, hidden === "1"))) {
    notFound();
  }
  refresh();
}

/** Removes only a card owned by the authenticated user and in the supplied set. */
export async function deleteCardAction(data: FormData): Promise<void> {
  const user = await requireSessionUser();
  if (!(await deleteCard(user.id, formId(data, "setId"), formId(data, "cardId")))) {
    notFound();
  }
  refresh();
}
