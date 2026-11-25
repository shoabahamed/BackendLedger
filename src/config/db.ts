import mongoose from "mongoose";

function connectToDB() {
  const uri = process.env.MONGO_URI || "";
  mongoose
    .connect(uri)
    .then(() => {
      console.log("Server is connected to db");
    })
    .catch((err) => {
      console.log("Error connecting to DB");
      process.exit(1);
    });
}

export { connectToDB };