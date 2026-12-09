import "server-only";

import type { ReactElement } from "react";
import { getTranslations } from "next-intl/server";
import { requireSessionUser } from "@/auth/session";
import { listSets } from "@/data/sets";
import { Link } from "@/i18n/navigation";
import { createSetAction } from "./actions";
import { SetForm } from "./set-form";

/** Lists only this user's sets, with hidden cards included in the counts. */
export default async function SetsPage(): Promise<ReactElement> {
  const user = await requireSessionUser();
  const sets = await listSets(user.id);
  const t = await getTranslations("SetsPage");

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-6">
      <h1 className="text-2xl font-semibold">{t("title")}</h1>
      {sets.length === 0 ? <p>{t("empty")}</p> : (
        <ul className="flex flex-col gap-3">
          {sets.map((set): ReactElement => (
            <li key={set.id} className="flex items-center justify-between gap-4">
              <Link href={`/sets/${set.id}`} className="min-w-0 break-words underline">{set.name}</Link>
              <span className="shrink-0">{t("cardCount", { count: set.cardCount })}</span>
            </li>
          ))}
        </ul>
      )}
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">{t("create")}</h2>
        <SetForm action={createSetAction} />
      </section>
    </main>
  );
}
