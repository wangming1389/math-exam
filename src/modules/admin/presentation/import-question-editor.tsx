"use client";
import { useState } from "react";
import { SelectField } from "@/shared/components/form-controls";
import type { Question } from "@/modules/exams/domain/exam";
import { MathInput } from "@/shared/components/math-input";
import { Badge } from "@/shared/components/ui";
import { formatScore } from "@/shared/lib/format";

export const KIND_LABELS = {
  choice: "A/B/C/D",
  true_false: "Đúng / Sai",
  short: "Trả lời ngắn",
  essay: "Tự luận",
};

export function ImportQuestionEditor({
  question,
  onChange,
  disabled,
}: {
  question: Question;
  onChange: (patch: Partial<Question>) => void;
  disabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <details className="import-question" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>
        <strong>{question.label}</strong>
        <Badge>{KIND_LABELS[question.kind]}</Badge>
        <span>{formatScore(question.points)} điểm, Xem / chỉnh sửa</span>
      </summary>
      {open && (
        <div className="import-question-fields">
          {question.context !== undefined && (
            <div className="import-math-field">
              <span>Giả thiết chung</span>
              <MathInput
                label="Giả thiết chung"
                value={question.context}
                onChange={(context) => onChange({ context })}
                compact
                disabled={disabled}
              />
              <small className="input-help">
                Sửa giả thiết sẽ cập nhật tất cả các ý cùng nhóm.
              </small>
            </div>
          )}
          <div className="import-math-field">
            <span>Nội dung câu hỏi</span>
            <MathInput
              label="Nội dung câu hỏi"
              value={question.prompt}
              onChange={(prompt) => onChange({ prompt })}
              compact
              disabled={disabled}
            />
          </div>
          {question.kind === "choice" && (
            <div className="import-options">
              {"ABCD".split("").map((id) => (
                <div className="import-math-field" key={id}>
                  <span>Phương án {id}</span>
                  <MathInput
                    label={`Phương án ${id}`}
                    compact
                    maxLength={4000}
                    value={question.options?.find((option) => option.id === id)?.text ?? ""}
                    onChange={(text) => {
                      const options = "ABCD".split("").map((key) => ({
                        id: key,
                        text:
                          key === id
                            ? text
                            : (question.options?.find((option) => option.id === key)?.text ?? ""),
                      }));
                      onChange({ options });
                    }}
                    disabled={disabled}
                  />
                </div>
              ))}
            </div>
          )}
          <div className="import-answer-fields">
            <label>
              Điểm
              <input
                type="number"
                min={0.01}
                max={3}
                step={0.01}
                value={question.points}
                onChange={(event) => onChange({ points: Number(event.target.value) })}
                disabled={disabled}
              />
            </label>
            {question.kind === "choice" || question.kind === "true_false" ? (
              <label>
                Đáp án đúng
                <SelectField
                  value={question.acceptedAnswers[0] ?? ""}
                  onChange={(event) => onChange({ acceptedAnswers: [event.target.value] })}
                  disabled={disabled}
                >
                  <option value="">Chọn đáp án</option>
                  {(question.kind === "choice"
                    ? "ABCD".split("").map((id) => ({ id, text: id }))
                    : [
                        { id: "true", text: "Đúng" },
                        { id: "false", text: "Sai" },
                      ]
                  ).map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.text}
                    </option>
                  ))}
                </SelectField>
              </label>
            ) : question.kind === "short" ? (
              <label>
                Đáp án chấp nhận (mỗi dòng một đáp án)
                <textarea
                  rows={2}
                  value={question.acceptedAnswers.join("\n")}
                  onChange={(event) =>
                    onChange({ acceptedAnswers: event.target.value.split("\n") })
                  }
                  disabled={disabled}
                />
              </label>
            ) : (
              <p className="input-help">Bài tự luận do giáo viên chấm.</p>
            )}
          </div>
          <div className="import-math-field">
            <span>Hướng dẫn giải / thang điểm</span>
            <MathInput
              label="Hướng dẫn giải / thang điểm"
              compact
              maxLength={20000}
              value={question.explanation}
              onChange={(explanation) => onChange({ explanation })}
              disabled={disabled}
            />
          </div>
        </div>
      )}
    </details>
  );
}
