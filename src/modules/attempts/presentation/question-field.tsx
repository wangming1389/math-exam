"use client";
import type { PublicQuestion } from "@/modules/exams/domain/exam";
import { MathText } from "@/shared/components/math-text";
import { formatScore } from "@/shared/lib/format";

export function QuestionField({
  question,
  value,
  onChange,
  disabled,
}: {
  question: PublicQuestion;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
}) {
  const options = question.options;
  return (
    <fieldset className="question-card" id={question.id} disabled={disabled}>
      <legend className="sr-only">{question.label}</legend>
      <div className="question-heading">
        <span>{question.label}</span>
        <span>{formatScore(question.points)} điểm</span>
      </div>
      {question.context && (
        <div className="question-context">
          <MathText text={question.context} />
        </div>
      )}
      <div className="question-prompt">
        <MathText text={question.prompt} />
      </div>
      {options ? (
        <div
          className={`answer-options ${question.kind === "true_false" ? "true-false-options" : ""}`}
        >
          {options.map((option) => (
            <label
              key={option.id}
              className={`answer-option ${value === option.id ? "selected" : ""}`}
            >
              <input
                type="radio"
                name={question.id}
                value={option.id}
                checked={value === option.id}
                onChange={() => onChange(option.id)}
              />
              {question.kind === "choice" && <span className="option-letter">{option.id}</span>}
              <MathText text={option.text} />
            </label>
          ))}
        </div>
      ) : question.kind === "short" ? (
        <label className="short-answer">
          <span className="sr-only">Đáp án {question.label}</span>
          <input
            type="text"
            inputMode="decimal"
            autoComplete="off"
            maxLength={100}
            placeholder="Nhập đáp án của bạn"
            value={value}
            onChange={(event) => onChange(event.target.value)}
          />
        </label>
      ) : (
        <label className="essay-answer">
          <span className="sr-only">Bài giải {question.label}</span>
          <textarea
            rows={7}
            maxLength={12000}
            placeholder="Trình bày bài giải ở đây. Có thể dùng x², √, phân số dạng a/b hoặc ký hiệu toán quen thuộc…"
            value={value}
            onChange={(event) => onChange(event.target.value)}
          />
          <span className="input-help">
            Bạn có thể mô tả hình vẽ và các bước chứng minh bằng lời.{" "}
            {value.length.toLocaleString("vi-VN")}/12.000 ký tự
          </span>
        </label>
      )}
      {value && !disabled && (
        <button type="button" className="clear-answer" onClick={() => onChange("")}>
          Xóa trả lời
        </button>
      )}
    </fieldset>
  );
}
