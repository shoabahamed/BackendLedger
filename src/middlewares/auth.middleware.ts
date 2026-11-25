import userModel from "../models/user.model.ts";
import jwt, {type JwtPayload} from "jsonwebtoken";
import tokenBlackListModel from "../models/blackList.model.ts";

import type { Request, Response, NextFunction } from "express";

interface TokenPayload extends JwtPayload {
  userId: string;
}

async function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies.token || req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      message: "Unauthorized access, token is missing",
    });
  }

  const isBlacklisted = await tokenBlackListModel.findOne({ token });

  if (isBlacklisted) {
    return res.status(401).json({
      message: "Unauthorized access, token is invalid",
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || '') as TokenPayload;

    const user = await userModel.findById(decoded.userId);

    if (!user) {
  return res.status(401).json({
    message: "Unauthorized access, token is invalid",
  });
}
    req.user = user;

    return next();
  } catch (err) {
    return res.status(401).json({
      message: "Unauthorized access, token is invalid",
    });
  }
}

async function systemUserMiddleware(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies.token || req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      message: "Unauthorized access, token is missing",
    });
  }

  const isBlacklisted = await tokenBlackListModel.findOne({ token });

  if (isBlacklisted) {
    return res.status(401).json({
      message: "Unauthorized access, token is invalid",
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || '') as TokenPayload;

    const user = await userModel.findById(decoded.userId).select("+systemUser");
    
    if (!user) {
      return res.status(401).json({
        message: "Unauthorized access, token is invalid",
      });
    }

    if (!user.systemUser) {
      return res.status(403).json({
        message: "Forbidden Access, not a system user",
      });
    }

    req.user = user;

    return next();
  } catch (err) {
    return res.status(401).json({
      message: "Unauthorized access, token is invalid",
    });
  }
}
export { authMiddleware, systemUserMiddleware };