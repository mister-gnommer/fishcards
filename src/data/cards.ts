import "server-only";

import { and, asc, eq, inArray, sql, type SQLWrapper } from "drizzle-orm";
import { getDb } from "@/db";
import { card, cardSet } from "@/db/schema";

type Card = typeof card.$inferSelect;

const ownedSets = (userId: string): SQLWrapper => getDb().select({ id: cardSet.id })
  .from(cardSet).where(eq(cardSet.userId, userId));

/** Uses creation time and id so ties never reorder on a later render. */
export function listCards(userId: string, setId: string, includeHidden = false): Promise<Card[]> {
  return getDb().select().from(card).where(and(
    inArray(card.setId, ownedSets(userId)), eq(card.setId, setId),
    includeHidden ? undefined : eq(card.hidden, false),
  )).orderBy(asc(card.createdAt), asc(card.id)).all();
}

/** Requires both ownership and membership of the requested set. */
export function getCard(userId: string, setId: string, cardId: string): Promise<Card | undefined> {
  return getDb().select().from(card).where(and(
    inArray(card.setId, ownedSets(userId)), eq(card.setId, setId), eq(card.id, cardId),
  )).get();
}

/** Atomically inserts only if the set still exists and belongs to this user. */
export async function addCard(userId: string, setId: string, values: { term: string; description: string }): Promise<boolean> {
  const result = await getDb().insert(card).select(getDb().select({
    id: sql<string>`${crypto.randomUUID()}`.as("id"),
    setId: cardSet.id,
    term: sql<string>`${values.term}`.as("term"),
    description: sql<string>`${values.description}`.as("description"),
    hidden: sql<boolean>`false`.as("hidden"),
    createdAt: sql<Date>`(cast(unixepoch('subsecond') * 1000 as integer))`.as("created_at"),
    updatedAt: sql<Date>`(cast(unixepoch('subsecond') * 1000 as integer))`.as("updated_at"),
  }).from(cardSet).where(and(eq(cardSet.userId, userId), eq(cardSet.id, setId)))).run();
  return result.meta.changes > 0;
}

/** Leaves creation time, set membership and hidden state untouched. False means not found. */
export async function editCard(userId: string, setId: string, cardId: string, values: { term: string; description: string }): Promise<boolean> {
  const result = await getDb().update(card).set(values).where(and(
    inArray(card.setId, ownedSets(userId)), eq(card.setId, setId), eq(card.id, cardId),
  )).run();
  return result.meta.changes > 0;
}

/** Hides or unhides an owned card. False means not found. */
export async function setCardHidden(userId: string, setId: string, cardId: string, hidden: boolean): Promise<boolean> {
  const result = await getDb().update(card).set({ hidden }).where(and(
    inArray(card.setId, ownedSets(userId)), eq(card.setId, setId), eq(card.id, cardId),
  )).run();
  return result.meta.changes > 0;
}

/** Removes an owned card. False means not found. */
export async function deleteCard(userId: string, setId: string, cardId: string): Promise<boolean> {
  const result = await getDb().delete(card).where(and(
    inArray(card.setId, ownedSets(userId)), eq(card.setId, setId), eq(card.id, cardId),
  )).run();
  return result.meta.changes > 0;
}
