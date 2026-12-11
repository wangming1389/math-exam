import { z } from "zod";
import type { PublicQuestion } from "@/modules/exams/domain/exam";
import { ApplicationError } from "@/shared/domain/application-error";
import type { Answers } from "./grading";

export const answerSnapshotSchema = z.object({
  answers: z
    .record(z.string().max(30), z.string().max(12000))
    .refine((answers) => Object.keys(answers).length <= 100, "Quá nhiều câu trả lời."),
  revision: z.number().int().nonnegative(),
});

export function validateAnswers(questions: readonly PublicQuestion[], answers: Answers) {
  const allowed = new Map(questions.map((q) => [q.id, q]));
  for (const [id, value] of Object.entries(answers)) {
    const question = allowed.get(id);
    if (!question) throw new ApplicationError("Câu hỏi không hợp lệ.");
    if (!value) continue;
    if (question.kind === "choice" && !question.options?.some((option) => option.id === value))
      throw new ApplicationError("Đáp án lựa chọn không hợp lệ.");
    if (question.kind === "true_false" && !["true", "false"].includes(value))
      throw new ApplicationError("Đáp án đúng/sai không hợp lệ.");
    if (question.kind === "short" && value.length > 100)
      throw new ApplicationError("Câu trả lời ngắn tối đa 100 ký tự.");
  }
}
