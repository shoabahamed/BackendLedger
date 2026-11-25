import mongoose from "mongoose";

interface ITokenBlacklist {
  token: string;
}



const tokenBlacklistSchema = new mongoose.Schema<ITokenBlacklist>(
  {
    token: {
      type: String,
      required: [true, "Token is required to blacklist"],
      unique: [true, "Token is already blacklisted"],
    },
  },
  {
    timestamps: true,
  },
);

tokenBlacklistSchema.index(
  { createdAt: 1 },
  {
    expireAfterSeconds: 60 * 60 * 24 * 3, // 3 days
  },
);

const tokenBlackListModel = mongoose.model<ITokenBlacklist>(
  "tokenBlackList",
  tokenBlacklistSchema,
);

export default tokenBlackListModel;