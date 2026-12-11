import { config } from "dotenv";
import { migrateDatabase } from "./lib/migrations";
config({ path: ".env.local", quiet: true });
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
await migrateDatabase(process.env.DATABASE_URL);
