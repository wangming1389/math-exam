import { z } from "zod";
import { ApplicationError } from "@/shared/lib/application-error";
import { prepareQuestions } from "@/modules/exams/domain/shuffle";
import type { Attempt } from "../domain/attempt";
import { gradeObjective, isComplete, scoreOf } from "../domain/grading";
import type { AttemptDependencies } from "./ports";
import { applyEssayReview } from "../domain/essay-review";
import { validateAnswers } from "../domain/answer-validation";
import { studentView } from "../domain/student-view";

export const startSchema = z.object({
  examId: z.string().min(1).max(100),
  studentName: z
    .string()
    .trim()
    .min(2, "Nhập họ và tên, ít nhất 2 ký tự.")
    .max(100, "Họ tên tối đa 100 ký tự."),
  studentClass: z.string().trim().min(1, "Vui lòng nhập lớp.").max(40, "Tên lớp tối đa 40 ký tự."),
});
export const answersSchema = z.object({
  answers: z
    .record(z.string().max(30), z.string().max(12000))
    .refine((answers) => Object.keys(answers).length <= 100, "Quá nhiều câu trả lời."),
  revision: z.number().int().nonnegative(),
});

export const reviewSchema = z.object({
  revision: z.number().int().nonnegative(),
  items: z
    .array(
      z.object({
        questionId: z.string().max(30),
        points: z.number().min(0).max(3).nullable(),
        feedback: z.string().trim().max(2000),
      }),
    )
    .max(100),
});

export function createAttemptService({
  repository,
  examForAttempt,
  newId,
  nextIndex,
}: AttemptDependencies) {
  async function getAttempt(id: string): Promise<Attempt> {
    if (!z.uuid().safeParse(id).success)
      throw new ApplicationError("Không tìm thấy bài làm.", "not_found");
    const attempt = await repository.findAttempt(id);
    if (!attempt) throw new ApplicationError("Không tìm thấy bài làm.", "not_found");
    return attempt;
  }

  async function ownedAttempt(id: string, owner: string) {
    const attempt = await getAttempt(id);
    if (attempt.ownerHash !== owner)
      throw new ApplicationError("Không tìm thấy bài làm trong phiên này.", "not_found");
    return attempt;
  }

  async function settleExpired(attempt: Attempt): Promise<Attempt> {
    for (let retry = 0; retry < 3; retry++) {
      if (attempt.submittedAt || Date.parse(attempt.deadlineAt) > Date.parse(attempt.serverNow))
        return attempt;
      const grades = gradeObjective(attempt.questions, attempt.answers);
      await repository.submitAttempt(attempt, attempt.answers, grades, scoreOf(grades), true);
      attempt = await getAttempt(attempt.id);
    }
    return attempt;
  }

  async function startAttempt(data: z.infer<typeof startSchema>, owner: string) {
    const exam = await examForAttempt(data.examId);
    const id = newId();
    const questions = prepareQuestions(exam.questions, exam, nextIndex);
    await repository.createAttempt(id, owner, data.studentName, data.studentClass, {
      ...exam,
      questions,
    });
    return studentView(await getAttempt(id));
  }

  async function loadStudentAttempt(id: string, owner: string) {
    return studentView(await settleExpired(await ownedAttempt(id, owner)));
  }

  async function saveStudentAnswers(
    id: string,
    owner: string,
    data: z.infer<typeof answersSchema>,
  ) {
    let attempt = await settleExpired(await ownedAttempt(id, owner));
    if (attempt.submittedAt) return studentView(attempt);
    validateAnswers(attempt.questions, data.answers);
    if (attempt.revision !== data.revision)
      throw new ApplicationError(
        "Bài đã thay đổi ở tab khác. Hãy tải lại trang để tiếp tục.",
        "conflict",
      );
    if (!(await repository.saveAnswers(id, owner, data.answers, data.revision))) {
      attempt = await settleExpired(await ownedAttempt(id, owner));
      if (!attempt.submittedAt)
        throw new ApplicationError("Bài đã thay đổi. Hãy tải lại trang.", "conflict");
      return studentView(attempt);
    }
    return studentView(await ownedAttempt(id, owner));
  }

  async function submitStudentAttempt(
    id: string,
    owner: string,
    data: z.infer<typeof answersSchema>,
  ) {
    let attempt = await settleExpired(await ownedAttempt(id, owner));
    if (attempt.submittedAt) return studentView(attempt);
    validateAnswers(attempt.questions, data.answers);
    if (attempt.revision !== data.revision)
      throw new ApplicationError(
        "Bài đã thay đổi ở tab khác. Hãy tải lại trang trước khi nộp.",
        "conflict",
      );
    const grades = gradeObjective(attempt.questions, data.answers);
    if (!(await repository.submitAttempt(attempt, data.answers, grades, scoreOf(grades), false))) {
      attempt = await settleExpired(await ownedAttempt(id, owner));
      if (!attempt.submittedAt)
        throw new ApplicationError("Bài đã thay đổi. Hãy tải lại trang trước khi nộp.", "conflict");
      return studentView(attempt);
    }
    return studentView(await ownedAttempt(id, owner));
  }

  async function adminAttempts(search: string, status: string, page: number) {
    // Expiration is persisted on read, so it also works on Vercel without a process or cron.
    const ids = await repository.expiredAttemptIds();
    for (let i = 0; i < ids.length; i += 10)
      await Promise.all(
        ids.slice(i, i + 10).map(async (id) => settleExpired(await getAttempt(id))),
      );
    return repository.listAttempts(search, status, page);
  }

  async function adminAttempt(id: string) {
    const attempt = await settleExpired(await getAttempt(id));
    const { ownerHash: _ownerHash, ...details } = attempt;
    void _ownerHash;
    return details;
  }

  async function reviewAttempt(id: string, data: z.infer<typeof reviewSchema>) {
    const attempt = await settleExpired(await getAttempt(id));
    if (!attempt.submittedAt || !attempt.grades)
      throw new ApplicationError("Chỉ chấm được bài đã nộp.");
    const grades = applyEssayReview(attempt.questions, attempt.grades, data.items);
    if (
      !(await repository.saveReview(id, grades, scoreOf(grades), data.revision, isComplete(grades)))
    )
      throw new ApplicationError("Bài đã được cập nhật ở tab khác. Hãy tải lại trang.", "conflict");
    return adminAttempt(id);
  }

  return {
    startAttempt,
    loadStudentAttempt,
    saveStudentAnswers,
    submitStudentAttempt,
    adminAttempts,
    adminAttempt,
    reviewAttempt,
  };
}
