import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import { env } from '../config/env.ts';
import { sql } from 'drizzle-orm';

export const db = drizzle(env.DATABASE_URL);


export async function checkDbConnection() {
  const { rows } = await db.$client.query<{ name: string }>(
    "select current_database() as name"
  );
  console.log(`✅ Database connected: "${rows[0].name}" on port ${env.DB_PORT}`);
}

