import mongoose from "mongoose";
import { APP_CONFIG } from "./app.config.js";

export async function connectDb(uri = APP_CONFIG.mongoUri) {
  mongoose.set("strictQuery", true);
  await mongoose.connect(uri);
  return mongoose.connection;
}
