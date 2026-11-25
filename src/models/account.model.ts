import mongoose from "mongoose";
import ledgerModel from "./ledger.model.ts";

interface IAccount {
  user: mongoose.Types.ObjectId;
  status: "ACTIVE" | "FROZEN" | "CLOSED";
  currency: string;
}

interface IAccountMethods {
  getBalance(): Promise<number>;
}

type AccountModel = mongoose.Model<IAccount, {}, IAccountMethods>;


const accountSchema = new mongoose.Schema<IAccount, AccountModel, IAccountMethods>(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: [true, "Account must be associated with a user"],
      index: true,
    },
    status: {
      type: String,
      enum: {
        values: ["ACTIVE", "FROZEN", "CLOSED"],
      },
      default: "ACTIVE",
    },
    currency: {
      type: String,
      required: [true, "Currency is required for creating an account"],
      default: "USD",
    },
  },
  {
    timestamps: true,
  },
);

accountSchema.index({ user: 1, status: 1 });

accountSchema.methods.getBalance = async function ():Promise<number> {
  const balanceData = await ledgerModel.aggregate([
    { $match: { account: this._id } },
    {
      $group: {
        _id: null,
        totalDebit: {
          $sum: {
            $cond: [{ $eq: ["$type", "DEBIT"] }, "$amount", 0],
          },
        },
        totalCredit: {
          $sum: {
            $cond: [{ $eq: ["$type", "CREDIT"] }, "$amount", 0],
          },
        },
      },
    },
    {
      $project: {
        _id: 0,
        balance: { $subtract: ["$totalCredit", "$totalDebit"] },
      },
    },
  ]);

  if (balanceData.length === 0) {
    return 0;
  }

  return balanceData[0].balance;
};

const accountModel = mongoose.model<IAccount, AccountModel>("account", accountSchema);

export default accountModel;