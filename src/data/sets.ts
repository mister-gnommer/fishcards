import { and, asc, count, eq, getTableColumns } from "drizzle-orm";
import { getDb } from "@/db";
import { card, cardSet } from "@/db/schema";

/** Includes hidden cards in each owned set's count. */
export function listSets(userId: string) {
  return getDb().select({ ...getTableColumns(cardSet), cardCount: count(card.id) })
    .from(cardSet).leftJoin(card, eq(card.setId, cardSet.id))
    .where(eq(cardSet.userId, userId)).groupBy(cardSet.id)
    .orderBy(asc(cardSet.createdAt), asc(cardSet.id));
}

/** Returns nothing for either a missing set or someone else's set. */
export function getSet(userId: string, setId: string) {
  return getDb().select({ ...getTableColumns(cardSet), cardCount: count(card.id) })
    .from(cardSet).leftJoin(card, eq(card.setId, cardSet.id))
    .where(and(eq(cardSet.userId, userId), eq(cardSet.id, setId)))
    .groupBy(cardSet.id).get();
}

export function createSet(userId: string, name: string) {
  return getDb().insert(cardSet).values({ userId, name }).returning().get();
}

/** False means not found, including a foreign id. */
export async function renameSet(userId: string, setId: string, name: string) {
  const result = await getDb().update(cardSet).set({ name })
    .where(and(eq(cardSet.userId, userId), eq(cardSet.id, setId))).run();
  return result.meta.changes > 0;
}

/** Deletes the owned set and its cards by database cascade. False means not found. */
export async function deleteSet(userId: string, setId: string) {
  const result = await getDb().delete(cardSet)
    .where(and(eq(cardSet.userId, userId), eq(cardSet.id, setId))).run();
  return result.meta.changes > 0;
}
