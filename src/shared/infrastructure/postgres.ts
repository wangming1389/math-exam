import { neon } from "@neondatabase/serverless";
import { requireTemporarySchema } from "../lib/database-scope";

/** Also used by migration/test tooling, so the Next.js server-only guard lives in its server adapter. */
export function createDatabaseClient(url: string, temporarySchema?: string) {
  const sql = neon(url);
  const schema =
    temporarySchema === undefined ? undefined : requireTemporarySchema(temporarySchema);

  async function execute(query: ReturnType<typeof sql>) {
    if (!schema) return query;
    // Each HTTP request owns one transaction. SET LOCAL cannot leak through the connection pool,
    // and omitting public from search_path prevents a missing test table falling back to real data.
    const results = await sql.transaction([
      sql`SELECT set_config('search_path', ${schema}, true)`,
      query,
    ]);
    return results[1];
  }

  return Object.assign(
    (strings: TemplateStringsArray, ...parameters: unknown[]) =>
      execute(sql(strings, ...parameters)),
    { query: (text: string, parameters: unknown[] = []) => execute(sql.query(text, parameters)) },
  );
}
