import accountModel from "../models/account.model.ts";

import type { Request, Response } from "express";
import { getUser } from "../utils/getUser.ts";


export const createAccountController = async (req: Request, res: Response) => {
  const user = getUser(req);
  const account = await accountModel.create({
    user: user._id,
  });
  res.status(201).json({
    account,
  });
};

export const getUserAccountController = async (req: Request, res: Response) => {
  const user = getUser(req);
  const accounts = await accountModel.find({ user: user._id });

  res.status(200).json({
    accounts,
  });
};

export const getAccountBalance = async (req: Request, res: Response) => {
  const { accountId } = req.params;
const user = getUser(req);
  const account = await accountModel.findOne({
    _id: accountId,
    user: user._id,
  });
  if (!account) {
    return res.status(404).json({
      message: "Account not found",
    });
  }

  const balance = await account.getBalance();

  return res.status(200).json({
    accountId: account._id,
    balance: balance,
  });
};