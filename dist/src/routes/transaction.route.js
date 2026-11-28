import express from "express";
import { authMiddleware, systemUserMiddleware, } from "../middlewares/auth.middleware.js";
import { createTransaction, createInitialFundsTransaction, } from "../controllers/transaction.controller.js";
import { validate } from "../middlewares/validate.middleware.js";
import { createTransactionBodySchema, initialFundsBodySchema } from "../validators/transaction.validator.js";
const routes = express.Router();
/**
 * - POST /api/transactions/
 * - Create a new transaction
 */
routes.post("/", authMiddleware, validate({ body: createTransactionBodySchema }), createTransaction);
routes.post("/system/initial-funds", systemUserMiddleware, validate({ body: initialFundsBodySchema }), createInitialFundsTransaction);
export default routes;
//# sourceMappingURL=transaction.route.js.map