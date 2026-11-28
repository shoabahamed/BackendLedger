import "dotenv/config";
import { z } from "zod";
const envSchema = z.object({
    NODE_ENV: z.enum(["dev", "prod"]).default("dev"),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    DATABASE_URL: z.url("DATABASE_URL must be a valid connection URL"),
    JWT_SECRET: z
        .string("JWT_SECRET is required")
        .min(5, "JWT_SECRET must be at least 32 characters long"),
    EMAIL_USER: z.email().optional(),
    CLIENT_ID: z.string().min(1).optional(),
    CLIENT_SECRET: z.string().min(1).optional(),
    REFRESH_TOKEN: z.string().min(1).optional(),
});
const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
    console.error("❌ Invalid environment variables:\n");
    console.error(z.prettifyError(parsed.error));
    process.exit(1);
}
export const env = parsed.data;
//# sourceMappingURL=env.js.map