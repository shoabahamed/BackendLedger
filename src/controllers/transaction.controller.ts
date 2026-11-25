import { transactionModel } from "../models/transaction.model.ts";
import ledgerModel  from "../models/ledger.model.ts";
import * as emailService from "../services/email.service.ts";
import accountModel from "../models/account.model.ts";
import mongoose from "mongoose";
import { getUser } from "../utils/getUser.ts";

import type { Request, Response } from "express";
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

async function createTransaction(req: Request, res: Response) {
  const user = getUser(req);


  const { fromAccount, toAccount, amount, idempotencyKey } = req.body;

  /**
   * - Validate User Input Request
   */
  if (!fromAccount || !toAccount || !amount || !idempotencyKey) {
    return res.status(400).json({
      message:
        "From Account, to Account, amount and idempotency key are required",
    });
  }

 

  // if (fromAccount !== user._id) {
  //   return res.status(403).json({
  //     message: "Forbidden",
  //   });
  // }

  const fromUserAccount = await accountModel.findOne({
    _id: fromAccount,
  });

  const toUserAccount = await accountModel.findOne({
    _id: toAccount,
  });

  if (!fromUserAccount || !toUserAccount) {
    return res.status(400).json({
      message: "Invalid fromAccount or toAccount",
    });
  }

  /**
   * - 2. Validate idempotency key
   */
  const isTransactionAlreadyExists = await transactionModel.findOne({
    idempotencyKey: idempotencyKey,
  });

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

  const balance = await fromUserAccount.getBalance();

  if (balance < amount) {
    return res.status(400).json({
      message: `Insufficient Balance. Current Balance is ${balance}. Requested amount is ${amount}`,
    });
  }

  /**
   * - 5. Create transaction Pending
   */

  const session = await mongoose.startSession();
  session.startTransaction();
  let transaction;
  try {
    transaction = (
      await transactionModel.create(
        [
          {
            fromAccount,
            toAccount,
            amount,
            idempotencyKey,
            status: "PENDING",
          },
        ],
        { session },
      )
    )[0];

    const debitLedgerEntry = await ledgerModel.create(
      [
        {
          account: fromAccount,
          amount: amount,
          transaction: transaction._id,
          type: "DEBIT",
        },
      ],
      { session },
    );

    const creditLedgerEntry = await ledgerModel.create(
      [
        {
          account: toAccount,
          amount: amount,
          transaction: transaction._id,
          type: "CREDIT",
        },
      ],
      { session },
    );

    transaction = await transactionModel.findOneAndUpdate(
      { _id: transaction._id },
      { status: "COMPLETED" },
      { returnDocument: "after", session },
    );

    await session.commitTransaction();
    session.endSession();

    // await emailService.sendTransactionEmail(
    //   req.user.email,
    //   req.user.name,
    //   amount,
    //   toAccount,
    // );
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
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

async function createInitialFundsTransaction(req: Request, res: Response) {
  const user = getUser(req);

  const { toAccount, amount, idempotencyKey } = req.body;
  if (!toAccount || !amount || !idempotencyKey) {
    return res.status(400).json({
      message: "toAccount, amount and idempotencyKey are required",
    });
  }

  const toUserAccount = await accountModel.findOne({
    _id: toAccount,
  });

  if (!toUserAccount) {
    return res.status(400).json({
      message: "Invalid ToAccount",
    });
  }

  const fromUserAccount = await accountModel.findOne({
    user: user._id,
  });

  if (!fromUserAccount) {
    return res.status(400).json({
      message: "Invalid from account",
    });
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  const transaction = new transactionModel({
    fromAccount: fromUserAccount._id,
    toAccount,
    amount,
    idempotencyKey,
    status: "PENDING",
  });

  const debitLedgerEntry = await ledgerModel.create(
    [
      {
        account: fromUserAccount._id,
        amount: amount,
        transaction: transaction._id,
        type: "DEBIT",
      },
    ],
    { session },
  );

  const creditLedgerEntry = await ledgerModel.create(
    [
      {
        account: toAccount,
        amount: amount,
        transaction: transaction._id,
        type: "CREDIT",
      },
    ],
    { session },
  );

  transaction.status = "COMPLETED";
  await transaction.save({ session });

  await session.commitTransaction();
  session.endSession();

  return res.status(201).json({
    message: "tal fund transaction completed successfully",
    transaction: transaction,
  });
}

export { createTransaction, createInitialFundsTransaction };