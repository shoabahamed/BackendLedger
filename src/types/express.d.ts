import { AuthUser } from "../db/schema/user.schema.ts";

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}