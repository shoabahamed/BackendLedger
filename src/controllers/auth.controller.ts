import jwt from "jsonwebtoken";
import * as emailService from "../services/email.service.ts";
import type { Request, Response } from "express";
import { users } from "../db/schema/user.schema.ts";
import { db } from "../db/index.ts";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { createHash } from "node:crypto";
import { revokedTokens } from "../db/schema/revoke-tokens.schema.ts";
import { TokenPayload } from "../middlewares/auth.middleware.ts";
/**
 * - user register controller
 * - POST /api/auth/register
 */
const userRegisterController = async (req: Request, res: Response) => {
  const { password, name } = req.body;

  const email = req.body.email.trim().toLowerCase()


  const [isExists] =  await db
  .select({id: users.id})
  .from(users)
  .where(eq(users.email, email))
  .limit(1)

  if (isExists) {
    return res.status(422).json({
      message: "User already exists with this email",
      status: "failed",
    });
  }

  const passwordHash = await bcrypt.hash(password, 10)

  const [user] = await db
  .insert(users)
  .values({email:email, password:passwordHash, name:name})
  .returning({id: users.id, email: users.email, name:users.name})

  const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET || '', {
    expiresIn: "3d",
  });

  res.cookie("token", token);
  res.status(201).json({
    user: user,
    token,
  });

  // await emailService.sendRegistrationEmail(email, name);
};

/**
 * - User Login Controller
 * - POST /api/auth/login
 */

const userLoginController = async (req: Request, res: Response) => {
  const { password } = req.body;
  const email = req.body.email.trim().toLowerCase()

  const [user] = await db
  .select({id: users.id, email: users.email, name: users.name, passwordHash:users.password})
  .from(users)
  .where(eq(users.email, email))
  .limit(1)

  if (!user) {
    return res.status(401).json({
      message: "Email or password is Invalid",
    });
  }

  const isValidPassword = await bcrypt.compare(password, user.passwordHash);



  if (!isValidPassword) {
    return res.status(401).json({
      message: "Email or password is Invalid",
    });
  }

  const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET || '', {
    expiresIn: "3d",
  });

  res.cookie("token", token);
  res.status(200).json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
    },
    token,
  });
};

const userLogoutController = async (req: Request, res: Response) => {
  const token = req.cookies.token || req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(200).json({
      message: "User logged out sucessfully",
    });
  }

  res.clearCookie("token");

  
  
  const payload = jwt.decode(token) as TokenPayload;
  const expiresAt = payload?.exp
    ? new Date(payload.exp * 1000)
    : new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);

  const tokenHash = createHash("sha256").update(token).digest("hex")

    await db
    .insert(revokedTokens)
    .values({ tokenHash, expiresAt })

  res.status(200).json({ message: "User logged out successfully" });
};

export { userRegisterController, userLoginController, userLogoutController };