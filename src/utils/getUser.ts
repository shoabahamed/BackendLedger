// src/utils/getUser.ts
import type { Request } from "express";
import type { UserDocument } from "../models/user.model.ts";

export function getUser(req: Request): UserDocument {
  if (!req.user) throw new Error("req.user missing: route needs authMiddleware");
  return req.user;
}