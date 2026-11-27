// src/utils/getUser.ts
import type { Request } from "express";
import type { User } from "../db/schema/user.schema.ts";

export function getUser(req: Request): User{
  if (!req.user) throw new Error("req.user missing: route needs authMiddleware");
  return req.user;
}