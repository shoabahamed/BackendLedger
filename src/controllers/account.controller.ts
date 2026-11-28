import type { Request, Response } from "express";
import { getUser } from "../utils/getUser.ts";
import { accounts } from "../db/schema/account.schema.ts";
import { db } from "../db/index.ts";
import { and, eq } from "drizzle-orm";
import { getBalance } from "../services/ledger.service.ts";
import type { AccountIdParams } from "../validators/account.validator.ts";
import { AppError } from "../utils/AppError.ts";

export const createAccountController = async (req: Request, res: Response) => {
  const user = getUser(req);
  const [account] = await db
    .insert(accounts)
    .values({ userId: user.id })
    .returning();
    
  res.status(201).json({
    account,
  });
};

export const getUserAccountController = async (req: Request, res: Response) => {
  
  const user = getUser(req);

  const userAccounts = await db
    .select()
    .from(accounts)
    .where(eq(accounts.userId, user.id));
    
  res.status(200).json({
    accounts: userAccounts,
  });
};

export const getAccountBalance = async (req: Request, res: Response) => {
  const { accountId } = req.params as AccountIdParams;
  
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