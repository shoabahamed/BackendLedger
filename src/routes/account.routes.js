import express from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import {
  createAccountController,
  getUserAccountController,
  getAccountBalance,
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
 * - Get all accounts of the logged in user
 * - Protected Route
 */
router.get("/", authMiddleware, getUserAccountController);

/**
 * - POST /api/accounts/balance/:accountId
 * - fetches current balance of the provided accountId
 */
router.get("/balance/:accountId", authMiddleware, getAccountBalance);

export default router;
