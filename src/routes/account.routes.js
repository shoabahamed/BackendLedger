import express from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import {
  createAccountController,
  getUserAccountController,
} from "../controllers/account.controller.js";

const router = express.Router();

/**
 * - POST /api/accounts
 * - Create a new account
 * - Protected Route
 */
router.post("/", authMiddleware, createAccountController);

/**
 * - POST /api/accounts
 * - Create a new account
 * - Protected Route
 */
router.get("/", authMiddleware, getUserAccountController);

export default router;
