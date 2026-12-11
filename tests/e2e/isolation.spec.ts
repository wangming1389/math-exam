import { test, expect } from "@playwright/test";
import { neon } from "@neondatabase/serverless";
import { randomUUID } from "node:crypto";
import { createDatabaseClient } from "../../src/shared/infrastructure/postgres";
import { prepareIsolatedDatabase } from "../../scripts/lib/isolated-database";
import { fixtureExams } from "../fixtures/exams";
import { testDatabase as sql } from "../support/database";
import { TEST_DATABASE_URL, TEST_SCHEMA } from "../support/environment";

test("all queries and the browser catalog use only the temporary schema", async ({ page }) => {
  const scope =
    await sql`SELECT current_schema() AS schema, current_setting('search_path') AS path`;
  expect(scope[0].schema).toBe(TEST_SCHEMA);
  expect(scope[0].path).toBe(TEST_SCHEMA);
  const exams = await sql`SELECT id FROM math_exams ORDER BY id`;
  expect(exams.map((row) => row.id)).toEqual(fixtureExams.map((exam) => exam.id).sort());
  await page.goto("/");
  await expect(page.locator(".exam-card")).toHaveCount(fixtureExams.length);
  for (const exam of fixtureExams)
    await expect(page.getByRole("heading", { name: exam.title, exact: true })).toBeVisible();
});

test("missing test tables cannot fall back to public and failed setup removes its schema", async () => {
  const schema = `math_e2e_${randomUUID().replaceAll("-", "")}`;
  await expect(
    prepareIsolatedDatabase(TEST_DATABASE_URL!, schema, async () => {
      // The empty schema has no math_exams. Public has the application's table, but is not in search_path.
      await createDatabaseClient(TEST_DATABASE_URL!, schema)`SELECT count(*) FROM math_exams`;
    }),
  ).rejects.toMatchObject({ code: "42P01" });
  const remaining = await neon(
    TEST_DATABASE_URL!,
  )`SELECT nspname FROM pg_namespace WHERE nspname = ${schema}`;
  expect(remaining).toEqual([]);
});
