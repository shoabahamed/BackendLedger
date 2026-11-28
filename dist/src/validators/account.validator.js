import { z } from "zod";
export const accountIdParamsSchema = z.object({
    accountId: z.uuid("Invalid accountId format"),
});
//# sourceMappingURL=account.validator.js.map