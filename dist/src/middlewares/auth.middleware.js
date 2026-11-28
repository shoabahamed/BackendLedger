import jwt from "jsonwebtoken";
import { db } from "../db/index.js";
import { createHash } from "node:crypto";
import { revokedTokens } from "../db/schema/revoke-tokens.schema.js";
import { eq } from "drizzle-orm";
import { users } from "../db/schema/user.schema.js";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";
function extractToken(req) {
    if (typeof req.cookies?.token === "string" && req.cookies.token) {
        return req.cookies.token;
    }
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith("Bearer ")) {
        return authHeader.slice(7).trim() || undefined;
    }
    return undefined;
}
async function authenticateRequest(req) {
    const token = extractToken(req);
    if (!token) {
        throw new AppError("Unauthorized access, token is missing", 401);
    }
    // ONLY wrap jwt.verify in try/catch — NOT the database queries below!
    let decoded;
    try {
        const verified = jwt.verify(token, env.JWT_SECRET);
        if (typeof verified === "string" || typeof verified.userId !== "string") {
            throw new AppError("Unauthorized access, token is invalid", 401);
        }
        decoded = verified;
    }
    catch (err) {
        if (err instanceof AppError)
            throw err;
        throw new AppError("Unauthorized access, token is invalid", 401);
    }
    // DB queries run OUTSIDE try/catch so real DB outages become 500s, not fake 401s
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const [revoked] = await db
        .select({ id: revokedTokens.id })
        .from(revokedTokens)
        .where(eq(revokedTokens.tokenHash, tokenHash))
        .limit(1);
    if (revoked) {
        throw new AppError("Unauthorized access, token is invalid", 401);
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
        throw new AppError("Unauthorized access, token is invalid", 401);
    }
    return user;
}
export async function authMiddleware(req, _res, next) {
    req.user = await authenticateRequest(req);
    next();
}
export async function systemUserMiddleware(req, _res, next) {
    const user = await authenticateRequest(req);
    if (!user.systemUser) {
        throw new AppError("Forbidden access, not a system user", 403);
    }
    req.user = user;
    next();
}
//# sourceMappingURL=auth.middleware.js.map