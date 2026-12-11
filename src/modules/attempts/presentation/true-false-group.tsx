"use client";
import type { PublicQuestion } from "@/modules/exams/domain/exam";
import type { Answers } from "../domain/grading";
import { MathText } from "@/shared/components/math-text";
import { formatScore } from "@/shared/lib/format";

export function TrueFalseGroup({
  label,
  questions,
  answers,
  onChange,
  disabled,
}: {
  label: string;
  questions: PublicQuestion[];
  answers: Answers;
  onChange: (id: string, value: string) => void;
  disabled: boolean;
}) {
  const total = questions.reduce((sum, question) => sum + question.points, 0);
  return (
    <div className="question-card true-false-card">
      <div className="question-heading">
        <h3>{label}</h3>
        <span>{formatScore(total)} điểm</span>
      </div>
      {questions[0]?.context && (
        <div className="question-context">
          <MathText text={questions[0].context} />
        </div>
      )}
      <p className="true-false-instructions">
        Chọn Đúng hoặc Sai cho từng nhận định. Mỗi ý được chấm độc lập.
      </p>
      <div className="true-false-table-heading" aria-hidden="true">
        <span>Nhận định</span>
        <span>Đúng</span>
        <span>Sai</span>
      </div>
      {questions.map((question, index) => (
        <fieldset key={question.id} id={question.id} className="true-false-row" disabled={disabled}>
          <legend className="sr-only">{question.label}</legend>
          <div className="true-false-statement">
            <span className="statement-letter">{"abcd"[index]})</span>
            <MathText text={question.prompt} />
          </div>
          <div className="true-false-choices">
            {[
              { value: "true", label: "Đúng" },
              { value: "false", label: "Sai" },
            ].map((option) => (
              <label
                key={option.value}
                className={answers[question.id] === option.value ? "selected" : ""}
              >
                <input
                  type="radio"
                  name={question.id}
                  value={option.value}
                  checked={answers[question.id] === option.value}
                  onChange={() => onChange(question.id, option.value)}
                  aria-label={`${question.label}: ${option.label}`}
                />
                <span className="true-false-mobile-label">{option.label}</span>
              </label>
            ))}
          </div>
          {answers[question.id] && !disabled && (
            <button
              type="button"
              className="clear-answer"
              onClick={() => onChange(question.id, "")}
            >
              Xóa trả lời {"abcd"[index]})
            </button>
          )}
        </fieldset>
      ))}
    </div>
  );
}
