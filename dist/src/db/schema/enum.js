import { pgEnum } from "drizzle-orm/pg-core";
export const accountStatus = pgEnum("account_status", ["ACTIVE", "FROZEN", "CLOSED"]);
export const transactionStatus = pgEnum("transaction_status", [
    "PENDING",
    "COMPLETED",
    "FAILED",
    "REVERSED",
]);
export const ledgerType = pgEnum("ledger_type", ["CREDIT", "DEBIT"]);
//# sourceMappingURL=enum.js.map