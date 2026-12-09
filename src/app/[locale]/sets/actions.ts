"use server";

import "server-only";

import { refresh } from "next/cache";
import { requireSessionUser } from "@/auth/session";
import { createSet } from "@/data/sets";
import { parseSetName } from "@/data/validation";
import type { SetFormState } from "./form-state";

/** Validates on the server so direct form submissions obey the same limits. */
export async function createSetAction(_previous: SetFormState, data: FormData): Promise<SetFormState> {
  const user = await requireSessionUser();
  const rawName = data.get("name");
  const parsed = parseSetName(rawName);
  if (parsed.error) {
    return { name: typeof rawName === "string" ? rawName : "", error: parsed.error };
  }
  await createSet(user.id, parsed.value);
  refresh();
  return { name: "" };
}
