import "dotenv/config";
import app from "./app.ts";
import { db } from "./db/index.ts";
import { revokedTokens } from "./db/schema/revoke-tokens.schema.ts";
import { lt, sql } from "drizzle-orm";

async function deleteExpiredRevokenTokens() {
  try{
    await db.delete(revokedTokens).where(lt(revokedTokens.expiresAt, sql`now()`))
  }catch(error){
  console.error("Failed to clean up revoked tokens:", err);
  }
}

app.listen(3000, () => {
  console.log("Server is running on port 3000");

  deleteExpiredRevokenTokens()
  setInterval(deleteExpiredRevokenTokens, 60*60*1000)
});