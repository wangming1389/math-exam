import { Check, X } from "lucide-react";
import type { Question } from "@/modules/exams/domain/exam";
import type { Grade } from "@/modules/attempts/domain/grading";
import { Badge } from "@/shared/components/ui";
import { MathText } from "@/shared/components/math-text";
import { formatScore } from "@/shared/lib/format";

export type ReviewItem = { points: string; feedback: string };

function answerTextFor(question: Question, value: string | undefined): string {
  if (question.kind === "choice")
    return question.options?.find((option) => option.id === value)?.text ?? "";
  if (question.kind === "true_false") {
    if (value === "true") return "Đúng";
    if (value === "false") return "Sai";
    return "";
  }
  return value ?? "";
}

export function ReviewQuestion({
  question,
  grade,
  answer,
  review,
  submitted,
  loading,
  onReviewChange,
}: {
  question: Question;
  grade: Grade | undefined;
  answer: string | undefined;
  review: ReviewItem | undefined;
  submitted: boolean;
  loading: boolean;
  onReviewChange: (key: keyof ReviewItem, value: string) => void;
}) {
  const answerText = answerTextFor(question, answer);
  const expected =
    question.kind === "choice"
      ? `${question.acceptedAnswers[0]}. ${answerTextFor(question, question.acceptedAnswers[0])}`
      : question.acceptedAnswers.map((value) => answerTextFor(question, value)).join(" hoặc ");
  return (
    <article
      className={`review-question ${question.kind !== "essay" && grade?.correct === false ? "review-wrong" : ""}`}
    >
      <div className="question-heading">
        <strong>{question.label}</strong>
        {question.kind === "essay" ? (
          <Badge tone={grade?.points == null ? "amber" : "green"}>
            {grade?.points == null
              ? "Chờ chấm"
              : `${formatScore(grade.points)} / ${formatScore(question.points)} điểm`}
          </Badge>
        ) : grade ? (
          <span className={`correct-label ${grade.correct ? "is-correct" : "is-wrong"}`}>
            {grade.correct ? <Check size={16} /> : <X size={16} />}
            {formatScore(grade.points)} / {formatScore(question.points)}
          </span>
        ) : (
          <Badge>Chưa nộp</Badge>
        )}
      </div>
      {question.context && (
        <div className="question-context">
          <MathText text={question.context} />
        </div>
      )}
      <p className="question-prompt">
        <MathText text={question.prompt} />
      </p>
      <div className="student-answer">
        <span>
          Bài làm học sinh
          {question.kind === "choice" && answer ? `, Đáp án ${answer}` : ""}
        </span>
        <div>{answerText ? <MathText text={answerText} /> : <em>Chưa trả lời</em>}</div>
      </div>
      <details className="answer-explanation">
        <summary>
          {question.kind === "essay"
            ? "Hướng dẫn chấm và thang điểm"
            : `Đáp án đúng: ${question.kind === "choice" ? question.acceptedAnswers[0] : expected}`}
        </summary>
        {question.kind === "choice" && (
          <p>
            <MathText text={expected} />
          </p>
        )}
        <MathText text={question.explanation} />
      </details>
      {question.kind === "essay" && submitted && (
        <div className="grading-fields">
          <label>
            Điểm / {formatScore(question.points)}
            <input
              type="number"
              inputMode="decimal"
              min={0}
              max={question.points}
              step="0.01"
              placeholder="Chưa chấm"
              value={review?.points ?? ""}
              onChange={(event) => onReviewChange("points", event.target.value)}
              disabled={loading}
            />
          </label>
          <label>
            Nhận xét
            <textarea
              rows={2}
              maxLength={2000}
              placeholder="Nhận xét và hướng cải thiện (không bắt buộc)"
              value={review?.feedback ?? ""}
              onChange={(event) => onReviewChange("feedback", event.target.value)}
              disabled={loading}
            />
          </label>
        </div>
      )}
    </article>
  );
}
