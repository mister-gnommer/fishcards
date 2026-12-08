import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { requireSessionUser } from "@/auth/session";
import { DeleteDialog } from "@/components/delete-dialog";
import { CardMarkdown } from "@/components/card-markdown";
import { Button } from "@/components/ui/button";
import { listCards } from "@/data/cards";
import { getSet } from "@/data/sets";
import { Link } from "@/i18n/navigation";
import { SetForm } from "../set-form";
import { deleteSetAction, renameSetAction } from "./actions";
import { addCardAction, deleteCardAction, hideCardAction } from "./card-actions";
import { CardForm } from "./card-form";

/** Missing and foreign sets share the same localized not-found response. */
export default async function SetPage({ params, searchParams }: PageProps<"/[locale]/sets/[setId]">) {
  const user = await requireSessionUser();
  const { setId } = await params;
  const set = await getSet(user.id, setId);
  if (!set) {
    notFound();
  }
  const t = await getTranslations("SetsPage");
  const c = await getTranslations("Cards");
  const showHidden = (await searchParams).hidden === "1";
  const cards = await listCards(user.id, setId, showHidden);
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-6">
      <Link href="/sets" className="underline">{t("title")}</Link>
      <h1 className="break-words text-2xl font-semibold">{set.name}</h1>
      <p>{t("cardCount", { count: set.cardCount })}</p>
      <SetForm action={renameSetAction} name={set.name} setId={set.id} />
      <DeleteDialog action={deleteSetAction} setId={set.id} cardCount={set.cardCount} />
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">{c("add")}</h2>
        <CardForm action={addCardAction} setId={set.id} />
      </section>
      <Link href={`/sets/${setId}${showHidden ? "" : "?hidden=1"}`} className="underline">
        {c(showHidden ? "hideHidden" : "showHidden")}
      </Link>
      {cards.length === 0 && <p>{c(set.cardCount === 0 ? "empty" : "allHidden")}</p>}
      <div className="flex flex-col gap-4">
        {cards.map((card) => (
          <article key={card.id} className={`min-w-0 rounded-lg border p-4 [&_ul]:list-inside [&_ul]:list-disc [&_ol]:list-inside [&_ol]:list-decimal ${card.hidden ? "border-dashed bg-muted/50" : ""}`}>
            {card.hidden && <span className="rounded bg-muted px-2 py-1 text-sm">{c("hidden")}</span>}
            <div className={`break-words font-semibold ${card.hidden ? "text-muted-foreground" : ""}`}><CardMarkdown>{card.term}</CardMarkdown></div>
            <div className={`mt-2 line-clamp-4 break-words ${card.hidden ? "text-muted-foreground" : ""}`}>
              <CardMarkdown>{card.description}</CardMarkdown>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Link href={`/sets/${setId}/cards/${card.id}`} className="underline">{c("edit")}</Link>
              <form action={hideCardAction}>
                <input type="hidden" name="setId" value={setId} />
                <input type="hidden" name="cardId" value={card.id} />
                <input type="hidden" name="hidden" value={card.hidden ? "0" : "1"} />
                <Button type="submit" variant="outline">{c(card.hidden ? "unhide" : "hide")}</Button>
              </form>
              <DeleteDialog action={deleteCardAction} setId={setId} cardId={card.id} />
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
