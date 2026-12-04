import "dotenv/config";
import { z } from "zod";

const envSchema = z
  .object({
    NODE_ENV: z.enum(["dev", "prod", "test"], "NODE_ENV must be given"),
    APP_PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    DB_HOST: z.string("DB_HOST is required").min(1, "DB_HOST cannot be empty"),
    DB_PORT: z.coerce
      .number("DB_PORT is required and must be a number")
      .int()
      .min(1)
      .max(65535),
    DB_USER: z.string().min(1, "DB_USER is required"),
    DB_PASSWORD: z.string().min(1, "DB_PASSWORD is required"),
    DB_NAME: z.string().min(1, "DB_NAME is required"),
    JWT_SECRET: z
      .string("JWT_SECRET is required")
      .min(5, "JWT_SECRET must be at least 32 characters long"),

    EMAIL_USER: z.email().optional(),
    CLIENT_ID: z.string().min(1).optional(),
    CLIENT_SECRET: z.string().min(1).optional(),
    REFRESH_TOKEN: z.string().min(1).optional(),
  })
  .transform((e) => ({
    ...e,
    DATABASE_URL: `postgres://${encodeURIComponent(e.DB_USER)}:${encodeURIComponent(e.DB_PASSWORD)}@${e.DB_HOST}:${e.DB_PORT}/${e.DB_NAME}`,
  }));

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Invalid environment variables:\n");
  console.error(z.prettifyError(parsed.error));
  process.exit(1);
}

export const env = parsed.data;
