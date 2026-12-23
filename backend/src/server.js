import "dotenv/config";
import { APP_CONFIG } from "./config/app.config.js";
import { connectDb } from "./config/db.js";
import { seedDatabase } from "./seed/seedData.js";
import { createApp } from "./app.js";

await connectDb(APP_CONFIG.mongoUri);
const seeded = await seedDatabase();
if (seeded) console.log("Initial MediStock seed inserted into MongoDB");

const app = createApp();
app.listen(APP_CONFIG.port, () => {
  console.log(`MediStock Express API listening on http://localhost:${APP_CONFIG.port}${APP_CONFIG.apiPrefix}`);
  console.log(`Connected to MongoDB: ${APP_CONFIG.mongoUri}`);
});
