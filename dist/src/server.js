import "dotenv/config";
import app from "./app.js";
import { db } from "./db/index.js";
import { revokedTokens } from "./db/schema/revoke-tokens.schema.js";
import { lt, sql } from "drizzle-orm";
import { env } from "./config/env.js";
async function deleteExpiredRevokenTokens() {
    try {
        await db.delete(revokedTokens).where(lt(revokedTokens.expiresAt, sql `now()`));
    }
    catch (error) {
        console.error("Failed to clean up revoked tokens:", error);
    }
}
app.listen(env.PORT, () => {
    console.log("Server is running on port 3000");
    deleteExpiredRevokenTokens();
    setInterval(deleteExpiredRevokenTokens, 60 * 60 * 1000);
});
//# sourceMappingURL=server.js.map