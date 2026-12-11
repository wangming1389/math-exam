import { config } from "dotenv";
import { neon } from "@neondatabase/serverless";
import { readFile } from "node:fs/promises";
import { z } from "zod";
import { examImportSchema } from "../src/modules/exams/domain/import-schema";
import { questionGroups } from "../src/modules/exams/domain/question-groups";
config({ path: ".env.local", quiet: true });
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
const sql = neon(process.env.DATABASE_URL);
const seedSchema = examImportSchema.and(
  z.object({ id: z.string().min(1).max(100), sourceFile: z.string().max(200) }),
);
const seedExams = z
  .array(seedSchema)
  .parse(JSON.parse(await readFile(process.argv[2] ?? "private/exams.json", "utf8")));
for (const [index, exam] of seedExams.entries()) {
  // Never overwrite existing exams or administrator settings when rerunning the seed.
  const result =
    await sql`INSERT INTO math_exams (id, title, subtitle, duration_minutes, question_count, questions, source_file, sort_order, shuffle_questions, shuffle_options)
    VALUES (${exam.id}, ${exam.title}, ${exam.subtitle}, ${exam.durationMinutes}, ${questionGroups(exam.questions).length}, ${JSON.stringify(exam.questions)}::jsonb, ${exam.sourceFile}, ${index}, ${exam.shuffleQuestions}, ${exam.shuffleOptions})
    ON CONFLICT (id) DO NOTHING RETURNING id`;
  console.log(
    `${result.length ? "Imported" : "Already exists"}: ${exam.title} (${exam.questions.length} items, 10 points)`,
  );
}
