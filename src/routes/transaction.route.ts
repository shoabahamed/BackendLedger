import express from "express";
import {
  authMiddleware,
  systemUserMiddleware,
} from "../middlewares/auth.middleware.ts";
import {
  createTransaction,
  createInitialFundsTransaction,
} from "../controllers/transaction.controller.ts";

const routes = express.Router();

/**
 * - POST /api/transactions/
 * - Create a new transaction
 */

routes.post("/", authMiddleware, createTransaction);

routes.post(
  "/system/initial-funds",
  systemUserMiddleware,
  createInitialFundsTransaction,
);

export default routes;