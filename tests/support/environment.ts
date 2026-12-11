import { config } from "dotenv";
import { randomBytes, randomUUID } from "node:crypto";
import { requireTemporarySchema } from "../../src/shared/lib/database-scope";

config({ path: ".env.local", quiet: true });
export const TEST_PORT = Number(process.env.E2E_PORT ?? 3100);
if (!Number.isInteger(TEST_PORT) || TEST_PORT < 1024 || TEST_PORT > 65535)
  throw new Error("E2E_PORT must be an integer from 1024 to 65535.");
export const TEST_BASE_URL = `http://127.0.0.1:${TEST_PORT}`;
export function testIp() {
  return `2001:db8::${randomBytes(6).toString("hex").match(/.{4}/g)!.join(":")}`;
}
export const TEST_PROXY_IP = process.env.HOC_TOAN_TEST_IP ?? testIp();
process.env.HOC_TOAN_TEST_IP = TEST_PROXY_IP;
export const TEST_HEADERS = { "x-vercel-forwarded-for": TEST_PROXY_IP };
export const ORIGIN = { Origin: TEST_BASE_URL };
export const TEST_DATABASE_URL = process.env.DATABASE_URL;
if (!TEST_DATABASE_URL)
  throw new Error(
    "DATABASE_URL is required. E2E creates and removes a temporary schema automatically.",
  );

export const TEST_SCHEMA = requireTemporarySchema(
  process.env.HOC_TOAN_TEST_SCHEMA ?? `math_e2e_${randomUUID().replaceAll("-", "")}`,
);
export const TEST_ADMIN_USERNAME = "e2e-admin";
export const TEST_ADMIN_PASSWORD =
  process.env.HOC_TOAN_TEST_PASSWORD ?? randomBytes(24).toString("base64url");
process.env.HOC_TOAN_TEST_SCHEMA = TEST_SCHEMA;
process.env.HOC_TOAN_TEST_PASSWORD = TEST_ADMIN_PASSWORD;
