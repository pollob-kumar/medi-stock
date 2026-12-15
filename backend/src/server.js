import "dotenv/config";
import { connectDb } from "./config/db.js";
import { seedDatabase } from "./seed/seedData.js";
import { createApp } from "./app.js";

const PORT = Number(process.env.PORT || 5000);
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/mediStock";

await connectDb(MONGO_URI);
const seeded = await seedDatabase();
if (seeded) console.log("Initial MediStock seed inserted into MongoDB");

const app = createApp();
app.listen(PORT, () => {
  console.log(`MediStock Express API listening on http://localhost:${PORT}/api/v1`);
  console.log(`Connected to MongoDB: ${MONGO_URI}`);
});
