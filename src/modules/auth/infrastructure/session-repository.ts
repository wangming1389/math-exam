import "server-only";
import { database } from "@/shared/server/database";

export async function createSession(tokenHash: string) {
  const sql = database();
  await sql`INSERT INTO math_admin_sessions (token_hash, expires_at) VALUES (${tokenHash}, now() + interval '12 hours')`;
}
export async function hasSession(tokenHash: string) {
  const sql = database();
  const rows =
    await sql`SELECT token_hash FROM math_admin_sessions WHERE token_hash = ${tokenHash} AND expires_at > now()`;
  return rows.length === 1;
}
export async function deleteSession(tokenHash: string) {
  const sql = database();
  await sql`DELETE FROM math_admin_sessions WHERE token_hash = ${tokenHash}`;
}
export async function consumeRateLimit(key: string, limit: number, windowSeconds: number) {
  const sql = database();
  const rows = await sql`
    INSERT INTO math_rate_limits (key, count, reset_at) VALUES (${key}, 1, now() + ${windowSeconds} * interval '1 second')
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN math_rate_limits.reset_at <= now() THEN 1 ELSE math_rate_limits.count + 1 END,
      reset_at = CASE WHEN math_rate_limits.reset_at <= now() THEN now() + ${windowSeconds} * interval '1 second' ELSE math_rate_limits.reset_at END
    RETURNING count`;
  return Number(rows[0].count) <= limit;
}
