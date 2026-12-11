"use client";
import { SelectField } from "@/shared/components/form-controls";
import type { Question } from "@/modules/exams/domain/exam";
import { MathText } from "@/shared/components/math-text";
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
  return (
    <details className="import-question">
      <summary>
        <strong>{question.label}</strong>
        <Badge>{KIND_LABELS[question.kind]}</Badge>
        <span>{formatScore(question.points)} điểm, Xem / chỉnh sửa</span>
      </summary>
      <div className="import-question-fields">
        <div className="import-rendered">
          <MathText text={question.prompt} />
        </div>
        {question.context !== undefined && (
          <label>
            Giả thiết chung
            <textarea
              value={question.context}
              onChange={(event) => onChange({ context: event.target.value })}
              rows={3}
              disabled={disabled}
            />
            <small className="input-help">Sửa giả thiết sẽ cập nhật tất cả các ý cùng nhóm.</small>
          </label>
        )}
        <label>
          Nội dung câu hỏi
          <textarea
            value={question.prompt}
            onChange={(event) => onChange({ prompt: event.target.value })}
            rows={3}
            disabled={disabled}
          />
        </label>
        {question.kind === "choice" && (
          <div className="import-options">
            {"ABCD".split("").map((id) => (
              <label key={id}>
                Phương án {id}
                <textarea
                  rows={2}
                  value={question.options?.find((option) => option.id === id)?.text ?? ""}
                  onChange={(event) => {
                    const options = "ABCD".split("").map((key) => ({
                      id: key,
                      text:
                        key === id
                          ? event.target.value
                          : (question.options?.find((option) => option.id === key)?.text ?? ""),
                    }));
                    onChange({ options });
                  }}
                  disabled={disabled}
                />
              </label>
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
                onChange={(event) => onChange({ acceptedAnswers: event.target.value.split("\n") })}
                disabled={disabled}
              />
            </label>
          ) : (
            <p className="input-help">Bài tự luận do giáo viên chấm.</p>
          )}
        </div>
        <label>
          Hướng dẫn giải / thang điểm
          <textarea
            rows={3}
            value={question.explanation}
            onChange={(event) => onChange({ explanation: event.target.value })}
            disabled={disabled}
          />
        </label>
      </div>
    </details>
  );
}
