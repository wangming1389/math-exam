import { createHash } from "node:crypto";
import { createDatabaseClient } from "../../src/shared/infrastructure/postgres";
import { TEST_DATABASE_URL, TEST_SCHEMA } from "./environment";
export const testDatabase = createDatabaseClient(TEST_DATABASE_URL!, TEST_SCHEMA);
export async function cleanupRateLimits(ip: string) {
  const hash = createHash("sha256").update(ip).digest("hex");
  for (const prefix of ["login:", "start:"])
    await testDatabase`DELETE FROM math_rate_limits WHERE key = ${prefix + hash}`;
}
