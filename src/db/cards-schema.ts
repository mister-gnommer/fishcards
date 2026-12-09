import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, type IndexBuilder, type SQLiteColumn } from "drizzle-orm/sqlite-core";
import { user } from "./auth-schema";

// SQLite lacks a datetime storage class. Store Unix milliseconds to match Better Auth.
export const cardSet = sqliteTable("card_set", {
  id: text("id").primaryKey().$defaultFn((): string => crypto.randomUUID()),
  userId: text("user_id").notNull().references((): SQLiteColumn => user.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull().default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull().default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
    .$onUpdate((): Date => new Date()),
}, (table): IndexBuilder[] => [index("card_set_user_created_idx").on(table.userId, table.createdAt)]);

export const card = sqliteTable("card", {
  id: text("id").primaryKey().$defaultFn((): string => crypto.randomUUID()),
  setId: text("set_id").notNull().references((): SQLiteColumn => cardSet.id, { onDelete: "cascade" }),
  term: text("term").notNull(),
  description: text("description").notNull(),
  hidden: integer("hidden", { mode: "boolean" }).notNull().default(false),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull().default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull().default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
    .$onUpdate((): Date => new Date()),
}, (table): IndexBuilder[] => [index("card_set_created_idx").on(table.setId, table.createdAt)]);
