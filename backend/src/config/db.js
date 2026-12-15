import mongoose from "mongoose";

export async function connectDb(uri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/mediStock") {
  mongoose.set("strictQuery", true);
  await mongoose.connect(uri);
  return mongoose.connection;
}
