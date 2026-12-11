import { prepareIsolatedDatabase } from "../../scripts/lib/isolated-database";
import { migrateDatabase } from "../../scripts/lib/migrations";
import { fixtureExams } from "../fixtures/exams";
import { TEST_DATABASE_URL, TEST_SCHEMA } from "./environment";
import { testDatabase as sql } from "./database";

export default async function setup() {
  const cleanup = await prepareIsolatedDatabase(TEST_DATABASE_URL!, TEST_SCHEMA, async () => {
    await migrateDatabase(TEST_DATABASE_URL!, TEST_SCHEMA);
    for (const exam of fixtureExams) {
      await sql`INSERT INTO math_exams (id,title,subtitle,duration_minutes,question_count,questions,source_file,sort_order)
        VALUES (${exam.id},${exam.title},${exam.subtitle},${exam.durationMinutes},${exam.questionCount},${JSON.stringify(exam.questions)}::jsonb,'synthetic-e2e',0)`;
    }
  });
  console.log("E2E is using its own temporary schema in the configured database.");
  return async () => {
    await cleanup();
    console.log("Temporary E2E schema removed, including all test data and sessions.");
  };
}
