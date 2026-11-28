import { getUser } from "../utils/getUser.js";
import { accounts } from "../db/schema/account.schema.js";
import { db } from "../db/index.js";
import { and, eq } from "drizzle-orm";
import { getBalance } from "../services/ledger.service.js";
import { AppError } from "../utils/AppError.js";
export const createAccountController = async (req, res) => {
    const user = getUser(req);
    const [account] = await db
        .insert(accounts)
        .values({ userId: user.id })
        .returning();
    res.status(201).json({
        account,
    });
};
export const getUserAccountController = async (req, res) => {
    const user = getUser(req);
    const userAccounts = await db
        .select()
        .from(accounts)
        .where(eq(accounts.userId, user.id));
    res.status(200).json({
        accounts: userAccounts,
    });
};
export const getAccountBalance = async (req, res) => {
    const { accountId } = req.params;
    const user = getUser(req);
    const [account] = await db
        .select()
        .from(accounts)
        .where(and(eq(accounts.id, accountId), eq(accounts.userId, user.id)))
        .limit(1);
    if (!account) {
        throw new AppError("Account not found", 404);
    }
    const balance = await getBalance(accountId);
    return res.status(200).json({
        accountId: accountId,
        balance: balance,
    });
};
//# sourceMappingURL=account.controller.js.map