import { z } from "zod";

export const accountIdParamsSchema = z.object({
  accountId: z.uuid("Invalid accountId format"),
});

export type AccountIdParams = z.infer<typeof accountIdParamsSchema>;