import "dotenv/config";
import app from "./src/app.ts";
import { connectToDB } from "./src/config/db.ts";

connectToDB();

app.listen(3000, () => {
  console.log("Server is running on port 3000");
});