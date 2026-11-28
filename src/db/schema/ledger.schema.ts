import { bigint, check, index, snakeCase, timestamp, uuid } from "drizzle-orm/pg-core";
import { accounts } from "./account.schema.ts";
import { transactions } from "./transaction.schema.ts";
import { ledgerType } from "./enum.ts";
import { sql } from "drizzle-orm";

export const ledgerEntries = snakeCase.table("legder_entries", {
  id: uuid().primaryKey().defaultRandom(),
    accountId: uuid()
      .notNull()
      .references(() => accounts.id, { onDelete: "restrict" }),
    transactionId: uuid()
      .notNull()
      .references(() => transactions.id, { onDelete: "restrict" }),
    type: ledgerType().notNull(),
    amount: bigint({ mode: "number" }).notNull(), // minor units, always positive
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
}, (table) => [
    check("ledger_entries_amount_check", sql`${table.amount} > 0`),
    index("ledger_entries_account_id_idx").on(table.accountId),
    index("ledger_entries_transaction_id_idx").on(table.transactionId),
  ],)

