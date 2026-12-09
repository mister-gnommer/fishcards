import "server-only";

import type { ReactElement } from "react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { requireSessionUser } from "@/auth/session";
import { getCard } from "@/data/cards";
import { Link } from "@/i18n/navigation";
import { editCardAction } from "../../card-actions";
import { CardForm } from "../../card-form";

/** Resolves a card only inside its owner's requested set. */
export default async function EditCardPage({ params }: PageProps<"/[locale]/sets/[setId]/cards/[cardId]">): Promise<ReactElement> {
  const user = await requireSessionUser();
  const { setId, cardId } = await params;
  const card = await getCard(user.id, setId, cardId);
  if (!card) {
    notFound();
  }
  const t = await getTranslations("Cards");
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-6">
      <Link href={`/sets/${setId}`} className="underline">{t("back")}</Link>
      <h1 className="text-2xl font-semibold">{t("edit")}</h1>
      <CardForm action={editCardAction} setId={setId} card={card} />
    </main>
  );
}
