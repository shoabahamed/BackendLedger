import { pgEnum, snakeCase, uuid,text, timestamp, index } from "drizzle-orm/pg-core";
import { users } from "./user.schema.ts";
import { accountStatus } from "./enum.ts";


export const accounts = snakeCase.table("accounts", {
  id: uuid().primaryKey().defaultRandom(),
  userId: uuid().notNull().references(()=> users.id, {onDelete: "restrict"}),
  status: accountStatus().notNull().default("ACTIVE"),
  currency: text().notNull().default("USD"),
  createdAt: timestamp({withTimezone: true}).notNull().defaultNow(),
  updatedAt: timestamp({withTimezone: true}).notNull().defaultNow().$onUpdate(() => new Date())
}, (table) => [index("accounts_user_id_status_idx").on(table.userId, table.status)])

export type Account = typeof accounts.$inferSelect
export type NewAccount = typeof accounts.$inferInsert