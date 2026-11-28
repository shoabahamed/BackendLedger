import { eq, sql } from "drizzle-orm";
import { db } from "../db/index.js";
import { ledgerEntries } from "../db/schema/ledger.schema.js";
export const getBalance = async (accountId, executor = db) => {
    const [row] = await executor
        .select({
        balance: sql `coalesce(sum(
        case when ${ledgerEntries.type} = 'CREDIT'
             then ${ledgerEntries.amount}
             else -${ledgerEntries.amount} end
      ), 0)`.mapWith(Number),
    })
        .from(ledgerEntries)
        .where(eq(ledgerEntries.accountId, accountId));
    return row.balance; // minor units, e.g. 1050 = 10.50
};
//# sourceMappingURL=ledger.service.js.map