import { z } from "zod";

// Step 1: check it's a string, trim spaces, lowercase it
// Step 2 (.pipe): THEN check it's a valid email
// Why? So "  Alice@Example.com  " is cleaned up and accepted instead of rejected!
const emailSchema = z
  .string("Email is required")
  .trim()
  .toLowerCase()
  .pipe(z.email("Invalid email address"));

export const registerBodySchema = z.object({
  name: z
    .string("Name is required")
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be at most 100 characters"),
  email: emailSchema,
  password: z
    .string("Password is required")
    .min(8, "Password must be at least 8 characters")
    // Fun security fact: bcrypt ignores everything after 72 bytes, so cap it at 72
    .max(72, "Password must be at most 72 characters"),
});

export const loginBodySchema = z.object({
  email: emailSchema,
  // On login, don't check min(8) — just require a non-empty string
  password: z.string("Password is required").min(1, "Password is required"),
});

export type RegisterBody = z.infer<typeof registerBodySchema>;
export type LoginBody = z.infer<typeof loginBodySchema>;