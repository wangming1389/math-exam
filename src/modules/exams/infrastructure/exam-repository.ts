import "server-only";
import { database } from "@/shared/server/database";
import type { Exam, ExamSummary, ExamConfiguration } from "../domain/exam";

const summaryColumns = `id, title, subtitle, duration_minutes AS "durationMinutes", question_count AS "questionCount", published,
  shuffle_questions AS "shuffleQuestions", shuffle_options AS "shuffleOptions"`;

export async function listExams(admin = false): Promise<ExamSummary[]> {
  const sql = database();
  return (await sql.query(
    `SELECT ${summaryColumns} FROM math_exams ${admin ? "" : "WHERE published = true"} ORDER BY sort_order, id`,
  )) as ExamSummary[];
}

export async function findExam(id: string): Promise<Exam | undefined> {
  const sql = database();
  const rows = await sql.query(
    `SELECT ${summaryColumns}, questions, source_file AS "sourceFile" FROM math_exams WHERE id = $1`,
    [id],
  );
  return rows[0] as Exam | undefined;
}

export async function updateExam(
  id: string,
  { durationMinutes, published, shuffleQuestions, shuffleOptions }: ExamConfiguration,
) {
  const sql = database();
  const rows =
    await sql`UPDATE math_exams SET duration_minutes = ${durationMinutes}, published = ${published},
      shuffle_questions = ${shuffleQuestions}, shuffle_options = ${shuffleOptions}, updated_at = now() WHERE id = ${id} RETURNING id`;
  return rows.length > 0;
}

export async function createExam(exam: Exam) {
  const sql = database();
  await sql`INSERT INTO math_exams (id,title,subtitle,duration_minutes,question_count,questions,source_file,published,shuffle_questions,shuffle_options,sort_order)
    VALUES (${exam.id},${exam.title},${exam.subtitle},${exam.durationMinutes},${exam.questionCount},${JSON.stringify(exam.questions)}::jsonb,
      ${exam.sourceFile},false,${exam.shuffleQuestions},${exam.shuffleOptions},100)`;
}
