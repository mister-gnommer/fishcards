"use client";

import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { useFormStatus } from "react-dom";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader,
  AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

/** Prevents a second delete while the first request is pending. */
function ConfirmDelete(): ReactElement {
  const { pending } = useFormStatus();
  const t = useTranslations("DeleteDialog");
  return <AlertDialogAction type="submit" variant="destructive" disabled={pending}>{t("confirm")}</AlertDialogAction>;
}

/** Shares the accessible confirmation flow for set and card deletion. */
export function DeleteDialog({ action, setId, cardId, cardCount }: {
  action: (data: FormData) => Promise<void>;
  setId: string;
  cardId?: string;
  cardCount?: number;
}): ReactElement {
  const t = useTranslations("DeleteDialog");
  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="destructive" />}>
        {t(cardId ? "deleteCard" : "deleteSet")}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t(cardId ? "deleteCard" : "deleteSet")}</AlertDialogTitle>
          <AlertDialogDescription>
            {cardId ? t("cardWarning") : t("setWarning", { count: cardCount ?? 0 })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <form action={action}>
          <input type="hidden" name="setId" value={setId} />
          {cardId && <input type="hidden" name="cardId" value={cardId} />}
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <ConfirmDelete />
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
