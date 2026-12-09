"use server";

import "server-only";

import { refresh } from "next/cache";
import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";
import { requireSessionUser } from "@/auth/session";
import { deleteSet, renameSet } from "@/data/sets";
import { parseSetName } from "@/data/validation";
import { redirect } from "@/i18n/navigation";
import type { SetFormState } from "../form-state";

/** Every id is untrusted; the data layer checks the authenticated owner. */
export async function renameSetAction(_previous: SetFormState, data: FormData): Promise<SetFormState> {
  const user = await requireSessionUser();
  const setId = data.get("setId");
  if (typeof setId !== "string") {
    notFound();
  }
  const rawName = data.get("name");
  const parsed = parseSetName(rawName);
  if (parsed.error) {
    return { name: typeof rawName === "string" ? rawName : "", error: parsed.error };
  }
  if (!(await renameSet(user.id, setId, parsed.value))) {
    notFound();
  }
  refresh();
  return { name: parsed.value };
}

/** Cascades card removal in the same database statement. */
export async function deleteSetAction(data: FormData): Promise<void> {
  const user = await requireSessionUser();
  const setId = data.get("setId");
  if (typeof setId !== "string" || !(await deleteSet(user.id, setId))) {
    notFound();
  }
  // Back must not restore the deleted set from the client router cache.
  refresh();
  redirect({ href: "/sets", locale: await getLocale() });
}
