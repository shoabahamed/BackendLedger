import express from "express";
import {
  authMiddleware,
  systemUserMiddleware,
} from "../middlewares/auth.middleware.ts";
import {
  createTransaction,
  createInitialFundsTransaction,
} from "../controllers/transaction.controller.ts";
import { validate } from "../middlewares/validate.middleware.ts";
import { createTransactionBodySchema, initialFundsBodySchema } from "../validators/transaction.validator.ts";

const routes = express.Router();

/**
 * - POST /api/transactions/
 * - Create a new transaction
 */

routes.post("/", authMiddleware, validate({body: createTransactionBodySchema}), createTransaction);

routes.post(
  "/system/initial-funds",
  systemUserMiddleware,
    validate({ body: initialFundsBodySchema }),
  createInitialFundsTransaction,
);

export default routes;