import "server-only";

import { headers } from "next/headers";
import { cache } from "react";
import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { getEnv } from "@/env";
import { isAllowed } from "./allowlist";
import { getAuth } from "./server";

/**
 * Returns the signed-in user, or null when there is no valid session or the user's email
 * has since been removed from the allowlist (re-checked on every request). Cached per render,
 * so the header and the page share one session lookup.
 */
export const getSessionUser = cache(async () => {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) {
    return null;
  }
  const { email, emailVerified } = session.user;
  return isAllowed(email, emailVerified, getEnv().ALLOWED_EMAILS)
    ? session.user
    : null;
});

/** Requires a still-allowlisted session for pages and every mutation entry point. */
export async function requireSessionUser(): Promise<NonNullable<Awaited<ReturnType<typeof getSessionUser>>>> {
  const user = await getSessionUser();
  if (!user) {
    return redirect({ href: "/", locale: await getLocale() });
  }
  return user;
}
