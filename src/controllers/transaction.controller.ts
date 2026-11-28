import * as emailService from "../services/email.service.ts";
import { getUser } from "../utils/getUser.ts";

import type { NextFunction, Request, Response } from "express";
import { db } from "../db/index.ts";
import { accounts } from "../db/schema/account.schema.ts";
import { eq } from "drizzle-orm";
import { Transaction, transactions } from "../db/schema/transaction.schema.ts";
import { getBalance } from "../services/ledger.service.ts";
import { ledgerEntries } from "../db/schema/ledger.schema.ts";
import type {
  CreateTransactionBody,
  InitialFundsBody,
} from "../validators/transaction.validator.ts";

/**
 * * - Create a new transaction
 * THE 10-STEP TRANSFER FLOW:
 *   * 1. Validate request
 *   * 2. Validate Idempotency Key
 *   * 3. Check Account Status
 *   * 4. Derive sender balance from ledger
 *   * 5. Create transaction (PENDING)
 *   * 6. Create DEBIT ledger from entry
 *   * 7. Create CREDIT ledger from entry
 *   * 8. Mark transaction COMPLETED
 *   * 9. Commit MongoDB session
 *   * 10. Send email notfication
 */

// TODO: I feel like one thing is missing as it does not check whether the person who want to send money is the logged in user or not

async function createTransaction(req: Request, res: Response, next: NextFunction) {
  const user = getUser(req);


  const { fromAccount, toAccount, amount, idempotencyKey } =
    req.body as CreateTransactionBody;

  

 

  // if (fromAccount !== user._id) {
  //   return res.status(403).json({
  //     message: "Forbidden",
  //   });
  // }

  const [fromUserAccount] = await db
  .select()
  .from(accounts)
  .where(eq(accounts.id, fromAccount))
  .limit(1)


  if(fromUserAccount.userId !== user.id){
        return res.status(403).json({
      message: "Forbidden",
    });
  }

    const [toUserAccount] = await db
  .select()
  .from(accounts)
  .where(eq(accounts.id, toAccount)).limit(1)


  

  if (!fromUserAccount || !toUserAccount) {
    return res.status(400).json({
      message: "Invalid fromAccount or toAccount",
    });
  }

  /**
   * - 2. Validate idempotency key
   */
  const [isTransactionAlreadyExists] = await db
  .select()
  .from(transactions)
  .where(eq(transactions.idempotencyKey, idempotencyKey))
  .limit(1)


  if (isTransactionAlreadyExists) {
    if (isTransactionAlreadyExists.status === "COMPLETED") {
      return res.status(200).json({
        message: "Transaction already processed",
        transaction: isTransactionAlreadyExists,
      });
    }

    if (isTransactionAlreadyExists.status === "PENDING") {
      return res.status(200).json({
        message: "Transaction is processing",
      });
    }

    if (isTransactionAlreadyExists.status === "FAILED") {
      return res.status(500).json({
        message: "Transaction Failed",
      });
    }

    if (isTransactionAlreadyExists.status === "REVERSED") {
      return res.status(500).json({
        message: "Transaction was reversed. Please retry",
      });
    }
  }

  /**
   * - 3. Check account status
   */

  if (
    fromUserAccount.status !== "ACTIVE" ||
    toUserAccount.status !== "ACTIVE"
  ) {
    return res.status(400).json({
      message: "Both FromAccount and toAccount must be active",
    });
  }

  /**
   * - 4. Check Sender Balance
   */

  const balance = await getBalance(fromUserAccount.id);

  if (balance < amount) {
    return res.status(400).json({
      message: `Insufficient Balance. Current Balance is ${balance}. Requested amount is ${amount}`,
    });
  }

  /**
   * - 5. Create transaction Pending
   */
  
  let transaction:Transaction
  try {

    transaction = await db.transaction(async (tx) => {
            const [created] = await tx
        .insert(transactions)
        .values({
          fromAccountId: fromAccount,
          toAccountId: toAccount,
          amount,
          idempotencyKey,
          status: "PENDING",
        })
        .returning();

      await tx.insert(ledgerEntries).values({
        accountId: fromAccount,
        amount,
        transactionId: created.id,
        type: "DEBIT",
      });

      await tx.insert(ledgerEntries).values({
        accountId: toAccount,
        amount,
        transactionId: created.id,
        type: "CREDIT",
      });

            const [completed] = await tx
        .update(transactions)
        .set({ status: "COMPLETED" })
        .where(eq(transactions.id, created.id))
        .returning();

        return completed;
    })


    // await emailService.sendTransactionEmail(
    //   req.user.email,
    //   req.user.name,
    //   amount,
    //   toAccount,
    // );
  } catch (error) {
  
    console.error(error);
    return res.status(400).json({
      message: "Transaction pending due to some error please retry later",
    });
  }

  return res.status(201).json({
    message: "Transaction completed successfully",
    transaction: transaction,
  });
}

async function createInitialFundsTransaction(req: Request, res: Response, next: NextFunction) {
  try{
      const user = getUser(req);

 const { toAccount, amount, idempotencyKey } =
  req.body as InitialFundsBody;


  if (!toAccount || !amount || !idempotencyKey) {
    return res.status(400).json({
      message: "toAccount, amount and idempotencyKey are required",
    });
  }

 const [toUserAccount] = await db
    .select()
    .from(accounts)
    .where(eq(accounts.id, toAccount))
    .limit(1);


  if (!toUserAccount) {
    return res.status(400).json({
      message: "Invalid ToAccount",
    });
  }

   const [fromUserAccount] = await db
    .select()
    .from(accounts)
    .where(eq(accounts.userId, user.id))
    .limit(1);


  if (!fromUserAccount) {
    return res.status(400).json({
      message: "Invalid from account",
    });
  }


  const transaction = await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(transactions)
      .values({
        fromAccountId: fromUserAccount.id,
        toAccountId: toAccount,
        amount,
        idempotencyKey,
        status: "PENDING",
      })
      .returning();

    await tx.insert(ledgerEntries).values({
      accountId: fromUserAccount.id,
      amount,
      transactionId: created.id,
      type: "DEBIT",
    });

    await tx.insert(ledgerEntries).values({
      accountId: toAccount,
      amount,
      transactionId: created.id,
      type: "CREDIT",
    });

    const [completed] = await tx
      .update(transactions)
      .set({ status: "COMPLETED" })
      .where(eq(transactions.id, created.id))
      .returning();

    return completed;
  });


  return res.status(201).json({
    message: "initial fund transaction completed successfully",
    transaction: transaction,
  });
  }catch (error: any) {
  console.error(error.cause ?? error);
  next(error)
}

}

export { createTransaction, createInitialFundsTransaction };