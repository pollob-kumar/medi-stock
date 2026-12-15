import "dotenv/config";
import mongoose from "mongoose";
import { connectDb } from "../config/db.js";
import { seedDatabase } from "./seedData.js";

const reset = process.argv.includes("--reset");
await connectDb();
const seeded = await seedDatabase({ reset });
console.log(seeded ? `MongoDB seeded (${reset ? "reset" : "initial"})` : "MongoDB already contains data");
await mongoose.disconnect();
