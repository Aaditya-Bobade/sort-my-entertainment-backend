import dotenv from "dotenv";
// dotenv.config();
import "dotenv/config";
import http from "http";
import app from "./app.js";
import { connectDb } from "./config/db.js";


async function startServer() {
  await connectDb();

  const server = http.createServer(app);
  server.listen(process.env.PORT, () => {
    console.log(`server running on port ${process.env.PORT}`);
  });
}

startServer().catch((err) => {
  console.log("Error while starting the server", err);
  process.exit(1);
});
