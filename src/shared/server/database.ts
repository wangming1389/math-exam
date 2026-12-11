import "server-only";
import { createDatabaseClient } from "@/shared/infrastructure/postgres";
import { requireTemporarySchema } from "@/shared/lib/database-scope";

export function database() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Chưa cấu hình DATABASE_URL.");
  const schema =
    process.env.HOC_TOAN_TEST_BUILD === "1"
      ? requireTemporarySchema(process.env.HOC_TOAN_TEST_SCHEMA)
      : undefined;
  return createDatabaseClient(url, schema);
}
