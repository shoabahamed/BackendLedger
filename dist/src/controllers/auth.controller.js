import jwt from "jsonwebtoken";
import { users } from "../db/schema/user.schema.js";
import { db } from "../db/index.js";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { createHash } from "node:crypto";
import { revokedTokens } from "../db/schema/revoke-tokens.schema.js";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";
/**
 * - user register controller
 * - POST /api/auth/register
 */
const userRegisterController = async (req, res) => {
    const { email, password, name } = req.body;
    const [isExists] = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, email))
        .limit(1);
    if (isExists) {
        throw new AppError("User already exists with this email", 422);
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const [user] = await db
        .insert(users)
        .values({ email: email, password: passwordHash, name: name })
        .returning({ id: users.id, email: users.email, name: users.name });
    const token = jwt.sign({ userId: user.id }, env.JWT_SECRET, {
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
const userLoginController = async (req, res) => {
    const { email, password } = req.body;
    const [user] = await db
        .select({ id: users.id, email: users.email, name: users.name, passwordHash: users.password })
        .from(users)
        .where(eq(users.email, email))
        .limit(1);
    if (!user) {
        throw new AppError("Email or password is invalid", 401);
    }
    const isValidPassword = await bcrypt.compare(password, user.passwordHash);
    if (!isValidPassword) {
        throw new AppError("Email or password is invalid", 401);
    }
    const token = jwt.sign({ userId: user.id }, env.JWT_SECRET, {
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
const userLogoutController = async (req, res, next) => {
    const token = req.cookies.token || req.headers.authorization?.split(" ")[1];
    if (!token) {
        return res.status(200).json({
            message: "User logged out successfully",
        });
    }
    res.clearCookie("token");
    const payload = jwt.decode(token);
    const expiresAt = payload?.exp
        ? new Date(payload.exp * 1000)
        : new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
    const tokenHash = createHash("sha256").update(token).digest("hex");
    await db
        .insert(revokedTokens)
        .values({ tokenHash, expiresAt });
    res.status(200).json({ message: "User logged out successfully" });
};
export { userRegisterController, userLoginController, userLogoutController };
//# sourceMappingURL=auth.controller.js.map