import jwt, {type JwtPayload} from "jsonwebtoken";

import type { Request, Response, NextFunction } from "express";
import { db } from "../db/index.ts";
import { createHash } from "node:crypto";
import { revokedTokens } from "../db/schema/revoke-tokens.schema.ts";
import { eq } from "drizzle-orm";
import { users } from "../db/schema/user.schema.ts";
import { env } from "../config/env.ts";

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

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as TokenPayload;


    const tokenHash = createHash("sha256").update(token).digest("hex");
  
    const [revoked] = await db
      .select({ id: revokedTokens })
      .from(revokedTokens)
      .where(eq(revokedTokens.tokenHash, tokenHash))
      .limit(1);


    if (revoked) {
      return res.status(401).json({
        message: "Unauthorized access, token is invalid",
      });
    }

    const [user] = await db
      .select({ id: users.id, email: users.email, name: users.name })
      .from(users)
      .where(eq(users.id, decoded.userId))
      .limit(1);

    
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



  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as TokenPayload;

    const tokenHash = createHash("sha256").update(token).digest("hex");

    const [revoked] = await db
      .select({ id: revokedTokens.id })
      .from(revokedTokens)
      .where(eq(revokedTokens.tokenHash, tokenHash))
      .limit(1);

    if (revoked) {
      return res.status(401).json({
        message: "Unauthorized access, token is invalid",
      });
    }

    const [user] = await db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        systemUser: users.systemUser,
      })
      .from(users)
      .where(eq(users.id, decoded.userId))
      .limit(1);

    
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
export { authMiddleware, systemUserMiddleware, TokenPayload };