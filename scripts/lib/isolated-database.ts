import { neon } from "@neondatabase/serverless";
import { requireTemporarySchema } from "../../src/shared/lib/database-scope";
import { createDatabaseClient } from "../../src/shared/infrastructure/postgres";

export async function prepareIsolatedDatabase(
  url: string,
  name: string,
  initialize: () => Promise<void>,
) {
  const schema = requireTemporarySchema(name);
  const admin = neon(url);
  let created = false;
  async function cleanup() {
    if (!created) return;
    // The identifier is restricted to our generated prefix plus a UUID, never a user-supplied table/schema.
    await admin.query(`DROP SCHEMA "${schema}" CASCADE`);
    created = false;
    const remaining = await admin`SELECT nspname FROM pg_namespace WHERE nspname = ${schema}`;
    if (remaining.length) throw new Error("Temporary E2E schema cleanup was not completed.");
  }
  try {
    await admin.query(`CREATE SCHEMA "${schema}"`);
    created = true;
    const scoped = createDatabaseClient(url, schema);
    const rows = await scoped`SELECT current_schema() AS schema`;
    if (rows[0]?.schema !== schema) throw new Error("E2E schema isolation could not be verified.");
    await initialize();
    return cleanup;
  } catch (error) {
    await cleanup();
    throw error;
  }
}
