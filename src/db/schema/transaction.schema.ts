import { snakeCase, uuid, timestamp, bigint, check, index, text } from "drizzle-orm/pg-core";
import { accounts } from "./account.schema.ts";
import { transactionStatus } from "./enum.ts";
import { sql } from "drizzle-orm";

export const transactions = snakeCase.table("transactions", {
  id: uuid().primaryKey().defaultRandom(),
  fromAccountId: uuid().notNull().references(() => accounts.id, {onDelete: "restrict"}),
  toAccountId: uuid().notNull().references(() => accounts.id, {onDelete: "restrict"}),
  idempotencyKey: text().notNull().unique(),
  status:transactionStatus().notNull().default("PENDING"),
  amount: bigint({mode: "number"}).notNull(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),

}, (table) => [
  check("transactions_amount_check", sql`${table.amount}>0`),
  check("transactions_accounts_differ_check", sql`${table.fromAccountId} <> ${table.toAccountId}`),
  index("transactions_from_account_id_idx").on(table.fromAccountId),
  index("transactions_to_account_id_idx").on(table.toAccountId)
])


export type Transaction = typeof transactions.$inferSelect;
export type NewTransaction = typeof transactions.$inferInsert;