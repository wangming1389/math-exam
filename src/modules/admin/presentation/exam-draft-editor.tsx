"use client";
import { Save, ShieldCheck } from "lucide-react";
import type { z } from "zod";
import type { ExamImport, ImportPreview } from "@/modules/exams/domain/import-schema";
import { SECTIONS, type Question } from "@/modules/exams/domain/exam";
import { Badge, Button, Notice } from "@/shared/components/ui";
import { ShuffleSettings } from "@/modules/exams/presentation/shuffle-settings";
import { ImportQuestionEditor } from "./import-question-editor";

export function ExamDraftEditor({
  preview,
  loading,
  reviewed,
  validation,
  onCreate,
  onUpdate,
  onUpdateQuestion,
  onReviewedChange,
}: {
  preview: ImportPreview;
  loading: boolean;
  reviewed: boolean;
  validation: z.ZodSafeParseResult<ExamImport> | null;
  onCreate: () => Promise<void>;
  onUpdate: (patch: Partial<ExamImport>) => void;
  onUpdateQuestion: (id: string, patch: Partial<Question>) => void;
  onReviewedChange: (reviewed: boolean) => void;
}) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void onCreate();
      }}
    >
      <div className="import-metadata">
        <div className="panel-heading">
          <h2>Thông tin đề mới</h2>
          <Badge>{preview.draft.questions.length} câu và ý</Badge>
        </div>
        <div className="import-metadata-fields">
          <label>
            Tên đề
            <input
              value={preview.draft.title}
              maxLength={150}
              required
              onChange={(event) => onUpdate({ title: event.target.value })}
              disabled={loading}
            />
          </label>
          <label>
            Mô tả đề / học kì
            <input
              value={preview.draft.subtitle}
              maxLength={250}
              onChange={(event) => onUpdate({ subtitle: event.target.value })}
              disabled={loading}
            />
          </label>
          <label>
            Thời gian (phút)
            <input
              type="number"
              min={1}
              max={300}
              required
              value={preview.draft.durationMinutes}
              onChange={(event) => onUpdate({ durationMinutes: Number(event.target.value) })}
              disabled={loading}
            />
          </label>
        </div>
      </div>
      {preview.warnings.length > 0 && (
        <div className="import-source-warnings">
          <h2>Lưu ý khi đọc file gốc</h2>
          <ul>
            {preview.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      )}
      <div className="settings-note">
        <ShieldCheck size={20} />
        <p>
          Đề mới được lưu ở trạng thái <strong>ẩn</strong>. Chỉ học sinh bắt đầu sau khi thầy cô mở
          đề mới nhận được câu hỏi; đáp án luôn được chấm ở máy chủ.
        </p>
      </div>
      {SECTIONS.map((section, index) => (
        <section key={section.title} className="import-preview-section">
          <h2>
            Phần {index + 1}. {section.title} <span>{section.points} điểm</span>
          </h2>
          {preview.draft.questions
            .filter((q) => q.section === index + 1)
            .map((question) => (
              <ImportQuestionEditor
                key={question.id}
                question={question}
                onChange={(patch) => onUpdateQuestion(question.id, patch)}
                disabled={loading}
              />
            ))}
        </section>
      ))}
      <div className="import-configuration">
        <ShuffleSettings value={preview.draft} onChange={onUpdate} disabled={loading} />
      </div>
      {validation && !validation.success && (
        <Notice error>
          <strong>Cần sửa trước khi tạo đề:</strong>
          <ul>
            {validation.error.issues.slice(0, 15).map((issue, index) => (
              <li key={index}>
                {issue.path[0] === "questions" && typeof issue.path[1] === "number"
                  ? `${preview.draft.questions[issue.path[1]]?.label}: `
                  : ""}
                {issue.message}
              </li>
            ))}
          </ul>
        </Notice>
      )}
      <div className="import-create-bar">
        <label className="review-confirm">
          <input
            type="checkbox"
            checked={reviewed}
            onChange={(event) => onReviewedChange(event.target.checked)}
            disabled={loading}
          />
          <span>Tôi đã kiểm tra nội dung, công thức, hình minh họa và đáp án từ file gốc.</span>
        </label>
        <Button type="submit" loading={loading} disabled={!reviewed || !validation?.success}>
          <Save size={17} /> Tạo đề kiểm tra
        </Button>
      </div>
    </form>
  );
}
