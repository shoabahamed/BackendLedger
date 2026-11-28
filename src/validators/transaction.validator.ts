import { z } from "zod";

const positiveMinorAmount = z
  .number("Amount must be a number")
  .int("Amount must be a whole integer in minor units (e.g. cents)")
  .positive("Amount must be greater than 0");

const idempotencyKeySchema = z
  .string("Idempotency key is required")
  .trim()
  .min(1, "Idempotency key cannot be empty")
  .max(128, "Idempotency key is too long");

export const createTransactionBodySchema = z
  .object({
    fromAccount: z.uuid("Invalid fromAccount UUID"),
    toAccount: z.uuid("Invalid toAccount UUID"),
    amount: positiveMinorAmount,
    idempotencyKey: idempotencyKeySchema,
  })
  // Cross-field check: block transferring money to the exact same account
  .refine((data) => data.fromAccount !== data.toAccount, {
    message: "fromAccount and toAccount must be different",
    path: ["toAccount"], // attaches the error neatly to the "toAccount" field
  });

export const initialFundsBodySchema = z.object({
  toAccount: z.uuid("Invalid toAccount UUID"),
  amount: positiveMinorAmount,
  idempotencyKey: idempotencyKeySchema,
});

export type CreateTransactionBody = z.infer<typeof createTransactionBodySchema>;
export type InitialFundsBody = z.infer<typeof initialFundsBodySchema>;