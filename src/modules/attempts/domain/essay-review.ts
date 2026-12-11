import type { Question } from "@/modules/exams/domain/exam";
import { ApplicationError } from "@/shared/domain/application-error";
import type { Grade } from "./grading";

export interface EssayReviewInput {
  questionId: string;
  points: number | null;
  feedback: string;
}

/** Update only essays; preserve objective grades and essays not included in this review. */
export function applyEssayReview(
  questions: Question[],
  grades: Grade[],
  items: EssayReviewInput[],
): Grade[] {
  const essays = new Map(
    questions
      .filter((question) => question.kind === "essay")
      .map((question) => [question.id, question]),
  );
  const reviews = new Map<string, EssayReviewInput>();
  for (const item of items) {
    const question = essays.get(item.questionId);
    if (!question || reviews.has(item.questionId))
      throw new ApplicationError("Câu tự luận không hợp lệ.");
    const points = item.points;
    if (
      points !== null &&
      (!Number.isFinite(points) ||
        points < 0 ||
        points > question.points ||
        Math.abs(points * 100 - Math.round(points * 100)) > 1e-7)
    )
      throw new ApplicationError(
        `Điểm phải từ 0 đến ${question.points}, tối đa 2 chữ số thập phân.`,
      );
    reviews.set(item.questionId, item);
  }
  return grades.map((grade) => {
    const review = reviews.get(grade.questionId);
    if (!review) return grade;
    return {
      ...grade,
      points: review.points,
      correct:
        review.points === null ? null : review.points === essays.get(grade.questionId)!.points,
      feedback: review.feedback,
    };
  });
}
