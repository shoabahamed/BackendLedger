import express from "express";
import authRouter from "./routes/auth.route.ts";
import accountRouter from "./routes/account.route.ts";
import transactionRouter from "./routes/transaction.route.ts";
import cookieParser from "cookie-parser";
import { errorHandler } from "./middlewares/errorHandler.ts";

const app = express();

app.use(express.json());
app.use(cookieParser());

app.use("/api/auth", authRouter);
app.use("/api/accounts", accountRouter);
app.use("/api/transactions", transactionRouter);

app.use(errorHandler)

export default app;