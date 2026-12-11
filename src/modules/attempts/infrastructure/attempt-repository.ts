import "server-only";
import { database } from "@/shared/server/database";
import type { Exam } from "@/modules/exams/domain/exam";
import type { Answers, Grade } from "../domain/grading";
import type { Attempt, AttemptSummary, AttemptList, AttemptStatistics } from "../domain/attempt";

const columns = `id, exam_id AS "examId", exam_title AS "examTitle", owner_hash AS "ownerHash",
  student_name AS "studentName", student_class AS "studentClass", questions, answers,
  started_at AS "startedAt", deadline_at AS "deadlineAt", submitted_at AS "submittedAt",
  submission_reason AS "submissionReason", grades, score::float AS score, reviewed, revision,
  clock_timestamp() AS "serverNow"`;

export async function findAttempt(id: string): Promise<Attempt | undefined> {
  const rows = await database().query(`SELECT ${columns} FROM math_attempts WHERE id = $1`, [id]);
  return rows[0] as Attempt | undefined;
}

export async function createAttempt(
  id: string,
  owner: string,
  name: string,
  studentClass: string,
  exam: Exam,
) {
  const sql = database();
  await sql`INSERT INTO math_attempts (id, exam_id, owner_hash, student_name, student_class, exam_title, questions, deadline_at)
    VALUES (${id}, ${exam.id}, ${owner}, ${name}, ${studentClass}, ${exam.title}, ${JSON.stringify(exam.questions)}::jsonb,
      now() + ${exam.durationMinutes} * interval '1 minute')`;
}

export async function saveAnswers(id: string, owner: string, answers: Answers, revision: number) {
  const sql = database();
  const rows = await sql`UPDATE math_attempts SET answers = ${JSON.stringify(answers)}::jsonb,
    revision = revision + 1, updated_at = now()
    WHERE id = ${id} AND owner_hash = ${owner} AND revision = ${revision} AND submitted_at IS NULL AND deadline_at > now()
    RETURNING revision`;
  return rows.length > 0;
}

export async function submitAttempt(
  attempt: Attempt,
  answers: Answers,
  grades: Grade[],
  score: number,
  timeout: boolean,
) {
  const sql = database();
  const rows = await sql.query(
    `UPDATE math_attempts SET answers = $1::jsonb, grades = $2::jsonb, score = $3,
    submitted_at = CASE WHEN $4 THEN deadline_at ELSE now() END, submission_reason = CASE WHEN $4 THEN 'timeout' ELSE 'manual' END,
    revision = revision + 1, updated_at = now()
    WHERE id = $5 AND revision = $6 AND submitted_at IS NULL AND ${timeout ? "deadline_at <= now()" : "deadline_at > now()"}
    RETURNING id`,
    [JSON.stringify(answers), JSON.stringify(grades), score, timeout, attempt.id, attempt.revision],
  );
  return rows.length > 0;
}

export async function expiredAttemptIds(): Promise<string[]> {
  const sql = database();
  const rows =
    await sql`SELECT id FROM math_attempts WHERE submitted_at IS NULL AND deadline_at <= now() ORDER BY deadline_at LIMIT 100`;
  return rows.map((row) => row.id as string);
}

export async function listAttempts(
  search: string,
  status: string,
  page: number,
): Promise<AttemptList> {
  const sql = database();
  const term = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
  const filter = `WHERE (student_name ILIKE $1 OR student_class ILIKE $1 OR exam_title ILIKE $1)
    AND ($2 = 'all' OR ($2 = 'active' AND submitted_at IS NULL) OR ($2 = 'pending' AND submitted_at IS NOT NULL AND NOT reviewed) OR ($2 = 'reviewed' AND reviewed))`;
  const rows = await sql.query(
    `SELECT id, exam_title AS "examTitle", student_name AS "studentName", student_class AS "studentClass",
    started_at AS "startedAt", deadline_at AS "deadlineAt", submitted_at AS "submittedAt", reviewed, score::float AS score
    FROM math_attempts ${filter} ORDER BY started_at DESC LIMIT 20 OFFSET $3`,
    [term, status, (page - 1) * 20],
  );
  const totals = await sql.query(`SELECT count(*)::integer AS count FROM math_attempts ${filter}`, [
    term,
    status,
  ]);
  const stats = await sql`SELECT count(*)::integer AS total,
    count(*) FILTER (WHERE submitted_at IS NULL)::integer AS active,
    count(*) FILTER (WHERE submitted_at IS NOT NULL AND NOT reviewed)::integer AS pending,
    count(*) FILTER (WHERE reviewed)::integer AS reviewed,
    round(avg(score) FILTER (WHERE reviewed), 2)::float AS average FROM math_attempts`;
  return {
    items: rows as AttemptSummary[],
    total: Number(totals[0].count),
    page,
    stats: stats[0] as AttemptStatistics,
  };
}

export async function saveReview(
  id: string,
  grades: Grade[],
  score: number,
  revision: number,
  complete: boolean,
) {
  const sql = database();
  const rows =
    await sql`UPDATE math_attempts SET grades = ${JSON.stringify(grades)}::jsonb, score = ${score}, reviewed = ${complete},
    reviewed_at = now(), updated_at = now(), revision = revision + 1
    WHERE id = ${id} AND submitted_at IS NOT NULL AND revision = ${revision} RETURNING id`;
  return rows.length > 0;
}
