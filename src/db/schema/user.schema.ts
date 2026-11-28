import { snakeCase, uuid,  text, boolean, timestamp} from "drizzle-orm/pg-core";

export const users = snakeCase.table("users", {
  id: uuid().primaryKey().defaultRandom(),
  email: text().notNull().unique(),
  name: text().notNull(),
  password: text().notNull(),
  systemUser: boolean().notNull().default(false),
  createdAt: timestamp({withTimezone: true}).notNull().defaultNow(),
  updatedAt: timestamp({withTimezone: true}).notNull().defaultNow().$onUpdate(()=> new Date()) 
})

export type User = typeof users.$inferSelect
export type NewUser = typeof users.$inferInsert
export type AuthUser = Pick<User, "id" | "email" | "name" | "systemUser">;