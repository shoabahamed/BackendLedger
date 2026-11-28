import { eq, sql } from "drizzle-orm"
import { db } from "../db/index.ts"
import { ledgerEntries } from "../db/schema/ledger.schema.ts";

type DbTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export const getBalance = async (accountId: string, executor: typeof db | DbTransaction = db) => {
 const [row] = await executor
    .select({
      balance: sql<number>`coalesce(sum(
        case when ${ledgerEntries.type} = 'CREDIT'
             then ${ledgerEntries.amount}
             else -${ledgerEntries.amount} end
      ), 0)`.mapWith(Number),
    })
    .from(ledgerEntries)
    .where(eq(ledgerEntries.accountId, accountId));

  return row.balance; // minor units, e.g. 1050 = 10.50
}