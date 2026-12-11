import { neon } from "@neondatabase/serverless";
import { readdir, readFile } from "node:fs/promises";
import { createDatabaseClient } from "../../src/shared/infrastructure/postgres";
import { requireTemporarySchema } from "../../src/shared/lib/database-scope";

export async function migrateDatabase(url: string, temporarySchema?: string) {
  const sql = neon(url);
  const schema = temporarySchema === undefined ? "public" : requireTemporarySchema(temporarySchema);
  const scoped = createDatabaseClient(url, temporarySchema);
  await scoped`CREATE TABLE IF NOT EXISTS math_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`;
  for (const name of (await readdir("scripts/migrations"))
    .filter((file) => file.endsWith(".sql"))
    .sort()) {
    if ((await scoped`SELECT name FROM math_migrations WHERE name = ${name}`).length) continue;
    const statements = (await readFile(`scripts/migrations/${name}`, "utf8"))
      .split(";")
      .map((statement) => statement.trim())
      .filter(Boolean);
    await sql.transaction([
      sql`SELECT set_config('search_path', ${schema}, true)`,
      ...statements.map((statement) => sql.query(statement)),
      sql`INSERT INTO math_migrations (name) VALUES (${name})`,
    ]);
    console.log(`Applied ${name}`);
  }
}
